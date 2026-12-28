// Ruch cząstki przez jeden krok między blokami bryły (ciecze liquids.js, gaz gases.js): odcinek sprawdzany co pół bloku,
// więc szybka cząstka nie przeskakuje ściany. Bryła: { alive, isSolid({ x, y, z }), voxel?, group? } (BlockKit).
//   travel(planet, P, V, i3, p) → true, gdy na drodze stoi blok (cząstka zostaje przed nim); p — obiekt roboczy { x, y, z }
export function travel(planet, P, V, i3, p) {
  const x = P[i3], y = P[i3 + 1], z = P[i3 + 2], vx = V[i3], vy = V[i3 + 1], vz = V[i3 + 2];
  if (planet && planet.alive) {
    const half = planet.voxel ? planet.voxel * (planet.group ? Math.abs(planet.group.scale.x) || 1 : 1) / 2 : Infinity;
    let n = Math.min(64, Math.ceil(Math.hypot(vx, vy, vz) / half) || 1);
    if (n > 1) { p.x = x; p.y = y; p.z = z; if (planet.isSolid(p)) n = 1; }   // zaczyna w bloku: liczy się tylko koniec kroku (może wyjść)
    for (let k = 1; k <= n; k++) {
      p.x = x + vx * k / n; p.y = y + vy * k / n; p.z = z + vz * k / n;
      if (!planet.isSolid(p)) continue;
      P[i3] = x + vx * (k - 1) / n; P[i3 + 1] = y + vy * (k - 1) / n; P[i3 + 2] = z + vz * (k - 1) / n;
      return true;
    }
  }
  P[i3] = x + vx; P[i3 + 1] = y + vy; P[i3 + 2] = z + vz;
  return false;
}
