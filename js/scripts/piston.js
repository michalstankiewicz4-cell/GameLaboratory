// Skrypt „siłownik” (animacja): teleskop między dwoma punktami na dwóch częściach — ustawia go wzdłuż odcinka i rozsuwa
// stopnie (zawsze na siebie zachodzą). Stopnie to siatki w grupie siłownika (userData.stages: od cylindra do tłoczyska).
// cfg: { strut: 'tipping ram', from: [część, [x, y, z]], to: [część, [x, y, z]], closed: długość złożonego stopnia }
import * as THREE from '../../vendor/three/three.module.js';
const UP = new THREE.Vector3(0, 1, 0);
// stopnie teleskopu na długości L wzdłuż +y (od cylindra do tłoczyska): każdy o długości seg, zawsze na siebie zachodzą;
// closed — długość złożonego stopnia; najdłużej: L = closed · n / 1,2 (też część „siłownik teleskopowy”, js/models/mech/vehicle-parts.js)
export function layStages(stages, L, closed) {
  const n = stages.length, seg = Math.min(L, Math.max(closed, (L / Math.max(1, n)) * 1.2));
  stages.forEach((m, k) => { m.scale.set(1, seg, 1); m.position.y = seg / 2 + (n > 1 ? k * (L - seg) / (n - 1) : 0); });
}
export const script = {
  id: 'piston', kind: 'animation', icon: '⇕', file: 'js/scripts/piston.js',
  name: 'Hydraulic ram', namePl: 'Siłownik',
  desc: 'A telescopic ram between two points on two parts: it follows them and extends its stages.',
  descPl: 'Teleskopowy siłownik między dwoma punktami na dwóch częściach: podąża za nimi i rozsuwa stopnie.',
  create(ctx, cfg) {
    const g = ctx.part(cfg.strut), pa = ctx.part(cfg.from[0]), pb = ctx.part(cfg.to[0]);
    const A = new THREE.Vector3(...cfg.from[1]), B = new THREE.Vector3(...cfg.to[1]), a = new THREE.Vector3(), b = new THREE.Vector3(), d = new THREE.Vector3();
    const stages = g.userData.stages || [];
    let L = 0;
    return {
      targets: [cfg.strut, cfg.from[0], cfg.to[0]],
      update() {
        // punkty w układzie rodzica siłownika (łańcuch macierzy od części do wspólnego korzenia)
        ctx.root.updateWorldMatrix(true, true);
        a.copy(A).applyMatrix4(pa.matrixWorld); b.copy(B).applyMatrix4(pb.matrixWorld);
        g.parent.worldToLocal(a); g.parent.worldToLocal(b);
        d.subVectors(b, a); L = d.length(); g.position.copy(a);
        if (L < 1e-6) { layStages(stages, 1e-4, 1e-4); return; }   // punkty mocowania w jednym miejscu: złożony, w ostatnim kierunku
        g.quaternion.setFromUnitVectors(UP, d.multiplyScalar(1 / L));
        layStages(stages, L, cfg.closed);
      },
      info: () => [['Length', 'Długość', L.toFixed(2) + ' m'], ['Stages', 'Stopnie', String(stages.length)], ['From', 'Od', cfg.from[0]], ['To', 'Do', cfg.to[0]]],
    };
  },
};
