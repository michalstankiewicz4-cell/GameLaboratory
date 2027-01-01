// Constants of the Space game that the scale lab shows — data, not logic (the rest of the game's configuration stays in the game).

// Ships eat from an orbit this far above the body's surface (its drawn
// radius + this) — bodies come in very different sizes since v2.17.0.
export const EAT_ORBIT_GAP = 1.6;

// Unit sizes (v2.16.0: units are small next to the bodies). Everything sized
// around a unit — rings, pick spheres, labels, the ship cam, the base
// camera — follows these lengths.
export const SHIP_MODEL_LENGTH = 0.45;
export const DRONE_MODEL_LENGTH = 0.7;

export const DRONE_DOCK_GAP = 4; // within the nearest body's radius + this = close enough to refuel or attack

// The black hole's reach, in multiples of its radius (world/blackholes.js):
// its pull starts at GRAVITY, a unit closer than KILL is lost.
export const BLACKHOLE_GRAVITY_RADIUS_MULT = 7.5;
export const BLACKHOLE_KILL_RADIUS_MULT = 1.35;

// The player's space station (the Space game's js/station/, ShipKit's ST-04 HAVEN — the same
// model for the local and every remote station): its length along the
// solar truss in world units (the habitat ring is ~0.28 of it), and the
// radius of its pick sphere / selection ring — around the ring, not the
// truss tips, so it doesn't steal clicks meant for ships parked nearby.
export const STATION_MODEL_LENGTH = 5;
export const STATION_PICK_RADIUS = 1.7;
// The story's station is a ruin: it starts at this damage (0..1 — ShipKit's
// damage stages: dark windows from 0.1, a broken panel from 0.2, the torn
// ring from 0.3, plus smoke and sparks). Repairs are meant to bring it down.
export const STATION_START_DAMAGE = 0.35;

// The station's protective field: no gravity on your ships and drone within
// this radius (world/solarGravity.js). It shields, it doesn't pull (v2.19.0).
export const STATION_FIELD_RADIUS = 8;
