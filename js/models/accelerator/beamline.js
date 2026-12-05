// AccelKit — linia wiązki złożona z listy elementów wzdłuż osi x (od źródła do tarczy): rury, mieszki, zawory, wnęki
// w.cz., puszki Faradaya, komora tarczy; magnesy (kwadrupole, dipole, korektory) obejmują rurę na swojej długości.
// Złącza kołnierzy dostają pierścienie śrub, rury — podpory co ok. 1,6 m, magnesy — cokoły do posadzki, długie rury —
// pompy jonowe i próżniomierze. Oś wiązki na wysokości h nad posadzką (y = 0 — posadzka).
//   buildBeamline({ line, h, dn }) → { group, length, h, items: [{ type, x0, x1, object }], target (punkt tarczy, lokalnie),
//     update(t, dt), flash(siła, czas) — błysk w komorze tarczy, beam(on) — poświata wiązki na tarczy, info }
//   line: [{ type: 'source' | 'pipe' | 'bellows' | 'valve' | 'quad' | 'dipole' | 'steerer' | 'rf' | 'faraday' | 'target'
//     | 'dump', L?, … }]
import * as THREE from '../../../vendor/three/three.module.js';
import { materials } from './materials.js';
import { mesh, box, cylX, cylY, merge, at } from './geo.js';
import { pipe, bellows, boltRing, stand, flangeT, cf } from './parts.js';
import { quadrupole, dipole, steerer } from './magnets.js';
import { rfCavity, ionSource, gateValve, ionPump, gauge, targetChamber, detector, faradayCup } from './equipment.js';

export const ITEMS = {
  source: { name: 'Ion source', namePl: 'Źródło jonów' },
  pipe: { name: 'Beam pipe', namePl: 'Rura próżniowa' },
  bellows: { name: 'Bellows', namePl: 'Mieszek' },
  valve: { name: 'Gate valve', namePl: 'Zawór zasuwowy' },
  quad: { name: 'Quadrupole magnet', namePl: 'Kwadrupol' },
  dipole: { name: 'Dipole magnet', namePl: 'Dipol' },
  steerer: { name: 'Steering corrector', namePl: 'Korektor' },
  rf: { name: 'RF cavity', namePl: 'Wnęka w.cz.' },
  faraday: { name: 'Faraday cup', namePl: 'Puszka Faradaya' },
  target: { name: 'Target chamber + detector', namePl: 'Komora tarczy + detektor' },
  dump: { name: 'Beam dump', namePl: 'Pochłaniacz wiązki' },
};
// linia domyślna: ok. 15 m — źródło, ogniskowanie, dwa zbiorniki przyspieszające, transport, tarcza
export const DEFAULT_LINE = [
  { type: 'source' }, { type: 'pipe', L: 0.3 }, { type: 'valve' }, { type: 'quad' }, { type: 'quad' }, { type: 'steerer' },
  { type: 'rf', L: 1.6 }, { type: 'bellows' }, { type: 'quad' }, { type: 'rf', L: 1.6 }, { type: 'pipe', L: 0.4 }, { type: 'faraday' },
  { type: 'quad' }, { type: 'quad' }, { type: 'pipe', L: 2.4 }, { type: 'bellows' }, { type: 'pipe', L: 2.4 }, { type: 'valve' },
  { type: 'steerer' }, { type: 'quad' }, { type: 'quad' }, { type: 'pipe', L: 0.6 }, { type: 'target' }, { type: 'pipe', L: 0.5 }, { type: 'dump' },
];
const LEN = { valve: 0.08, quad: 0.4, dipole: 1.0, steerer: 0.16, faraday: 0.12, bellows: 0.12, source: 0.4, dump: 0.5 };

function dump(M) {
  const g = new THREE.Group(); g.name = 'Beam dump (copper core in concrete blocks)';
  const blocks = []; for (let y = 0; y < 3; y++) for (let z = -1; z <= 1; z++) blocks.push([box(0.4, 0.4, 0.4, 0.01), at(0.45, -0.4 + y * 0.4 - 0.2 + 0.2, z * 0.4)]);
  const c = mesh(merge(blocks), materials().grey); g.add(c);
  const core = mesh(cylX(0.06, 0.25, 24), M.copper); core.position.x = 0.125; g.add(core);
  return g;
}

