# Land Lab — procedural land and sea

`labs/land.html` (`js/labs/land/land.js`), kit `js/envs/land/landkit.js`. Land and sea from one seed, from 0 % to 100 % land, on a
map that wraps around (a torus) or is bounded by a barrier, under the SkyKit sky, with the WaterKit sea (shallows,
surf, waves dying on the shore) and the transformer's ORP Błyskawica to sail through it. Settings are kept in the
browser (`gameLab.land.v1`) and copied as JSON (`{ map, water }` — the terrain and the waters with rivers, ice and
biomes); the same seed and settings always give the same map.

In the **Terrain** group with the cave lab (land · caves · surface: one switch on the bar, one glow in the menu): a cave is
terrain too — in the scene editor the whole level can be a cave (Surface → Underground, [`caves.md`](caves.md)). Joining
the two (a cave entrance cut into the land) and the scene doctor's seam rules are planned (`TODO.md`).

## Generator (`generateTerrain`)

1. **Periodic noise**: gradient noise whose lattice repeats across the map at every octave, warped by more periodic
   noise for wandering coastlines. Because every term repeats, the map's left edge continues into its right edge and
   the top into the bottom — no seam, no mirroring. The same noise serves bounded maps.
2. **Shape**: Islands (4 cells), Archipelago (9 cells, many small islands), Coast (a periodic continent term: land on
   one side, open sea on the other), Fjords (ridged noise: sharp crests and deep, narrow inlets), Highlands (ridged,
   high relief). Two more shapes are **carved by rivers** (`js/envs/land/fluvial.js`, next section): mountains and rolling hills.
3. **Erosion**: water droplets (0.35 × erosion × res² of them) run downhill, pick up material where they speed up and
   drop it where they slow down — valleys, gullies and fans at the foot of slopes. Wrap-aware on a torus.
4. **Sea level at the quantile**: the land share is exact (the requested fraction of texels ends above 0). 100 % land
   is allowed (no ship then: the camera flies).
5. **Heights in metres**: land rises from low beaches to the highest peaks (relief); the sea floor has a shallow shelf
   near the coast, then drops to the sea depth.
6. **Bounded map with a mountain barrier**: a range raised along the edge.

Map size 4–102 km, heightmap 256²–1024² (512² over 8 km: 15.6 m texels, about 0.9 s to generate; river-carved shapes about twice as long). Grids of
1024² are generated in a worker (`world-later.js`, `world-worker.js`), so the page keeps working; a scene or ▶ Play still builds its land on the page.

### Fine relief (2027-01-02)

The switch **Fine relief** in the Map window (`map.fine`, off by default) adds what is smaller than the map's texel, down to half a metre: gullies and
ribs on the slopes, banks, bumps of the ground. It is meant for large maps: 51 or 102 km at 1:1, where a texel is 50–100 m. Volcano Land is not used or changed.

| File | What it does |
|---|---|
| `js/envs/land/relief.js` | the relief of a place from the map, the place and the seed (no Three.js, runs in node and in a worker) |
| `js/envs/land/fineground.js` | the levels of detail round the camera on the card, GLSL `gnd(xz)` — height and slope |
| `js/envs/land/finepatch.js`, `fine-worker.js` | one rectangle of a level; the worker that counts them |

- **No tiles to see.** Every place is counted from its own coordinates, so nothing repeats, there are no seams, and the order doesn't matter. The map says where
  the mountains and rivers are; the relief only adds to it. The sea and the coastline stay as they were (the relief fades in from 0.3 to 14 m above the sea).
- **Gullies**: stripes of noise laid along the slope, each shorter wave following the slopes made by the longer ones, so they branch (waves from
  1.3 texel, at most 160 m, down to 7 m). Known from Shadertoy as erosion noise (Clay John, 2018); written anew here. Under them the map is read smoothly
  (bicubic), so its grid doesn't show.
- **By a stream** the relief is almost gone in the channel's texel and full from three texels away (`calmNear`), so the water lies in its valley.
- **The same ground everywhere**: `sampleHeight` adds the relief, so wheels, feet, trees, rocks, lava and streams stand on what you see. Test DR-02 compares
  the picture's numbers with the physics.
