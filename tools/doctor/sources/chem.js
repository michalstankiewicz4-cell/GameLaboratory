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
import { buildChemSetup } from '../../../js/scene/chemistry.js';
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

// zmontowane stanowisko z zapisu laboratorium (prefabrykat sceny chem/setup): miejsca z doświadczeń laboratorium
// (biureta, destylacja, sączenie, woda wapienna) po ustawieniu — uchwyty, chłodnica w położeniu roboczym, korek z rurką
const TOP = 0.9, vessel = (gid, pos, more = {}) => ({ gid, pos, zones: [], ...more }), stand = (x, z, kind, h, holds) => ({ pos: [x, TOP, z], yaw: 0, atts: [{ kind, h, yaw: 0, holds }] });
const flask = (mode, to) => vessel('rbf250', [0.62, 1.1117, 0.06], { cond: { mode, to, water: true } }), clamp = stand(0.47, 0.105, 'clamp', 0.31848, 0);
const SETUPS = {
  burette: ['biureta nad kolbą z termometrem', { v: [vessel('burette', [0.035, 1.16, 0.025]), vessel('flask250', [0.035, TOP, 0.025])], st: [stand(-0.05, 0.07, 'burette', 0.56, 0)], th: [{ in: 1, pos: [-0.9, TOP, 0.12], T: 20 }] }],
  distill: ['destylacja nad palnikiem', { v: [flask('distill', 1), vessel('flask250', [0.9559, TOP, 0.2084])], st: [clamp] }],
  reflux: ['chłodnica zwrotna nad palnikiem', { v: [flask('reflux', -1)], st: [clamp] }],
  filter: ['sączenie: lejek w pierścieniu', { v: [vessel('flask250', [-0.1, TOP, 0.12]), vessel('funnel', [-0.1, 1.01, 0.12])], st: [stand(-0.22, 0.165, 'ring', 0.25847, 1)] }],
  tube: ['korek z rurką do zlewki', { v: [vessel('flask250', [-0.12, TOP, 0.08], { stopper: { kind: 'tube', to: 1 } }), vessel('beaker250', [0.14, TOP, 0.1])] }],
};
for (const [id, [label, D]] of Object.entries(SETUPS)) models.push({ id: `chem/setup-${id}`, label: `Stanowisko — ${label}`, sub: 'land · ChemKit', family: 'chem', build: () => done(G(buildChemSetup(D).group)) });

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
