// Gotowa scena „Warsztat”: trzy stoły z maszynami z Warsztatu laboratorium mechaniki (jego przykłady: prąd, płyn,
// światło), na płaskim gruncie, popołudnie. W ▶ Graj działają jak w Warsztacie (js/scene/workshop.js, zachowanie
// „workshop”): stół z silnikiem — wyłącznik na zasilaniu, START (stycznik zasila falownik), klawisz 1 „Uruchom” — silnik
// rusza, hamulec na wale; stół z wodą — wyłącznik, START: pompa tłoczy wodę przez zawór do dyszy nad wiadrem (dźwignia
// zaworu klikiem); stół ze światłem — laser przez soczewkę i lustro na fotodiodę, białe LED przez pryzmat na ekran.
// Maszyny to zasoby „machine” dołączone do sceny (zapisane przy wczytaniu, gdy ich nie ma) — zapis Warsztatu.
import { emptyScene, makeObject } from '../../../js/scene/scene-data.js';

const ELEC = {"parts":[{"n":1,"type":"motor","params":{"kW":0.75,"riser":0},"pos":[-0.55,0.75,3.2],"rot":0},{"n":2,"type":"jaw","params":{},"pos":[-0.50556,0.83,3.2],"rot":0},{"n":3,"type":"shaft","params":{"len":0.5},"pos":[-0.50156,0.83,3.2],"rot":0},{"n":4,"type":"bearing","params":{"h":0.08},"pos":[-0.2,0.75,3.2],"rot":0},{"n":5,"type":"bearing","params":{"h":0.08},"pos":[-0.03156,0.75,3.2],"rot":0},{"n":6,"type":"brake","params":{"d":0.2},"pos":[-0.03556,0.83,3.2],"rot":0},{"n":7,"type":"source","params":{"amps":16},"pos":[-1,0.75,3.65],"rot":0},{"n":8,"type":"button","params":{"kind":"stop"},"pos":[-0.78,0.75,3.7],"rot":0},{"n":9,"type":"button","params":{"kind":"start"},"pos":[-0.66,0.75,3.7],"rot":0},{"n":10,"type":"contactor","params":{"amps":12,"hold":1},"pos":[-0.42,0.75,3.65],"rot":0},{"n":11,"type":"inverter","params":{"kW":0.75,"ramp":3},"pos":[-0.15,0.75,3.62],"rot":0}],"links":[{"a":1,"b":2,"kind":"mount"},{"a":2,"b":3,"kind":"mount"},{"a":3,"b":4,"kind":"support"},{"a":3,"b":5,"kind":"support"},{"a":3,"b":6,"kind":"mount"},{"a":7,"b":8,"kind":"ctl"},{"a":8,"b":9,"kind":"ctl"},{"a":9,"b":10,"kind":"ctl"},{"a":7,"b":10,"kind":"pwr"},{"a":10,"b":11,"kind":"pwr"},{"a":11,"b":1,"kind":"mot"}],"rpm":1000,"brake":2};
const FLUID = {"parts":[{"n":1,"type":"tank","params":{"fill":0.6},"pos":[-0.78,0.75,3.25],"rot":0},{"n":2,"type":"pump","params":{"D2":0.06},"pos":[-0.3,0.75,3.25],"rot":2},{"n":3,"type":"valve","params":{"open":1},"pos":[0.2,0.75,3.25],"rot":0},{"n":4,"type":"nozzle","params":{"d":0.006,"h":0.34},"pos":[0.49,0.75,3.25],"rot":0},{"n":5,"type":"bucket","params":{},"pos":[0.65,0.75,3.25],"rot":0},{"n":6,"type":"source","params":{"amps":16},"pos":[-1,0.75,3.7],"rot":0},{"n":7,"type":"button","params":{"kind":"stop"},"pos":[-0.78,0.75,3.73],"rot":0},{"n":8,"type":"button","params":{"kind":"start"},"pos":[-0.66,0.75,3.73],"rot":0},{"n":9,"type":"contactor","params":{"amps":12,"hold":1},"pos":[-0.42,0.75,3.7],"rot":0}],"links":[{"a":1,"b":2,"kind":"hose","up":[1,"out"],"dn":[2,"in"]},{"a":2,"b":3,"kind":"hose","up":[2,"out"],"dn":[3,"a"]},{"a":3,"b":4,"kind":"hose","up":[3,"b"],"dn":[4,"in"]},{"a":5,"b":4,"kind":"pour"},{"a":6,"b":7,"kind":"ctl"},{"a":7,"b":8,"kind":"ctl"},{"a":8,"b":9,"kind":"ctl"},{"a":6,"b":9,"kind":"pwr"},{"a":9,"b":2,"kind":"mot"}],"rpm":1000,"brake":2};
const LIGHT = {"parts":[{"n":1,"type":"laser","params":{"nm":650,"mW":1,"yaw":0},"pos":[-0.9,0.75,3.55],"rot":0},{"n":2,"type":"lens","params":{"kind":"biconvex","f":0.1,"glass":"bk7","yaw":0},"pos":[-0.7,0.75,3.55],"rot":0},{"n":3,"type":"mirror","params":{"shape":"flat","coating":"ag","yaw":135},"pos":[-0.45,0.75,3.55],"rot":0},{"n":4,"type":"photodiode","params":{"yaw":90},"pos":[-0.45,0.75,3.25],"rot":0},{"n":5,"type":"led","params":{"color":"white","yaw":0},"pos":[0.05,0.75,3.65],"rot":0},{"n":6,"type":"prism","params":{"type":"equilateral","glass":"f2","yaw":-24.1},"pos":[0.2,0.75,3.65],"rot":0},{"n":7,"type":"screen","params":{"yaw":-48.2},"pos":[0.33856,0.75,3.80494],"rot":0}],"links":[],"rpm":1000,"brake":2};
export const workshopAssets = [
  { kind: 'machine', name: 'Workshop: motor and wiring', data: ELEC },
  { kind: 'machine', name: 'Workshop: water', data: FLUID },
  { kind: 'machine', name: 'Workshop: light', data: LIGHT },
];

export function workshop(name) {
  const s = emptyScene(name);
  Object.assign(s.env, { surface: 'land', light: 'afternoon' });
  // stoły rzędem (2,4 × 1 m, środek stołu w punkcie obiektu); pierwszy — ten, którym steruje gracz (klawisz 1: Uruchom)
  ['Motor and wiring', 'Water', 'Light'].forEach((n, i) => { const o = makeObject('mech/workshop', n, [0, 0, i * 2]); o.asset = workshopAssets[i].name; s.objects.push(o); });
  return s;
}
