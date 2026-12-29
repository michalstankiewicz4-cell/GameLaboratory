// Model doctor — losowość, karty i gra strategiczna (z Tornado.io, tools/doctor/sources.js).
import * as THREE from '../../../vendor/three/three.module.js';
import { countDraw } from './common.js';
import { buildDie, pickGeometry } from '../../../js/models/random/die-mesh.js';
import { dieShape, NOCUT } from '../../../js/behaviors/land/random/die.js';
import { cardMesh, buildShoe, buildTray, buildTable, chips } from '../../../js/models/cards/card-mesh.js';
import * as warPieces from '../../../js/models/war/pieces.js';

const done = (root, opts = {}) => { root.updateMatrixWorld(true); return { root, measured: countDraw(root), opts: { planeEps: 0.01, ...opts } }; };
const group = (o) => { const g = new THREE.Group(); g.add(o); return g; };

export const models = [];

// laboratorium losowości (js/models/random/): kostka cała i ścięta, wykałaczka
for (const [id, label, cuts] of [['die', 'Kostka', NOCUT], ['die-flat', 'Kostka ścięta 4 mm', '0,0,0;0,0,0;0,0,0;0,0,0;0,0,0;4,0,0'], ['die-tilt', 'Kostka ścięta skośnie', '0,0,0;0,0,0;0,0,0;0,0,0;0,0,0;5,30,45'], ['die-many', 'Kostka ścięta z sześciu stron', '1,10,0;2,20,60;1,30,120;2,15,200;1.5,25,300;3,35,20']]) models.push({ id: `random/${id}`, label, sub: 'land · RandomKit', family: 'random', build: () => done(group(buildDie(dieShape(cuts)).group), { planeEps: 0.00001 }) });
models.push({ id: 'random/pick', label: 'Wykałaczka', sub: 'land · RandomKit', family: 'random', build: () => done(group(new THREE.Mesh(pickGeometry(0.065), new THREE.MeshStandardMaterial({ color: 0xe0c79a }))), { planeEps: 0.00001 }) });

// blackjack (js/models/cards/)
for (const [id, label, f] of [['card', 'Karta', () => cardMesh(12)], ['shoe', 'But', () => { const g = buildShoe(312); g.userData.set(200); return g; }], ['tray', 'Taca na zgrane', () => { const g = buildTray(6); g.userData.set(110); return g; }], ['chips', 'Żetony', () => chips(137)], ['table', 'Stół', () => buildTable(new THREE.MeshStandardMaterial({ color: 0x1d6b3f }), ['A', 'B', 'C'])]]) models.push({ id: `cards/${id}`, label, sub: 'land · CardKit', family: 'cards', build: () => done(group(f()), { planeEps: 0.00002 }) });


// gra strategiczna (js/models/war/pieces.js): pojazdy, wagony, budynki, drzewa, żołnierz — jedna siatka z barwą w wierzchołkach
{ const m = new THREE.MeshStandardMaterial({ vertexColors: true, name: 'wojna' }), add = (id, label, geo) => models.push({ id: `war/${id}`, label: `Gra strategiczna: ${label}`, sub: 'land · WarKit', family: 'war', build: () => { const g = new THREE.Group(); g.add(new THREE.Mesh(geo(), m)); return done(g, { planeEps: 0.002 }); } });
  for (const [id, label, f, a] of [['truck', 'ciężarówka dla żołnierzy', 'buildTruck'], ['supply', 'ciężarówka z zaopatrzeniem', 'buildSupply'], ['truck-far', 'ciężarówka z daleka', 'buildTruckFar', false], ['supply-far', 'zaopatrzenie z daleka', 'buildTruckFar', true], ['loco', 'lokomotywa', 'buildLoco'], ['coach', 'wagon osobowy', 'buildCoach'], ['flat', 'platforma z ciężarówkami', 'buildFlat'], ['barrack', 'koszary', 'buildBarrack'], ['hall', 'hala składu', 'buildHall'], ['house', 'dom', 'buildHouse'], ['block', 'blok', 'buildBlock'], ['conifer', 'drzewo iglaste', 'buildTree', 0], ['broadleaf', 'drzewo liściaste', 'buildTree', 1], ['conifer-far', 'iglaste z daleka', 'buildTreeFar', 0], ['broadleaf-far', 'liściaste z daleka', 'buildTreeFar', 1], ['soldier', 'żołnierz', 'buildSoldier']]) add(id, label, () => warPieces[f](a)); }
