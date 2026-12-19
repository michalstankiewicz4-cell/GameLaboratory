// Skrypty silnika — małe pliki wielokrotnego użytku przypinane do części modelu: animacje (zawias, przesuw, siłownik,
// koła i resory), światła (lampy, kogut), inne (sekwencja, dźwięk ruchu) i fizyka (zachowania z js/behaviors/ — dopisują się do
// obiektu, gdy działają). Model opisuje w danych, które skrypty ma i do których części (kit.scripts, runtime.js);
// panel Skrypty na dole (ui/shell/scripts.js, przełącznik Konsola | Skrypty) pokazuje je z plikami i wartościami.
// Opis: docs/scripts/README.md.
import { script as hinge } from './hinge.js';
import { script as slide } from './slide.js';
import { script as piston } from './piston.js';
import { script as chassis } from './chassis.js';
import { script as sequence } from './sequence.js';
import { script as lamps } from './lamps.js';
import { script as beacon } from './beacon.js';
import { script as soundMotion } from './sound-motion.js';
import { script as lipsync } from './lipsync.js';

export const SCRIPTS = { hinge, slide, piston, chassis, sequence, lamps, beacon, 'sound-motion': soundMotion, lipsync };
// fizyka: zachowania, które dopisują się do skryptów obiektu (kit.scripts.physics), gdy działają — tu do biblioteki
export const PHYSICS = {
  tipper: { id: 'tipper', kind: 'physics', icon: '⚙', file: 'js/behaviors/land/tipper.js', specific: true, name: 'Refuse truck physics', namePl: 'Fizyka śmieciarki',
    desc: 'Driving by forces, six leaf springs on uneven ground, hydraulics of the body, tailgate and ejector plate, the load as rigid bodies.',
    descPl: 'Jazda siłami, sześć resorów na nierównym gruncie, hydraulika skrzyni, klapy i płyty, ładunek jako bryły sztywne.' },
  drive: { id: 'drive', kind: 'physics', icon: '⚙', file: 'js/behaviors/land/drive.js', name: 'Driving on land', namePl: 'Jazda po lądzie',
    desc: 'A body in the ground plane: traction from power, grip, rolling and air drag, slope, tyres (slip angles), brakes.',
    descPl: 'Bryła w płaszczyźnie gruntu: napęd z mocy, przyczepność, opory toczenia i powietrza, pochyłość, opony (kąty znoszenia), hamulce.' },
  items: { id: 'items', kind: 'physics', icon: '⚙', file: 'js/behaviors/land/items.js', name: 'Rigid bodies (items)', namePl: 'Bryły sztywne (przedmioty)',
    desc: 'Items as rigid bodies: gravity, contacts with friction, the ground and its slope, moving bodies of vehicles and machines, sleeping.',
    descPl: 'Przedmioty jako bryły sztywne: grawitacja, kontakty z tarciem, grunt i jego nachylenie, ruchome bryły pojazdów i maszyn, uśpienie.' },
};
// biblioteka w panelu Skrypty: skrypty ogólne (bez fizyki jednego rodzaju modelu, np. wywrotki — ta pokazuje się dopiero
// przy obiekcie, który ją ma)
export const LIBRARY = [...Object.values(SCRIPTS), ...Object.values(PHYSICS)].filter((d) => !d.specific)
  .map((d) => ({ id: d.id, kind: d.kind, icon: d.icon, file: d.file, name: d.name, namePl: d.namePl, desc: d.desc, descPl: d.descPl }));
export const KINDS = [['animation', 'Animations', 'Animacje'], ['lights', 'Lights', 'Światła'], ['physics', 'Physics', 'Fizyka'], ['other', 'Other', 'Inne']];
