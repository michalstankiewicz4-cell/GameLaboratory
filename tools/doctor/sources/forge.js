// Model doctor — kuźnia (z Tornado.io, tools/doctor/sources.js): narzędzia i stanowiska, kęs po każdej obróbce.
import * as THREE from '../../../vendor/three/three.module.js';
import { countDraw } from './common.js';
import { makeAnvil, makeHammer, makeTongs, makeGasForge, makeQuench, makeBench, HAMMERS as FORGE_HAMMERS } from '../../../js/models/workshop/forge-tools.js';
import { createBillet } from '../../../js/behaviors/land/forge/billet.js';
import { createBilletMesh } from '../../../js/render/forge/billet-mesh.js';
import { STEELS as FORGE_STEELS } from '../../../js/behaviors/land/forge/steel.js';

const done = (root, opts = {}) => { root.updateMatrixWorld(true); return { root, measured: countDraw(root), opts: { planeEps: 0.01, ...opts } }; };
const group = (o) => { const g = new THREE.Group(); g.add(o); return g; };

export const models = [];

// kuźnia (js/models/workshop/forge-tools.js): kowadło na pniu, młotki, kleszcze, piec gazowy, zbiorniki, stół
models.push({ id: 'workshop/anvil', label: 'Kowadło 50 kg na pniu', sub: 'land · ForgeKit', family: 'workshop', build: () => done(makeAnvil().group, { ground: 0, planeEps: 0.0003 }) });
for (const k of Object.keys(FORGE_HAMMERS)) models.push({ id: `workshop/hammer-${k}`, label: `Młot: ${FORGE_HAMMERS[k].name[0]}`, sub: 'land · ForgeKit', family: 'workshop', build: () => done(makeHammer(undefined, { kind: k }).group, { planeEps: 0.0002 }) });
models.push({ id: 'workshop/tongs', label: 'Kleszcze kowalskie', sub: 'land · ForgeKit', family: 'workshop', build: () => done(makeTongs().group, { planeEps: 0.0002 }) });
models.push({ id: 'workshop/gas-forge', label: 'Piec gazowy (dwa palniki)', sub: 'land · ForgeKit', family: 'workshop', build: () => done(makeGasForge().group, { ground: 0, planeEps: 0.0004 }) });
for (const k of ['oil', 'water']) models.push({ id: `workshop/quench-${k}`, label: `Zbiornik do hartowania (${k})`, sub: 'land · ForgeKit', family: 'workshop', build: () => done(makeQuench(undefined, k).group, { ground: 0, planeEps: 0.0003 }) });
models.push({ id: 'workshop/forge-bench', label: 'Stół kowala (szlifierka, piekarnik, trawienie)', sub: 'land · ForgeKit', family: 'workshop', build: () => done(makeBench().group, { ground: 0, planeEps: 0.0004 }) });

// kęs z kuźni (js/behaviors/land/forge/billet.js + js/render/forge/billet-mesh.js): świeży pakiet, po kuciu, po złożeniu,
// skręcony i skręcony po szlifie, kuty i gięty na rogu, szlifowany (skos, bok, koniec) — powierzchnia siatki materiału
// (czy ściany patrzą na zewnątrz po każdej zmianie)
function forgeBillet(step) {
  const stack = []; for (let q = 0; q < 15; q++) stack.push({ s: q % 2, t: q % 2 ? 0.0012 : 0.0025 });
  const b = createBillet({ steels: [FORGE_STEELS['1084'], FORGE_STEELS['15N20']], stack, L: 0.1, W: 0.038 });
  b.col.T.fill(1150); b.col.a.fill(1); b.col.p.fill(0);
  const blows = (n, up = 0) => { for (let r = 0; r < n; r++) for (let x = -0.04; x <= 0.04; x += 0.008) b.blow({ x, l: up ? -0.014 : (r % 3 - 1) * 0.006, up, face: r % 2 ? 'peen' : 'flat', v: 6, m: 1.5, R: 0.021 }); };
  if (step !== 'fresh') blows(3);
  if (step === 'stacked' || step === 'edge') b.stackCut(2);
  if (step === 'edge') blows(2, 1);
  if (step === 'twisted' || step === 'twisted-ground' || step === 'twisted-forged') b.twist(-0.03, 0.03, 1.5);
  if (step === 'twisted-forged') blows(2);
  if (step === 'twisted-ground') b.grind(b.stats().H * 0.5);
  // róg kowadła: wyciąganie nad rogiem (walec R = 15 mm), gięcie na płask i na krawędzi; szlifierka: skos, bok, koniec
  if (step === 'horn-drawn') for (let x = -0.03; x <= 0.03; x += 0.006) b.blow({ x, l: 0, up: 0, face: 'flat', v: 6, m: 1.5, R: 0.021, support: { x, R: 0.015 } });
  if (step === 'horn-bent') for (let r = 0; r < 6; r++) b.bend({ x: 0.045, xc: 0.01 + r * 0.004, R: 0.015, up: 0, v: 5, m: 1 });
  if (step === 'machete') { for (let r = 0; r < 20; r++) b.bend({ x: 0.045, xc: -0.02 + r * 0.003, R: 0.015, up: 1, v: 5, m: 1 }); b.col.T.fill(20); b.grindFace('top', 0.0003); b.grindBevel({ side: 1, angle: 15, te: 0.0005 }); }
  if (step === 'ground-sides') { b.col.T.fill(20); b.grindSide(-1, 0.002); b.grindEnd(1, 0.005); b.grindBevel({ side: 1, angle: 25, te: 0.0004, faces: 'top' }); }
  // wielokrotne skręcanie i składanie (zgłoszenie właściciela: „za częste skręcanie i łamanie psuje figurę”)
  const tw = (n) => { const L = b.stats().L, g = Math.min(0.03, 0.2 * L); return b.twist(-L / 2 + g, L / 2 - g, n); };   // jak przycisk w kuźni
  if (step === 'twist-stack') for (let r = 0; r < 3; r++) { tw(1.5); b.stackCut(2); blows(1); }
  if (step === 'twist-many') { for (let r = 0; r < 4; r++) b.twist(-0.03, 0.03, 1.5); blows(2); }
  const v = createBilletMesh(b); v.update(true); v.mesh.name = 'billet';
  return done(group(v.mesh), { planeEps: 0.0002 });
}
for (const st of ['fresh', 'forged', 'stacked', 'edge', 'twisted', 'twisted-forged', 'twisted-ground', 'horn-drawn', 'horn-bent', 'machete', 'ground-sides', 'twist-stack', 'twist-many']) models.push({ id: `forge/billet-${st}`, label: `Kęs (${st})`, sub: 'land · ForgeKit', family: 'forge', build: () => forgeBillet(st) });
