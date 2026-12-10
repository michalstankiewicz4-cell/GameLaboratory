// Słownik laboratorium mechaniki, polski → angielski — części pojazdów: nazwy i ustawienia z PARTS
// (js/models/mech/vehicle-parts.js — jedno źródło obu języków), grupa i kategoria, zapis do sceny.
import { PARTS } from '../../../models/mech/vehicle-parts.js';
export const VEHICLE = {
  ...Object.fromEntries(Object.values(PARTS).flatMap((d) => [[d.namePl, d.name], ...d.params.map((q) => [q.labelPl, q.label])])),
  "Części pojazdów": "Vehicle parts", "Koła i opony": "Wheels and tyres",
  "Opona": "Tyre", "Średnica zewnętrzna": "Outer diameter", "Szerokość": "Width", "Felga": "Rim", "Opony": "Tyres",
  "Stopnie": "Stages", "Złożony": "Closed", "Wysunięty": "Fully extended", "Skok": "Stroke", "Ø cylindra": "Barrel Ø",
  "Do sceny": "For scenes", "Nazwa części w scenie": "Part name for scenes", "Zapisz": "Save",
  "Zapisane — w edytorze sceny pole „asset” obiektu": "Saved — in the scene editor, the object's “asset” field",
};
