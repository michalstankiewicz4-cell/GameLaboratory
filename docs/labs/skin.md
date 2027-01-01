# Body Surface Lab — skin, fur, feathers, scales

`labs/skin.html` (`js/labs/skin/skin.js`), kit **SkinKit** `js/render/skin/skinkit.js` (parts in `skinkit/`: kinds and presets, map generator, wounds, hair, texture maps). What a living thing is covered
with, generated from code — no image files. Like MatKit for models: a surface is a short description (kind, colours,
pattern, sizes in metres, seed) and the maps are generated from it, seamless, the same every time. Shown on preview
shapes the size of body parts (a sphere like a head, a capsule like a limb, a knot, a plate) on the labs' shared base
stage (`js/scene/stage.js`). Settings are kept in the browser (`gameLab.skin.v1`).

## Kinds

| Kind | What is generated | Settings |
|---|---|---|
| Skin | pores (small dimples), short wrinkles, lumps; tone with mottling, blush, freckles; oily shine in patches; red light through thin skin against the light (`js/render/translucency.js`) and a reddish sheen | pores, freckles, wrinkles, blush, oily shine, light through skin |
| Fur | **real hairs** (default): every hair a tapering strand from its root on the shape (roots spread by triangle area, up to 220 000), bent by its weight and the wind, turned to the camera, darker at the root; or **layers** (faster, shell fur: copies of the shape pushed out along the normal, each drawing only hairs longer than its height); pattern on the hairs and the skin under them | hair length, hairs per cm, layers, droop, pattern size, undercoat dark; pattern: none, stripes (tiger), spots (cheetah), rosettes (leopard), patches |
| Feathers | contour feathers in overlapping rows — at every point the feather whose tip lies there is on top, so each tip covers the next row's roots; shaft, barbs, darker roots; iridescent sheen | element size, iridescence; pattern: plain, bars, edged, spots, eye (peacock) |
| Scales | reptile (polygonal, nearly tiling, domed), fish (round, overlapping, silvery, growth rings), dragon (large, pointed, keeled); the pattern is read at each scale's centre, so a scale has one colour; darker skin between scales | element size, keel, shine; scales of: a reptile, a fish, a dragon; pattern: none, bands, blotches (python), diamonds |

Common: texture size (metres of body one copy of the maps covers — the elements keep their real size inside it),
roughness, bumps, **wetness** (dry · damp · wet: darker, smoother, a glossy film of water; wet fur is shorter, droops
more and clumps into points — hair tips pull to their clump's centre, in layers only the clump's middle reaches high),
**wounds** and **blood** (like wear and rust in MatKit): cuts with a deep, wet, dark red inside and a swollen red rim,
claw marks (three parallel scratches) when stronger — on scales and feathers they show the flesh, in fur the hair is gone
there; blood as splashes with drops around and runs downwards (falling v), also from the wounds; **fresh** (dark red,
glossy) or **dried** (brown, matt, a darker edge); fur takes the colour (matted hair). Wounds and blood are not
repeated with the texture tile: they are an overlay laid once over the whole body (`injuries(def, { res, body })` —
`body` is the metres of body over the shape's whole UV; colour with coverage, normals of the cuts with hair/no hair in
alpha, roughness), sizes in real metres (cuts 2–9 cm, claw marks 8 mm apart, splashes 1–6 cm).

## Relief

Skin, feathers and scales can be **relief (3D)** or **flat (like bricks)** (`relief`). Relief is parallax occlusion
mapping: the height map (R channel of the roughness texture) is traced along the line of sight in 24 steps, and every
map is read where the ray hits — so scales and feathers overlap and hide each other at an angle instead of only being
shaded by the normal map. Depth in metres from the element size (skin: from pores and wrinkles) times *Bumps*. The
silhouette stays the shape's own.

The normal map's green channel is the drop of height towards larger `v` (up the body); on the PNG preview the first row is at the top, so there it is
flipped (0.221.2).

## Inertia

Fur feels the shape's motion: each frame the shape's turn (the change of its orientation) and the direction of gravity
in its own frame go through a damped spring, so the hairs lag behind when the shape starts turning, swing past when
it stops, sway when gravity changes direction, and lean outwards when it spins (centrifugal). In the lab: right-drag
or Shift-drag spins the shape with momentum.

## Far away

Fur thins with distance: full beyond 4 m — half, beyond 12 m — a quarter (hairs: the first k of a random order are an
even sparser set; layers: fewer, spread over the same length).

## For AI

`SkinApi.make(description)` (a bad field — an error naming it), `preset(id)`, `presets`, `kinds` (fields and choices),
`def`, `maps()` (PNG data URLs), `shells`, `strands`. The JSON window takes and gives the same description.
In code: `makeSurface(def, { res })` → `{ material, textures, maps, dress(geometry) → { object, update(dt, camera,
{ wind }), setRepeat(u, v), dispose() }, setRepeat, dispose }`; `normalize`, `generate`, `canvases`.