- **Levels**: seven windows of 512 × 512 points, the first every 0.5 m (256 m wide), each next twice as coarse and twice as wide (the last 16 km); farther
  out the map itself. A level turns into the next smoothly at its edge. When the camera moves only the new edge is counted (in a worker); right after
  loading the picture sharpens for a few seconds. From high up the dense levels are not used.
- River-carved shapes with this switch also get a last bend of the valleys (`twist` in `fluvial.js`): on texels of 100 m the straight runs of the grid
  would be a kilometre long.
- Assumptions: the depth of a gully (0.11 of its wave), the slope it needs (from 3° to 24°) and the bumps (`GULLY`, `ROUGH`) are chosen by eye, not measured.
- Cost, measured here on a server without a graphics card: 1.4–3.5 µs a place, a 51 km land at 512² about 6 s, 102 km at 1024² about 23 s. Memory on the card: 29 MB.
  Maps without the switch give exactly the same heights as before (test DR-04). Tests: `tools/quality/tests/relief.mjs`.

### Land carved by rivers (`js/envs/land/fluvial.js`, 2027-01-01)

Shapes `rivers` (mountains) and `hills`. The method comes from the programs that computed Volcano Land (`teren.c`, `pagorki.c`, git
commit `75565ae`), rewritten here for a map from a seed that can wrap around; Volcano Land itself is not used or changed.

- The noise only says where the land is, how fast it rises (ranges inland, plains at the coast) and how hard its rock is. The valleys come from water.
- Every step: each point drains to its steepest neighbour, hollows overflow at their lowest rim (priority flood), the drainage area A is summed
  downstream, and the streams cut: dz/dt = uplift − K·A^m·slope (stream power), solved implicitly from the mouths up (Braun and Willett 2013).
- Mountains: m = 0.5 and slopes no steeper than a limit (rockfall). Hills: m = 0.8 and soil creep, which rounds the crests (Perron et al. 2009).
- Four grids, from 1/8 of the detail to full: main valleys first, then tributaries. Between grids the map is bent a little, so valleys don't follow
  the eight directions of the grid.
- The same settings mean something else here: **Erosion** is how long the rivers worked (0 — the raised land untouched), **Roughness** the steepest
  slope allowed. From every point water can reach the sea (test RZ-02), which the streams to come will use.
- Assumptions: uplift, rock hardness and time steps are chosen for relief, not dated; the peak height is the one you set. No water in the valleys yet, only its course (next section).
- The older shapes give exactly the same heights as before (test RZ-01), so ready scenes and saved lands don't change.

### Streams (`js/envs/land/streams.js`, 2027-01-01)

Where rain runs off the land: springs, courses, joins, mouths, and how much water there is. The numbers only — the
water that follows them is described below. Works on every land of the generator, changes nothing in it,
and is counted only when asked for (about 0.2 s at 512²).

- **In the lab**: blue courses on the chart, **Show the courses on the land** draws them on the terrain, and section Streams gives the numbers.
- **In a scene**: `stage.streams` (behaviours: `world.streams`) and the nearest one `streamAt(x, z, max)` → distance, direction,
  water level, flow, width, depth, speed. Every stream is a list of points from the spring to the mouth; the format is at the top of the file.
- How: every point drains to its steepest neighbour, hollows fill up and overflow at the lowest rim (the same routing as the carving),
  the catchment and the runoff are summed downstream. On smooth slopes with nothing to lead the water a gentle waviness from the seed picks the way.

| Number | Value | Source |
|---|---|---|
| a spring starts at | 0.25 km² of catchment | field mapping: 0.1–0.5 km² (Colorado, flow heads) |
| average runoff | 5.5 l/s from a km² in the lowlands, rising to 25 at 800 m | Poland's average 5.5 (Fal 1997), the San and Solinka in the Bieszczady 23–27 |
| channel full to the banks | width 2.70·A^0.352, depth 0.30·A^0.213 (m, km²) | Bieger et al. 2015, curve for the whole USA |
| speed | Manning, n = 0.32·S^0.38·R^−0.16 | Jarrett 1984, steep streams |
| water on an average day | the channel's width × r^0.26, depth × r^0.40, speed × r^0.34 (r — flow against the full channel) | Leopold and Maddock 1953 |

