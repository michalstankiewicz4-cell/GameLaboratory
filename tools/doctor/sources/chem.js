// Model doctor — laboratorium chemiczne (ChemKit, js/models/chem/, z Tornado.io): każde naczynie z GLASS (butelki
// z zamknięciem jak na półce: korek, nakrętka, wkraplacz; kolba okrągłodenna z podstawką korkową, lejek z sączkiem),
// palnik z trójnogiem, statyw i jego uchwyty, przyrządy, łuczywko i stół laboratoryjny. Stoją na blacie (grunt pod
// spodem); planeEps 0,2 mm (skala szkła laboratoryjnego).
import * as THREE from '../../../vendor/three/three.module.js';
import { countDraw } from './common.js';
import { GLASS, glassware, stopper } from '../../../js/models/chem/glassware.js';
import { createBurner } from '../../../js/models/chem/burner.js';
import { createBench } from '../../../js/models/chem/bench.js';
import { createStand, attachment, ATTACH } from '../../../js/models/chem/stand.js';
import { thermometer, stopcock, rubberStopper, spatula, stirrer, stirBar } from '../../../js/models/chem/instruments.js';
import { corkRing, filterPaper, splint } from '../../../js/models/chem/distill.js';
import { MODELS as CHEM_MODELS, defaults as chemDefaults } from '../../../js/labs/chem-models/catalog.js';

const G = (...objs) => { const g = new THREE.Group(); objs.forEach((o) => g.add(o)); return g; };
// stojące na blacie: grunt na dole bryły
const done = (root, rest = true) => {
  root.updateMatrixWorld(true);
  const opts = { planeEps: 0.0002 }; if (rest) opts.ground = new THREE.Box3().setFromObject(root).min.y;
  return { root, measured: countDraw(root), opts };
};
const CLOSURE = { bottle: 'glass', dropper: 'dropper', jar: 'cap' };
const glassModel = (id) => () => {
  const g = glassware(id), kind = GLASS[id].kind;
  if (CLOSURE[kind]) g.group.add(stopper(g, CLOSURE[kind]));
  if (kind === 'round') g.group.add(corkRing());
  if (kind === 'funnel') { const pf = filterPaper(0.0455, 0.0755); pf.position.y = g.y0 + 0.077; g.group.add(pf); }
  return done(G(g.group));
};
const one = (id, label, build, rest = true) => ({ id: `chem/${id}`, label, sub: 'land · ChemKit', family: 'chem', build: () => done(G(build()), rest) });

export const models = [
  ...Object.entries(GLASS).map(([id, d]) => ({ id: `chem/${id}`, label: d.name, sub: 'land · ChemKit', family: 'chem', build: glassModel(id) })),
  one('burner', 'Palnik Bunsena z trójnogiem i siatką', () => createBurner().group),
  one('stand', 'Statyw (podstawa z prętem)', () => createStand().group),
  ...Object.entries(ATTACH).map(([k, a]) => one(`attach-${k}`, a.name, () => attachment(k).group, false)),
  one('thermometer', 'Termometr', () => thermometer().group, false),
  one('stopcock', 'Kranik biurety', () => stopcock().group, false),
  one('rubber-stopper', 'Korek gumowy z otworem', () => rubberStopper(0.016, 1)),
  one('spatula', 'Szpatułka', () => spatula()),
  one('stirrer', 'Mieszadło magnetyczne z grzaniem', () => stirrer().group),
  one('stir-bar', 'Dipol mieszadła', () => stirBar()),
  one('splint', 'Łuczywko', () => splint().group),
  one('bench', 'Stół laboratoryjny z półkami', () => createBench().group),
];

// laboratorium modeli sprzętu chemicznego — każdy model z katalogu (js/labs/chem-models/catalog.js; z Tornado.io):
// ustawienia domyślne i każdy wariant pól wyboru (do 12 wartości — np. każdy metal w słoiku, każda elektroda, każde
// zamknięcie); stoi na blacie (grunt pod spodem)
for (const m of CHEM_MODELS) {
  const base = chemDefaults(m), vars = [[m.id, base]];
  for (const q of m.opts || []) if (q.type === 'select' && q.values.length <= 12) for (const [v] of q.values) if (v !== q.def) vars.push([`${m.id}/${q.key}=${v}`, { ...base, [q.key]: v }]);
  for (const [id, o] of vars) {
    models.push({ id: 'chem/' + id, label: `Chemia: ${m.name}${id === m.id ? '' : ' — ' + id.slice(m.id.length + 1)}`, sub: 'land · ChemKit', family: 'chem',
      build: () => done(G(m.build(o).root)) });
  }
}