export function buildBeamline({ line = DEFAULT_LINE, h = 1.2, dn = 63 } = {}) {
  const M = materials(), group = new THREE.Group(); group.name = 'Beam line';
  const axis = new THREE.Group(); axis.position.y = h; group.add(axis);
  const items = [], anim = [];
  let x = 0, pipeSinceStand = 0, targetAt = null, targetObj = null;
  const placeStand = (sx) => { const s = stand({ h, clampR: cf(dn).pipe / 2 }); s.position.x = sx; axis.add(s); };
  const pedestal = (obj, x0, L) => {   // cokół pod magnesem: płyta stalowa z żebrami do posadzki
    const bottom = obj.userData.bottom ?? -0.3, ph = h + bottom;
    if (ph <= 0.02) return;
    const xs = obj.userData.kind === 'rf' ? [x0 + L / 2 - L * 0.32, x0 + L / 2 + L * 0.32] : [x0 + L / 2];   // wnęka: dwie nogi pod siodłami
    for (const px of xs) {
      const p = mesh(box(Math.min(0.32, L * 0.7), ph, 0.34, 0.008), M.stand); p.position.set(px, -h + ph / 2, 0); axis.add(p);
      const plate = mesh(box(Math.min(0.46, L * 0.9), 0.016, 0.48, 0.003), M.stand); plate.position.set(px, -h + 0.008, 0); axis.add(plate);
    }
  };
  const joint = (jx) => { const r = boltRing(dn); r.position.x = jx; axis.add(r); };
  for (let i = 0; i < line.length; i++) {
    const it = line[i], type = it.type;
    if (!ITEMS[type]) throw new Error('beam line: unknown element ' + type);
    const L = it.L || LEN[type] || 0.5, x0 = x;
    let obj;
    if (type === 'pipe') {
      obj = pipe({ dn, L }); obj.position.x = x0;
      pipeSinceStand += L;
      if (pipeSinceStand > 1.4 || L > 1.4) { for (let s = 0.7; s < L - 0.3; s += 1.6) placeStand(x0 + s); pipeSinceStand = 0; }
      if (L >= 2) {   // długa rura: pompa jonowa pod spodem i próżniomierz na górze
        const p = ionPump(); p.position.set(x0 + L * 0.5, -0.32, 0); axis.add(p);
        const nk = mesh(cylY(0.035, 0.18, 20), M.stainless); nk.position.set(x0 + L * 0.5, -0.12, 0); axis.add(nk);
        const gg = gauge(); gg.position.set(x0 + L * 0.3, cf(dn).pipe / 2, 0); axis.add(gg);
      }
    } else if (type === 'bellows') { obj = bellows({ dn, L }); obj.position.x = x0; }
    else if (type === 'valve') { obj = gateValve({ dn }); obj.position.x = x0 + L / 2; }
    else if (type === 'faraday') { obj = faradayCup(); obj.position.x = x0 + L / 2; const f = pipe({ dn, L, flanges: true }); f.position.x = x0; axis.add(f); }
    else if (type === 'quad' || type === 'dipole' || type === 'steerer') {
      const p = pipe({ dn, L }); p.position.x = x0; axis.add(p);
      obj = type === 'quad' ? quadrupole({ L: L - 0.1 }) : type === 'dipole' ? dipole({ L: L - 0.1 }) : steerer({ L: L - 0.06 });
      obj.position.x = x0 + L / 2; pedestal(obj, x0, L);
    } else if (type === 'rf') { obj = rfCavity({ L }); obj.position.x = x0 + L / 2; obj.position.y = 0; pedestal(obj, x0, L); }
    else if (type === 'source') { obj = ionSource(); obj.position.x = x0 + 0.22; }
    else if (type === 'target') {
      obj = targetChamber(); const TL = obj.userData.L; obj.position.x = x0 + TL / 2; targetAt = new THREE.Vector3(x0 + TL / 2, h, 0);
      const det = detector(); det.position.set(x0 + TL / 2 + Math.cos(-Math.PI / 4) * 0.42, 0, Math.sin(-Math.PI / 4) * 0.42); det.rotation.y = Math.PI / 4; axis.add(det);
      const ped = mesh(box(0.5, h - 0.53, 0.5, 0.01), M.stand); ped.position.set(x0 + TL / 2, -h + (h - 0.53) / 2, 0); axis.add(ped);
      anim.push((t, dt) => { obj.userData.wheel.rotation.x = t * 0.15; obj.userData.updateFx(dt || 0.016); });
      targetObj = obj;
      items.push({ type, x0, x1: x0 + TL, object: obj }); axis.add(obj); x = x0 + TL;
      if (i > 0) joint(x0); continue;
    } else if (type === 'dump') { obj = dump(M); obj.position.x = x0; obj.position.y = 0; }
    axis.add(obj);
    items.push({ type, x0, x1: x0 + L, object: obj });
    if (i > 0 && type !== 'dump') joint(x0);
    x = x0 + L;
  }
  const info = { id: 'beamline', name: 'Accelerator beam line', namePl: 'Linia wiązki akceleratora', length: x, elements: line.length };
  return {
    group, length: x, h, items, target: targetAt, info,
    update(t, dt) { for (const f of anim) f(t, dt); },
    // błysk w komorze tarczy (strzał): siła 0…1, czas gaśnięcia s; beam(on) — wiązka trafia w tarczę (słaba poświata)
    flash(strength = 1, dur = 2.5) { if (targetObj) targetObj.userData.flash(strength, dur); },
    beam(on) { if (targetObj) targetObj.userData.beam(on); },
  };
}