Assumptions: the runoff grows evenly with height; no streams in a desert; none on the land of planets (the numbers are Earth's);
Jarrett's roughness was measured at slopes of 0.2–4 % and is used on steeper ones too. The flow is a yearly average:
it does not follow the weather yet. On a map with an edge the streams leave over it; on a land without sea they end in its lowest hollows.
A stream is narrower than one texel of the map (15.6 m), so the valley floor is as wide as the map's detail allows.
Tests: `tools/quality/tests/streams.mjs`.

### Water in the streams (2027-01-01)

The stream cuts its channel into the ground and water flows in it: riffles, steps, waterfalls and ponds. Works the same on WebGL and WebGPU.

- **In the lab**: section Streams, **Water in the streams** (on by default). Click the chart on a blue course and fly down to it.
- **In a scene**: the land's `water.streams: true` (the lab saves it with the land), or `stage.setStreamWater(true)`. Lands saved earlier have no such field
  and look as before. `stage.terrainAt` includes the channel, `stage.waterAt`, `waterLevel` and `isWater` know the streams and ponds, `stage.brookAt(x, z)` — the water's level or null.
- Plants do not grow in the water and stand lower on the banks, stones lie on the bed, snow stops at the water's edge.

| File | What |
|---|---|
| `js/envs/land/streambed.js` | the channel every metre: course with bends, water level, steps, banks, depth, foam (no Three.js, runs in node) |
| `js/envs/land/bedcut.js` | the channel in the terrain near the camera: a window of 256 × 256 m with a texel of 0.5 m; `cutAt(q)` in GLSL |
| `js/envs/land/landkit.js` | two denser grids near the camera (about 1 m and 0.5 m), shown only near a stream |
| `js/envs/water/streamwater.js` | the water: ribbons along the channels, falling sheets, ponds |

| Number | Value | Source |
|---|---|---|
| bends | length 10.9 · width, belt 2.7 · width^1.1 | Leopold and Wolman 1960 |
| steps begin at | a slope of 4 % | Montgomery and Buffington 1997 (step-pool 3–10 %, cascades above) |
| distance between steps | 1–4 channel widths, from the seed | the same |
| water over the lip | critical speed, then free fall (9.81 m/s²) | hydraulics |
| bank above the water | the full channel's depth less today's | the table above |

Assumptions: the terrain is only ever cut, never raised, so a step lies at the level of its lower end; steps are at most 10 m high (the highest on our
mountain land is about 5 m); banks slope at 39–66°; the plunge pool is 0.35 of the drop, at most 1.5 m; bends fade out by a slope of 4 %;
hollows shallower than 0.3 m are cut through, deeper ones fill up as ponds. The flow is the yearly average and does not follow the rain.

Limits: farther than about 100 m from the camera the channel is not cut (the water lies on the ground there); the water reflects the sky only; no spray at the
foot of a fall, no sound, no ice. A tributary may stand up to 0.5 m above its ground for a few metres at the junction (about 1 point in 2,000).
Cost: about 0.3 s once per land, then 13–20 ms whenever the window moves (every 16 m of the way). Tests: `tools/quality/tests/streambed.mjs`.

### Volcano (2027-01-02)

On a land with the biome **Volcanoes** the highest cone erupts: lava runs from a vent below the rim, a lava lake stands in the crater, and a plume of gas
drifts with the wind. Works the same on WebGL and WebGPU.

- **In the lab**: window Volcano — on by default, seen only where the map has a volcano. **In a scene**: the land's `volcano: { on, rate, hours, pace, gas, ash }`
  (saved with the land), or `stage.setVolcano({…})`. Lands without the field have no eruption.
- `stage.terrainAt` includes the lava (it raises the ground), `stage.lavaAt(x, z)` → `{ rise, depth, temp, skin, speed, flow }` or null, `stage.volcano` — the numbers,
  `resetVolcano()`, `seekVolcano(s)`. The same settings and time always give the same lava, so a game save keeps only the time.
- Lava floods streams and removes the plants it reaches; where it enters the sea it builds new land under steam.

| File | What |
|---|---|
| `js/envs/land/lava-flow.js` | the lava counted on a grid of 10 m in steps of 5 s: thickness, temperature, speed, crust (no Three.js, runs in node) |
| `js/envs/land/eruption.js`, `lava.js` | its map for the terrain and its look: crust, cracks, glow |
| `js/render/effects/volcano/plume.js` | smoke and steam; `plumeAt` — where the plume is after t seconds |

| Number | Value | Source |
|---|---|---|
| flow between cells | Bingham fluid: ρgS·h³/3η · (1 − 3/2·a + 1/2·a³), a = τ/(ρgS·h) | the MAGFLOW / GPUFLOW family of models (Etna) |
| erupts at, freezes at, density | 1360 K, 1143 K, 2600 kg/m³ | the same, aa lavas |
| viscosity | melt: Giordano and Dingwell 2003, 0.05 % water; crystals: Einstein–Roscoe | the same; Harris and Rowland 2001 (FLOWGO) |
| yield strength | 6500·φ^2.85 + 0.01·(e^(0.08·ΔT) − 1) Pa | FLOWGO; the second term after Dragoni 1989 |
| cooling | glowing cracks and crust radiate (ε = 0.95); the crust covers 0.9·e^(−0.16·v) | FLOWGO |
| crust temperature | 303 − 60.8·ln(hours) °C | Hon et al. 1994, Kilauea |
| glow | Planck's law | `js/render/forge/optics.js` |
| plume rise | radius = 0.6 · rise; stops at 2.6·(F/(u·s))^(1/3) | Briggs |

**Against measurements**: on an even slope of 8° the flow reaches 53–69 % of the length measured on Etna for the same supply
(L = 10^3.11·E^0.47, Calvari and Pinkerton 1998: 1 m³/s — 680 m against 1290 m; 10 m³/s — 2.5 km against 3.8 km). Nothing was tuned to close the gap: cells of 10 m
spread the lava wider than a real channel a few metres across. On our islands it usually meets the sea first.

Assumptions: the vent lies on the slope two crater radii from the middle, below the lowest place of the rim; the lake stands at a quarter of the crater's depth and circles at up to
0.3 m/s; 15 % of crystals at the vent; under water lava cools 50 times faster; the glow is shown 6 times brighter than it is, as in photographs taken by day;
the atmosphere is slightly stable (1.2·10⁻⁴ s⁻²); 300 MW of heat in the gas.

Limits: one volcano at a time, within 3.2 km of it; no lava fountains, ash fall or explosions; objects, buildings and the player do not burn yet; the lava lights the ground next to it
only roughly, and no other objects. Cost: about 1–2 s for the first 6 hours of the eruption, then a few milliseconds a second. Tests: `tools/quality/tests/lava.mjs`.

## Water bodies by region (`js/envs/land/regionkit.js`)

One world, several kinds of water. A **region map** (two RGBA8 textures over the map) holds, for every texel, the weight
of each water body — ocean, fjord, lake, river, harbour water, ice — and the flow (x, z, up to 2.5 m/s). The sea shader
blends the bodies' looks and behaviour by those weights (see `docs/labs/water.md`), so there are no seams between them; the
ship reads the same blend in JS (`regionAt`): sheltered water gives it smaller waves, the current carries it, and the
status line says what water it is in.

| Layout | What it shows |
|---|---|
| One water body everywhere | The generator's terrain (shapes above) with one body (e.g. a whole map of lake water or pack ice) |
| River mouth | A river winds down to the coast (current 1.7 m/s upstream), widens into an estuary (0.5 m/s) and pushes a brackish, silty plume out to sea; the channel runs on past the coast and fades into the sea floor |
| Lake with a canal | A dark, peaty inland lake (25 m) reaches the sea down a dredged canal (90 m wide, 7.5 m, steep banks, 0.35 m/s); the canal water turns from lake to sea along its length |
| Fjord entrance | Open sea and skerries, a sill at the mouth (~38 m) and the deep basin (≥160 m) between walls of 500 m and more; the water turns from ocean to fjord over the sill |
| Sheltered bay | A bay dredged to 11 m behind a low sandy spit with dunes; calm, murky harbour water with oil inside, the entrance at the west end of the spit |
| Ice edge | Open sea to the south, loose floes that thicken into pack ice to the north, open leads (polynyas), islands |
| Mixed from the seed | The generator's terrain classified: the largest water is the open sea, other enclosed waters are lakes, narrow water (< ~1 km) between high ground (> ~150–400 m within 700 m) becomes fjord; *Rivers* (0–6) run from the hills down the distance-to-the-sea field with a meander, are carved into the land (width 28→118 m, depth 3→6 m, a valley blended into the ground) and carry a current that slows towards the mouth; *Ice from the north* adds an ice edge |

**Transitions**: land texels take the weights of the nearest water (so the blur does not pull the sea's look up a river),
then the weights and the flow are blurred over *Transition* metres (60–1,600 m) and normalised. The chart tints the
water by body and names the waters. The hand-shaped layouts are bounded maps; *One body* and *Mixed* follow the map
settings (wrap-around or bounded).

**Not the final map generator.** This is the layer that mixes the waters and shows their transitions and joins; the
game's map generator (scale, spawn points, balance, objectives) comes later on top of it. The same layer is meant to
take **land biomes** (desert, tundra, tropical…: another set of weights driving the terrain's palette and vegetation)
and, further on, **other planets** (a bundle of sky, water and biome palettes).

## Biomes (land)

A second set of region weights reshapes the land and picks the terrain's palette: eleven biomes — **northern**
(temperate: grass, heather, rock, snow on real heights), **plains**, **desert**, **taiga**, **tundra**, **mountains**
(alpine), **steppe**, **savanna**, **wetlands**, **tropics**, **volcanoes** (1.12.0) — one over the whole map, or mixed:

- *Zones* lays out the first three (northern, plains, desert) by region (large noise fields), as before 1.11.0.
- *Climate zones* (1.11.0) — every biome: two noise fields, **temperature** (cooler higher up) and **moisture** (wetter
  low down, by the shore), and the biome whose centre in that space is nearest wins, softly (tundra cold, taiga cold and
  wet, northern mild and wet, plains mild, steppe mild and dry, desert hot and dry, savanna hot and half-dry, wetlands
  very wet, tropics hot and wet); **mountains** come from height (from ~45 % of the relief up), **wetlands** only on
  low ground, **volcanoes** from a field of their own (geology, not weather: patches on ~5–10 % of the land); traces
  below 0.4 % are cut. Temperature and moisture are spread over their whole range (1.13.0), so the hot and dry biomes
  are about as common as the cold ones: over five 8 km maps on average ~29 % hot (desert, savanna, tropics), ~24 %
  cold (tundra, taiga), the rest mild, mountains and volcanoes — one map can still be mostly one or the other. Generating takes longer than one biome (~3.5–5 s at 512² against ~1.5–2 s).

*Zone transition* (0.2–4 km) blurs the borders in both mixes. The heights blend by weight, so a desert slides into
plains without a step.

| Biome | Shape | Ground |
|---|---|---|
| Northern | the generator's terrain as it is | muted grass, dry patches, heather, scrub, rock on steep faces, snow on high gentle slopes |
| Plains | relief pressed to a few tens of metres (≤ ~40 m), long low swells (~1.6 km) and small hummocks (~0.5 km), a beach only right at the water | lush meadow; farmland on the flat ground — long strips of wheat, stubble, ploughland and pasture, hedges and tracks between them (fades with distance) |
| Desert | stepped plateaus (mesas) with cliffs where the ground is high, dune fields where it is low: crests across a west-south-west wind, ~330 m apart, up to ~24 m, long windward slope and a short slip face, in dune seas with flat stony plains between | warm sand with wind ripples close up, desert varnish on flat stony plateaus, red-brown rock on cliffs |
| Taiga | land planed by the ice sheet: rolling, ~40 % of the relief, moraines and drumlins in rows | dark moss and needle litter, pale lichen patches, rock on steep faces, snow only high up |
| Tundra | low and flat (≤ ~25 m), hummocks of frost heave | lichen and dwarf-shrub browns, frost polygons, snow patches lingering in hollows |
| Mountains | the relief raised and sharpened into ridges (ridged noise), the valleys stay where they were | alpine meadows with flowers, scree and grey rock, snow from a lower line than in the north |
| Steppe | wide flat grassland (≤ ~20 m), gently rolling, cut by narrow gullies (balkas) | golden dry grass, pale soil in the gullies |
| Savanna | gently rolling (≤ ~30 m) with lone granite domes (inselbergs, up to ~120 m: steep at the foot, rounding towards the top — 1.13.0) rising out of the grass | tall dry grass, red laterite soil, grey granite on the domes |
| Wetlands | nearly at the water's level (~0.4–7 m), flat | sedge green, dark peat and moss, glossy standing pools (drawn by the ground, not water bodies) |
| Tropics | a low coast, then steep rounded cone hills packed close (~30 % of the relief plus ~16 % in the cones), deep valleys | deep lush green, darker in damp hollows, red laterite where bare, rock only on cliffs, pale coral-sand beaches |
| Volcanoes | lava plains (low, lobed flows) with stratovolcano cones: one in ~70 % of the ~3.5 km cells (always one on a map of a single cell), 0.8–1.5 × the relief high, concave flanks, a crater with a low rim; the cone fades out wider at the water (a lake in it reads as a crater lake) | black cinder and ash, red-brown scoria in patches, dark lava lobes with a ropy surface close up, grey ash on the steep flanks, a little green on old low ground, snow on high summits, black sand beaches |

The chart colours each biome; snow shows on high mountains, taiga and volcanoes, volcanic beaches are black.

Ground only: **plants and rocks as objects** (trees, bushes, grass blades, boulders, scree) get their own labs — the
terrain's colours stand in for them until then. Rivers carved in *Mixed* follow the reshaped land (a meander swings
the course from side to side down the distance-to-the-sea field).

## Relief shading (1.9.0)

The shape of the ground reads even under a high sun that casts no shadows (LandKit, `js/envs/land/landkit.js`):

- **Sky visibility** (`skyVisibility(T)` / `skyTexture(T)`, baked with the map, ~0.2 s at 512²): for every texel the
  highest horizon in 8 directions out to ~70 texels (~1.1 km at 8 km / 512), sky seen = the mean of 1 − sin(horizon
  angle). A plain sees all of it, gullies, hollows and the foot of slopes less. It darkens the sky's light on the
  ground (squared), its reflection, and a little of the sun's (cavities and gully floors hide in their own small
  shadows): `terrain.skyOcc` 0…1 (1 by default).
- **The normal per pixel** from the heightmap: far away the grid is 4 texels wide, the shading keeps the map's detail.
- **Fine relief close up** (fades out by ~260 m): tufts and stones on grass, stronger and sharper on rock.
- The ground's detail noise wraps its lattice every 289 cells before hashing: far from the map's origin the hash had
  lost precision and drew stripes close to the camera.

## Ground (1.10.0)

The terrain's surface besides the biomes' colours (LandKit):

- **Scree and gravel** at the foot of rock faces (moderately steep ground below the cliffs, in patches), with a pebbly
  fine relief.
- **Mud** in patches on flat northern shores — dark, wet, smoother; not every shore is a beach.
- **Sand** close up (within ~35 m): wind ripples ~12 cm apart across a west-south-west wind and grains, on beaches,
  the plains' shore and desert sand.
- **Forest litter** under the forests of the scene's vegetation — needles, leaves, moss (the plants lab: forest cover,
  `terrain.setForest(tex, season)`); without vegetation, none.

