// Model doctor — rakiety i fajerwerki (z Tornado.io, tools/doctor/sources.js): rakieta modelarska w całości i po rozpadzie, wyrzutnia,
// podpórki, hangar (js/models/rocket/); człony dużych rakiet osobno, spadochron, stanowiska startowe (js/models/launch/); barka
// z wyrzutniami i plaża (js/models/fireworks/). planeEps jak na poligonie: 0,05 mm — cienkie ścianki rakiet, 2 mm — budowle.
import * as THREE from '../../../vendor/three/three.module.js';
import { countDraw } from './common.js';
import { geometry } from '../../../js/models/rocket/parts.js';
import { rocketMaterials, buildBody } from '../../../js/models/rocket/rocket-mesh.js';
import { makePad, makeCradle, makeHangar, foldedChute } from '../../../js/models/rocket/site.js';
import { vehicle } from '../../../js/models/launch/vehicles.js';
import { buildUnit, buildChute } from '../../../js/models/launch/rockets.js';
import { makePad as makeLaunchPad } from '../../../js/models/launch/site.js';
import { buildBarge } from '../../../js/models/fireworks/barge.js';
import { buildBeach } from '../../../js/models/fireworks/beach.js';

const done = (o, opts = {}) => { const root = new THREE.Group(); root.add(o); root.updateMatrixWorld(true); return { root, measured: countDraw(root), opts: { planeEps: 0.01, ...opts } }; };
const grey = (name, side = THREE.FrontSide) => new THREE.MeshStandardMaterial({ color: 0x888888, name, side });
// materiały sceny laboratorium zastępuje szary o tej samej nazwie; źdźbła trawy na plaży są dwustronne
const mats = (o = {}) => new Proxy(o, { get: (m, k) => (m[k] ??= grey(String(k), k === 'grass' ? THREE.DoubleSide : THREE.FrontSide)) });
const rocketMats = () => mats({ boxes: [grey('box')] });
const entry = (id, label, sub, build) => ({ id, label, sub, family: 'rocket', build });

const rocket = (id, label, design, body = null) => entry(`rocket/${id}`, `Rakieta: ${label}`, 'land · RocketKit', () => {
  const G = geometry(design), whole = { ids: new Set([...G.list.map((q) => q.id), 'motor']), y0: 0, y1: G.L };
  return done(buildBody(G, rocketMaterials(G), body ? body(G) : whole), { planeEps: 0.00005 });
});
const unit = (kind, id, label, design = {}, suffix = '') => entry(`launch/${id}${suffix}`, `Duże rakiety: ${label}`, 'space · LaunchKit', () => {
  const V = vehicle(kind, design);
  return done(buildUnit(V.units.find((u) => u.id === id), V, mats()), { planeEps: 0.00005 });
});

export const models = [
  rocket('default', 'domyślna (C6)', {}),
  rocket('big', 'E12, kanciaste stateczniki ×4', { motor: 'E12', tubeD: 42, tubeL: 600, noseShape: 'cone', finN: 4, finEdge: 'square', finRoot: 90, finSpan: 70, noseMat: 'styrene' }),
  rocket('d12', 'D12 w najciaśniejszym korpusie', { motor: 'D12', tubeD: 20 }),
  rocket('foil', 'opływowe stateczniki, elipsa', { noseShape: 'ellipse', finEdge: 'airfoil', finT: 4, finTip: 0 }),
  rocket('nose', 'sama głowica', {}, () => ({ ids: new Set(['nose']), y0: 0, y1: 0 })),
  rocket('rear', 'tył po złamaniu', {}, (G) => ({ ids: new Set(['mount', 'motor', 'fin0', 'fin2']), y0: 0, y1: G.L * 0.4 })),
  entry('rocket/pad', 'Rakieta: wyrzutnia', 'land · RocketKit', () => done(makePad(geometry({}), rocketMats(), 0.9, 0.035), { planeEps: 0.0002, ground: 0 })),
  entry('rocket/cradle', 'Rakieta: podpórki', 'land · RocketKit', () => done(makeCradle(geometry({}), rocketMats()), { planeEps: 0.0002, ground: 0 })),
  entry('rocket/hangar', 'Rakieta: hangar', 'land · RocketKit', () => done(makeHangar(rocketMats()).group, { planeEps: 0.002, ground: 0 })),
  entry('rocket/chute', 'Rakieta: spadochron złożony', 'land · RocketKit', () => done(foldedChute(geometry({})))),
  unit('sounding', 'core', 'człon główny'),
  unit('sounding', 'core', 'człon główny, wysokie stateczniki', { span: 380, chord: 480, finT: 14, coreProp: 110 }, '-big'),
  unit('sounding', 'boost0', 'silnik pomocniczy'),
  unit('sounding', 'payload', 'zasobnik'),
  unit('sounding', 'nose', 'głowica'),
  unit('sounding', 'nose', 'głowica z tępym czubkiem', { noseR: 40 }, '-blunt'),
  unit('orbital', 's1', 'pierwszy człon'),
  unit('orbital', 's2', 'drugi człon'),
  unit('orbital', 'kick', 'człon szczytowy'),
  unit('orbital', 'payload', 'satelita', {}, '-sat'),
  unit('orbital', 'fair', 'osłona ładunku'),
  entry('launch/chute', 'Duże rakiety: spadochron', 'space · LaunchKit', () => done(buildChute(3.4).group)),
  ...[['sounding', 83], ['orbital', 90]].map(([kind, elev]) => entry(`launch/pad-${kind}`, `Duże rakiety: stanowisko ${kind}`, 'space · LaunchKit', () => {
    const a = elev * Math.PI / 180;
    return done(makeLaunchPad(vehicle(kind, {}), [0, Math.sin(a), Math.cos(a)], [0, 0, 1], mats()).group, { planeEps: 0.002, ground: 0 });
  })),
  entry('fireworks/barge', 'Fajerwerki: barka z wyrzutniami', 'water · FireworksKit', () => done(buildBarge(mats()).group, { planeEps: 0.002 })),
  entry('fireworks/beach', 'Fajerwerki: plaża', 'land · FireworksKit', () => done(buildBeach(mats()), { planeEps: 0.002 })),
];
