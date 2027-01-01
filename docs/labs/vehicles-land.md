# Vehicle lab · land (`labs/vehicles-land.html`) and VehicleKit

Ground vehicles for the planets' surfaces. Started 2026-10-03. The user's
call: a page of its own, separate from the ship page ("too much in one file",
and these get driving animations). Since 2026-11-02 it is the land page of one
**vehicle lab** (space: `vehicles-space.html`, water: `vehicles-water.html`, land: this page),
with MarineKit's amphibian on its list ([marine.md](../models/marine.md)).

## Files

| File | What it is |
|---|---|
| `js/models/vehicles/vehiclekit.js` | **VehicleKit** (`window.VehicleKit`), an ES module like ShipKit, BodyKit and BaseKit. It holds the vehicles, their animation, a simple driving model and the dust. It is built from ShipKit's generators (plating, solar cells, struts) and needs THREE and ShipKit. Not in the game, nor in the surface lab, yet. |
| `labs/vehicles-land.html` | The lab. Rough ground with sliders, AUTO driving (wandering, turning back toward the middle) or WASD, NIGHT, DUST and WORK. |

## Road vehicles (RoadKit)

Since lab 1.7.0 the list also has **real-world road vehicles** from RoadKit (`js/models/road/`, [docs](../models/road/README.md)),
built for the game CityExplorer (Warsaw 3D): the FSO Polonez 1500 first. They drive on the same ground, by forces like
the rovers (the land behaviour `js/behaviors/land/drive.js` — see “Driving by forces” below); their own `update` does the wheels (Ackermann steering), the suspension on the ground, body roll
and squat, the lamps (NIGHT) and the driver's door (WORK). A **Paint** list shows their colours.

## The vehicles

The story's world has no people, so every vehicle is a robot: sensor heads,
lamps, a sensor band where a windscreen would be, and no cabins.

| id | Name | What for | Drive | Top speed | Work |
|---|---|---|---|---|---|
| `scout` | SCOUT | explores and maps | 6 wheels on rockers, front and rear steer | 58 km/h | the camera head looks around |
| `hauler` | HAULER | carries materials (mine → refinery → base) | 8 wheels, the front two axles steer | 72 km/h | tips its bed |
| `crawler` | CRAWLER | digs where wheels sink | 2 tracks, turns on the spot | 25 km/h | lowers the drill arm, spins the auger |
| `constructor` | CONSTRUCTOR | lifts modules into place | 4 big wheels | 43 km/h | swings the crane |

Units are metres. The origin is the ground under the middle, up is +Y and
the front is +Z.

## How it moves

The caller places and turns `group` on the ground. The kit animates
everything inside it in `update(t, dt, opts)`:

- **Suspension.** `opts.contact(x, z)` gives the ground height under each
  wheel. For tracks, there are four points per track.
  - A plane is fitted through those points by least squares. The body
    settles on it on springs, which gives the height, the pitch and the roll.
  - Each wheel takes up what the plane misses, within ±0.3 m of travel,
    on a stiffer spring.
  - A shock absorber stretches from the body to each hub.
- **Wheels** spin at `speed / radius`. The steered ones turn up to ±0.45 rad;
  the rear ones turn the other way (the scout).
- **Tracks.** Each belt has its own copy of the tread texture, scrolled at
  `speed ± steer`, so on the spot they run in opposite directions.
- **Lamps.** `opts.lights` sets the glowing faces and one SpotLight per
  vehicle (two would cost too much).
- **Beacon.** It blinks harder while the vehicle moves or works.
- **Work.** `opts.work` (0..1) is eased in.
- **Dust.** `makeDust()` is a pool of 400 soft points in the world.
  `opts.dust` makes the wheels throw some, more at speed.

`drive(state, input, def, dt)` is a simple driving model in a flat frame:

- it accelerates at `def.accel` and brakes twice as hard;
- it reverses at 40 % of top speed;
- it turns at `speed / turnRadius`, or on the spot for tracks.

## Notes

- Hull plating uses big panels (150–380 px on 512). A box face maps the
  whole texture, and the first try (30–110 px) read as brick walls.
- Next:
  - put a vehicle into the surface lab instead of the hover craft. Driving
    there is along great circles, and `contact` comes from
    `surf.groundAt` in the vehicle's tangent frame;
  - give the hauler a real load to carry between modules;
  - the sea vehicles lab: done, see [`marine.md`](../models/marine.md).

## Driving by forces (1.12.0)

The rovers and the road vehicles drive with the land behaviour `js/behaviors/land/drive.js` (engine power, grip,
brakes, rolling and air drag, slopes, tyres or tracks, water drag and buoyancy) instead of VehicleKit's kinematic
`drive`: on the land lab's ground a rover now stops in deep water by itself. The amphibian, the tram and the aircraft
still use the old drive (their own behaviours come later — docs/guides/lab-breakdown.md).

## The amphibian by forces (1.13.0)

The amphibian floats and drives with the water behaviour `js/behaviors/water/craft.js` (buoyancy, propellers, rudder,
wheels on the ground with traction and slope); MarineKit only shows the pose (`update(…, { pose })`).

## The tram on a track (1.14.0)