## Wet ground, puddles and snow (1.16.0)

The window **Ground and season** (the look lab's, `js/labs/shared/conditions-window.js`) counts moisture and snow from this lab's
weather, and the terrain shows them: darker wet ground, puddles on flat ground, snow with drifts behind the hills
(`js/envs/land/cover.js`; numbers and assumptions in [`../scene/conditions.md`](../scene/conditions.md)). Off on the ground of a planet.
**The clock runs** starts at noon of the chosen day and takes the sun over from the lab's sliders.

## Map edge

| Topology | What happens at the edge |
|---|---|
| Wrap-around (torus) | The ship sails out of one edge and in at the opposite one. Land and sea continue (periodic heightmap, texture set to repeat); the waves continue too (every wave vector snapped to whole cycles over the map size). The chart shows the ship's position modulo the map. |
| Bounded — buoy line | A line of red buoys 60 m inside the edge (one instanced draw call); the ship stops at it. |
| Bounded — mountain range | Mountains along the edge, in every layout of the waters; beyond it the terrain stays high. A planet's ground keeps its own heights, so there it is the invisible wall. |
| Bounded — invisible wall | The ship stops 60 m inside the edge. |

## Drawing

- **Terrain** (`terrainMeshes`): two grids centred on the camera — a fine one (256² cells of one texel) and a coarse one
  (192² cells of four texels, out to the horizon, with a hole under the fine one) — snapped to their cells so the land
  never swims when the camera moves. The vertex shader reads the height texture (`GLSL_LAND`, wrap or clamp, outside
  height for bounded maps) and its normal; the fragment shader paints by height and slope: sea floor (sand to mud),
  wet and dry sand, muted grass with dry patches and heather, scrub, rock on steep faces, snow on high gentle slopes;
  detail noise fades with distance (no shimmer). Two draw calls for any map size.
- **Sea**: WaterKit with `opt.land` — over shallows the waves die down, the water turns green-blue and clear (the sea
  floor shows), surf foam runs along the shore; no water is drawn over dry land.
- **Fog** thins with the camera's height (the haze lies low), so the overview shows the whole map.

## Ship and cameras

Chase, Bridge, Overview, Free flight (W/A/S/D, Q/E, Shift). Sailing: W/S engine orders (astern … flank, 39 kn), A/D
rudder; the ship runs aground where the water is shallower than its draught (3.5 m) at the bow, stern or amidships,
and stops at a barrier. Click the chart to move the ship (if the water there is deep enough) or the camera.

## Check

`node tools/lab-check.mjs` checks the land lab: plains stay below 80 m and still roll, the desert keeps its plateaus, zones
hold all three biomes, tundra, steppe and wetlands stay low, mountains rise above the northern
relief, tropics and volcanoes cover their maps and the volcanoes' cones stand above 150 m, and climate zones hold all
eleven; every water-body layout builds with its body present, weights summing to 1
and changing by less than 0.12 per texel, the river carries a current with small waves, and the mixed map has rivers,
lakes and ice; then the wrap seam is no rougher than the inside of the map, the land share
matches the request (60 %), 100 % land leaves no ship, the mountain barrier stands at the edge of a bounded map, and
positions wrap; screenshot `tools/out/lab-land.png`.

## Land for the scene editor (1.4.0)

The Map window's **Land for the scene editor** saves the map's settings (LandKit terrain: seed, shape, land, relief,
depth, roughness, erosion, size, resolution, edge; RegionKit waters and biome) under a name as a "land" asset
(`js/scene/assets.js`). The scene editor builds the same terrain on its base stage for the surface Land
(Environment → Land); its ships run aground on it. A saved land can be loaded back (the map is generated again) or deleted.

## Shared base stage (1.4.1)

The lab stands on the base stage of the scene editor (`js/scene/stage.js`): sky, light, fog, the sea and the
terrain come from it (`stage.setWorld(T)` builds the terrain, water regions, biomes and buoys from the generated
world; the sea knows the terrain). The lab's options of the stage: a far horizon (sky 20 km, sea 16 km), standing
waves, the haze thinning with the camera's height. So the scene editor shows a saved land exactly as here.

## Ground from a planet (1.5.0)

**Ground** (Map window, first row): the generator (everything below) or a planet of BodyKit — Terra-1, Pelagia, Rime,
Glacies, Mars, Venus, Cinder, Magma, Luna, Mercury. A planet's ground is a flat 1:1 cut at its equator
(`js/envs/land/planet.js`): heights, seas and ice from the planet's own shader (`BodyKit.planetTerrain`), the same
place its globe and the surface lab show — the biome gives only the look of the ground, the heights stay the planet's; scale as in SurfaceKit (a planet of size 1 is 8 km in radius on the ground,
mountains × R metres of relief). The water is open sea, frozen where the planet's sea is ice (RegionKit layout
`planet`); the biome follows the planet (Earth-like and icy — northern, the rest — desert). Size, detail and the map
edge apply; the generator's settings are switched off. A saved land with a planet goes to the scene editor like any
other (`map.planet`). The sky follows the planet (since 1.6.0): the base stage tints the day sky, the ambient light and the haze with the
planet's atmosphere hue (BodyKit `atmoHue`, Earth 205°), paler, darker and with less haze the thinner the air
(`atmosphere`); an airless world (Luna, Mercury) gets the space sky (BodyKit's Deep field, ShipKit reflections), as in
the scene editor. A world without seas has no water around the cut. The ground takes the planet's rock colour (since 1.7.0, LandKit `uGround` from `T.ground`): grey
regolith on airless worlds, red-brown on rusty ones (Mars, Venus), dark basalt on lava worlds — the same brightness and
pattern, another colour; Earth-like and icy worlds keep the biomes. A lava world's sea is lava (WaterKit `uLava`, the
lava waves and look) whatever sea is chosen. Not yet: a cut elsewhere than the equator.
