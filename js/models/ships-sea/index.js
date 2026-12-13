// ShipKit: registry of the procedurally built, real-world ships (metres, +z bow, y = 0 waterline).
// build(id, { detail }) → { group, parts: {name: Group}, mounts: [{ name, train, guns, yaw0, arc }], info, lines, length, beam }
import * as blyskawica from './ships/blyskawica.js';
import * as orzel from './ships/orzel.js';

export const SHIPS = { blyskawica, orzel };
export const SHIP_IDS = Object.keys(SHIPS);
export const shipInfo = (id) => SHIPS[id].info;
// dispose(): the ship's geometries, its own materials (shipMaterials: one set per build) and its own textures (painted
// lettering and ensign — userData.owned); shared cached textures (grime, deck planks) stay
export function buildShip(id, opt) {
  const ship = SHIPS[id].build(opt);
  ship.dispose = () => {
    const seen = new Set();
    ship.group.traverse((o) => {
      if (o.isInstancedMesh) o.dispose();
      if (o.geometry && !seen.has(o.geometry)) { seen.add(o.geometry); o.geometry.dispose(); }
      for (const m of [].concat(o.material || [])) {
        if (seen.has(m)) continue; seen.add(m);
        for (const k in m) { const t = m[k]; if (t && t.isTexture && t.userData.owned) t.dispose(); }
        m.dispose();
      }
    });
  };
  return ship;
}
// What the Ship Lab shows for a ship: { cams, dims, partNames, signalCam } (optional per ship)
export const shipView = (id) => SHIPS[id].view || {};
