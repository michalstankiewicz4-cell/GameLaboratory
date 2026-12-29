# Scale lab (`labs/scale.html`)

How big the models from the game Space are next to each other: ships, the station, planets, the Sun. The background — gameplay size and drawn size, the
numbers and the steps that led to them — is in [`../history/space-scale.md`](../history/space-scale.md); the engine's own units: `js/core/units.js`
(1 unit = 1 m on land and water, the scale of space in the scene).

The user's idea (2026-09-27): every object of the game side by side in
one row, at its in-game size, to see precisely what should grow and what
should shrink. `scale.html` + `js/labs/scale/scale.js`.

- **Numbers from the game, never copied**: it imports
  `js/envs/space/solar-system.js` (the game's `world/solarSystem.js`: drawn
  `radius` and gameplay `size` per slot), `js/envs/space/config.js` (the
  game's `config.js`: unit lengths, `EAT_ORBIT_GAP`, `DRONE_DOCK_GAP`, station
  pick/field radius, `BLACKHOLE_*_RADIUS_MULT` — moved there from
  `world/blackholes.js` for this, same values) and `js/envs/space/comet.js`
  (the game's `bodies/comet.js`: comet radius range). Change a constant and the lab shows it. Like every
  lab it needs a local server (ES modules).
- **Row**: Sun, planets by size, black hole, meteoroid, comet (largest;
  the smallest as a dashed ring), station, drone, ship — each spaced by
  its widest ring. **Orthographic camera** (no perspective: sizes compare
  exactly anywhere on screen). Wheel zooms at the cursor, drag pans,
  double-click fits one object, "Fit all" the row.
- **Models** (the game's ShipKit/BodyKit, one light for all, the station
  at `STATION_START_DAMAGE`) and **Outlines** toggle independently:
  drawn radius, gameplay size (dashed, where it differs), eating orbit,
  drone dock range, black hole no-return and pull, station click radius
  and field. A ruler in world units under the row (each object's width
  marked on it), a scale bar in the corner for when the ruler is off
  screen, labels with the numbers once there's room.
- **Performance**: ~13 objects, fewer than the game draws at once —
  measured 165 FPS (the screen's cap) at low detail (~20k triangles) and
  high (~35k). No placeholders needed; the outlines exist because they
  show more than the models.
- **First look** (2026-09-27): the Sun's eating orbit (14.2) sits just
  above its drawn surface (12.6); the black hole's pull (11.25) is wider
  than any planet; the station (5) is about the meteoroid's diameter
  (3.3) and ~11× a ship.