The PESA Swing runs on a track loop (~700 m: two 160 m straights, two 60 m curves) laid on the ground, with the
wheel-on-rail physics from aTrain (`js/behaviors/rail/tram.js`, track `js/behaviors/rail/path.js`, rails and sleepers
`js/models/structures/railway/path-track.js`). W sets the wanted speed (the traction controller follows it), S brakes;
AUTO drives at most 30 km/h. Too fast into a curve and it derails (about 45 km/h on the 60 m curves) — choosing the
tram again puts it back. The physics runs flat; the track and the sections get the ground's height.

## The aircraft taxis by forces (1.15.0)

The Spitfire on the ground moves with the flight behaviour (`js/behaviors/air/flight.js`: wheels on springs, brakes,
the tail wheel steered with the rudder, the propeller's thrust): W / S move the throttle lever, A / D the rudder, S at
idle brakes; AUTO taxis at low power. With full power and a long run it can lift off — the same forces as in flight.

## Shared base stage (1.16.0)

The page stands on the base stage of the scene editor (`js/scene/stage.js`): the SkyKit sky, light, fog and sky
environment come from it (the stage's afternoon; with the land lab's ground — its saved weather), with the land lab's
far horizon (sky 20 km, sea 16 km, the camera to 40 km). **Ground → Land lab** is built by the stage (`stage.setLand`
from what the land lab saved, `gameLab.land.v1`): terrain, a sea that knows the terrain, water regions, buoys; the
amphibian floats on the stage's waves. The plain ground (hills and bumps, the same function for the mesh and the
wheels) stays: a fine 400 m grid and a coarse 4 km grid of the hills around it reach the horizon, both following the
vehicle on a 40 m step. NIGHT: the sun below the horizon (the night sky), the lamps on.

**Ground moisture** and **Snow** (Drive and ground) change the grip of the wheels, by the same numbers as in a scene
([`../scene/conditions.md`](../scene/conditions.md)): wet ground 81 %, from 3 cm of snow 29 % of the dry grip. Tracks keep the dry grip.

## Spacecraft landing (1.17.0)

The ShipKit spacecraft with motion numbers (Codewing, Scribe, Swarmer) are on the list with the landing behaviour
(`js/behaviors/land/lander.js`): gravity and air from the ground — the plain ground is Earth's, a land lab ground from a
planet brings the planet's (Luna: weak gravity, no air). The ship starts 40 m up with the lift thrusters off. AUTO is a
controller that holds 1.5 m/s down and sets it on its four landing pads; by hand: Space — lift thrusters, W / S — the
main engine, A / D — yaw. Touching down faster than 5 m/s breaks it.

## Smoke and sparks (1.25.0)

The train's exhaust smoke and the sparks from under its wheels come from the physics, as in aTrain
(`js/render/effects/rail-fx.js`, drawn by `js/render/effects/land.js` — the effects lab's Smoke (land) and Sparks (land)):
the more tractive force against the engine's power, the thicker the smoke; sparks from the wheels' slip friction power
and a quarter of the flange friction power (spinning on start, a locked wheel, tight curves). At night the smoke is darker.

## Rail sounds (1.24.0)

The train and the tram sound from the physics: aTrain's acoustic events (rail joints, sleepers, the knuckle, the chain,
the buffers) play at their place, with the rolling and the flange squeal (`js/audio/rail-sounds.js`).

## Model sounds (1.23.0)

The lab listens to the models (`hearModel`, `js/audio/model-sounds.js`): the work part's button (the Polonez's door, the
bus's pneumatic doors, the tank's hatch, the Spitfire's canopy), the Spitfire's gear and flaps play their sounds at the
part, through the engine mixer, the camera as the listener ([`../audio/README.md`](../audio/README.md)).

## The grapple loader from the junkyard (1.18.0 – 1.22.0)

*Junkyard · grapple loader* in the list: JunkKit's wheeled scrap loader (`js/models/junkyard/vehicle/grapple-truck.js`,
from the junkyard game) as a family of its own (`js/labs/vehicles-land/junk.js`) with the behaviour *grapple loader*
(`js/behaviors/land/grapple.js`, [../behaviors/README.md](../behaviors/README.md)): it drives by forces, slews, swings
the boom and the stick, the grapple hangs on a ball joint and its four jaws press on what they grab. The junkyard's
items lie in front of it (tyres, drums, newspapers, a box, a pot, a tractor tyre). Keys as in the game: W/S, A/D,
←/→ slew, ↑/↓ boom, R/F stick, Space the grapple; PUT IT ALL BACK lays the items out again. Since 1.20.0 the chassis
leans on its four springs (pitch, roll and the load on each wheel are shown) and the items collide with each other, with
the loader and with the ground. Since 1.21.0 the items are rigid bodies of the shared item world
(`js/behaviors/land/items.js`): they topple, tumble and roll over from impacts; their boxes come from the game's
colliders (`js/models/junkyard/properties.js`). Since 1.22.0 tyres, drums and pots are cylinders and roll; the loader
feels what it hits (the items' recoil slows and turns it, rocks it on its springs and swings the grapple), and the
boom and the stick bend in an arc under the load, as in the game.
