# Known gotchas — full stories

Lessons carried over from Space (the parts about the game itself — Supabase, its cache-busting — stayed in
that repository). The ones below are long enough to warrant the full investigation narrative.

## GitHub Pages deploys that look "errored" after a push burst

**A burst of several pushes in quick succession can leave GitHub Pages
stuck "errored" for several minutes — not a Jekyll/content problem,
despite first appearances.** Hit this directly: `gh api
repos/.../pages/builds/latest` reported `status: "errored"` /
`"Page build failed."` (no further detail) for two commits in a row
right after adding `IDEAS.md`, which looked exactly like that new file
had broken something. The real story, found via `gh run list` (the
underlying `pages-build-deployment` Action, which has actual job logs,
unlike the legacy Pages Builds API): those two runs were **cancelled**,
not failed — each push had triggered a new deployment run before the
previous one finished, and GitHub's concurrency group for this workflow
cancels an in-flight run when a newer one starts. The legacy API just
reports a cancelled run as a generic "errored," indistinguishable from
an actual build failure without checking `gh run list` too. Once pushes
stopped for a few minutes, the next run completed on its own (took
3m44s that time, vs. the usual well under a minute — some queue
backlog from the cancelled runs, presumably) and everything deployed
fine. **If a deploy ever looks stuck/errored, check `gh run list
--repo michalstankiewicz4-cell/Space` for the real job status before
assuming content broke the build** — and if several runs show
`cancelled`, the fix is just to stop pushing for a bit, not to go
hunting for what's "wrong" with the latest file.

Repo root also has an empty `.nojekyll` file (added while chasing the
above, before the real cause was found) — turned out not to be what
fixed it, but harmless to keep either way, since this project was never
meant to go through Jekyll processing in the first place (no
`_config.yml`, explicit "no build step" design).

## SVG gradients on straight lines

Found 2026-09-28 in the game's Research window (its tech tree):
the copper traces were stroked with a `linearGradient` in the default
`gradientUnits="objectBoundingBox"`. A perfectly vertical or horizontal
path has a bounding box of zero width or height, and the browser then
paints **nothing** for that gradient — the traces to the nodes straight
above/beside their parent showed only their thin edge and core. Use a
flat colour, or `gradientUnits="userSpaceOnUse"` with coordinates.

## Post-processing and shading lessons (v2.23–v2.25)

Found while building the image effects (PostKit — removed in 0.56.0; its lensing, flare and rays live on in
`js/render/space-fx.js` — and the game's
eclipse lighting):

- **Bloom works on the tone-mapped LDR picture.** The Sun and a sunlit
  ice planet both reach ~0.95–1.0 there, so a low threshold turns bright
  planets into white blobs. Kept: threshold 0.93 with a narrow 0.06 ramp
  (`smoothWidth`); proper selective bloom would need HDR targets or a
  bloom layer.
- **Screen-space lensing must not warp the black hole itself.** Warping
  BodyKit's disk and photon ring (already drawn lensed) made a bullseye;
  the hole is hidden for the scene pass and drawn over the warp.
- **Darkening only direct light does nothing to ShipKit models**: they
  get most of their light from the environment map
  (`envMapIntensity` 2). The eclipse also scales indirect light (to 30 %).
- **`onBeforeCompile` needs a matching `customProgramCacheKey`.** r128's
  default key is the hook's source text — a shared wrapper around
  different original hooks would make materials share a wrong program;
  the wrapper keeps the original key plus a suffix.
- **Several render passes per frame zero `renderer.info`** each time
  (autoReset): the labs set `autoReset = false` and reset it once per
  frame, or the triangle/draw-call counters show the last quad only.
- **Counting frames right after start or a change lies**: shader
  compiles stall the first seconds. Every automatic step-down (auto
  resolution, AUTO preset, the labs' AUTO) waits ~6 s first.
- **Changing the number of lights recompiles every lit material** — why
  presets never touch the ship glow lights (a mid-game hitch).

## Lab-building lessons (2026-10: surface, vehicles, sea, ship shaping)

**Three.js API traps** (met under r128, still true in r188)
- **`THREE.Color` has no `addScaledVector`.** That's a Vector3 method; on
  a colour it throws (it broke the ship lab once). Blend colours with
  `lerp`, `add` or `multiplyScalar`.
- **`LatheGeometry` spreads its UV `v` over the whole profile**, one equal
  step per profile point, caps included. A lathe standing in for a
  cylinder squeezes the texture painted along the side: the engine
  housings' bands merged. Set v by height yourself (ShipKit
  `roundedCylinderGeometry`).
- **Moving a geometry's vertices doesn't move its texture.** The rounded
  box pulls vertices toward the edges, so its UVs are recomputed from the
  new positions.

**Shapes, normals and depth**
- **Vertex normals are ambiguous where a box's faces meet**: three faces
  have a vertex at the same corner. Normals for joints come from the
  shape's own geometry (ShipKit `solidNormalOf`). Vertex normals turned
  fillets into flaps.
- **`ExtrudeGeometry`'s bevel makes the mesh bigger than its shape**: the
  outline grows by `bevelSize` all along the depth, plus `bevelThickness`
  beyond each cap. Anything measured from the shape alone sits inside the
  visible part.
- **A long edge can cross a surface with both ends on the same side.**
  Testing only an edge's ends misses that; test it in pieces.
- **An open lathe is a shell, not a solid.** Treating an engine bell as
  solid gave huge skirts around the nozzles. ShipKit seals a lathe only
  if it closes on its axis.
- **Depth precision far out.** With the near plane at 1 m, depth steps at
  45 km are about 120 m, and a planet's cloud shell z-fights its surface.
  The surface lab keeps sky bodies at 20 km, between an air layer at
  15 km and the star dome at 30 km.
- **Transparent objects draw after all the opaque ones**, whatever their
  `renderOrder`. A transparent "air over the sky" layer with
  `depthTest: false` covered the ground. Keep it depth-tested, and put it
  nearer than what it should cover.

**Grids, tiles and scoped tricks**
- **Equal-angle cube-sphere tiles are narrower toward a face's edges**
  than the `tileAngle` at its middle. Stepping a whole tile to find the
  neighbours skipped one, and the ground right next to the player
  "wasn't loaded". SurfaceKit steps a third of a tile.
- **Swapping `THREE.BoxGeometry` / `THREE.CylinderGeometry` for a build**
  (ShipKit `withRounding`) works because the build is synchronous. Always
  restore in `finally`. Classes that extend them (`ConeGeometry`) bound
  the originals at definition and aren't affected.

## Sound (2026-11: the mixer, the sound labs, scene and UI sounds)

- **A sound check by polling the level meter misses short sounds on a heavy page.** `mixer().level(bus)` reads the
  analyser's last 1024 samples (about 23 ms); a click, a gunshot or a door latch is over before the next poll when the
  page renders 3D slowly (headless, SwiftShader). Check that the event fires (wrap `sounds.play`, count `onSound`
  events) on the heavy page, and measure loudness on a light one (the sound effects lab).
- **The browser's speech synthesis is outside Web Audio**: no meter, no effects, not in a recording — its level is
  0 on every bus. The speech lab's formant voice and whisper are in the graph.
- **A model event at the first frame**: `motion()` starts from the part's rest state (doors shut, gear down); a model
  built with its part already moving reports the first change, not a phantom one.
- **After ■ Stop the parts go back to rest** (behaviour `reset`), which would report doors slamming: the scene's sounds
  play model events only while the game runs (`sounds.model` checks `live`).

## Input: gestures and focus (2026-12)

- **A gesture does not always end with `pointerup`.** The browser can cancel it (`pointercancel` — touch taken over by
  scrolling, a system dialog) or take away pointer capture (`lostpointercapture`). A drag, an orbit or a brush stroke
  that waits only for `pointerup` stays "held" and the next move rotates the camera or paints by itself. Use
  `onGestureEnd(el, fn, { up, capture })` from `js/core/gesture.js`: `fn(e, { cancelled })` runs once per gesture —
  `lostpointercapture` after a normal release does not run it again. `up: false` when the page's own `pointerup`
  handles the release (a click) and `fn` is only for the cancel.
- **A key held while the window loses focus never gets its `keyup`.** Clear held keys (and end drags) with
  `onFocusLoss(fn)` — the window's `blur` or the tab hidden (`visibilitychange`).
- Classic (non-module) scripts — `ui/shell/*.js`, the image lab, SDF Walkers' HUD, the sculpture exam — cannot import
  the helper; they listen to `pointerup` and `pointercancel` themselves.
- **With the pointer locked, browsers sometimes report one false move of hundreds of pixels** (mostly Chrome and Edge on
  Windows): the view jumps by tens of degrees. A plain limit (250 px) let most of them through. First-person looking goes
  through `js/core/mouse-look.js`: `grabPointer(el)` asks for raw movement (`unadjustedMovement`, with a fallback),
  `samples(e)` gives every coalesced sample and `jumpFilter().real(dx, dy, ms)` drops a sample that stands out from the last ones.
- `tools/quality.mjs` flags a module that starts a gesture (`pointerdown` with `pointermove` or capture) without
  `onGestureEnd` or `pointercancel` (rule `input/gesture-cancel`).

## Tooling: syntax checks of ES modules

- **`node --check file.js` lets a module with a syntax error pass** (Node 22 reads a `.js` file without
  `"type": "module"` as a classic script and the check is not a full module parse). Check modules through stdin:
  `node --input-type=module --check < file.js` — as `check.yml` does and `tools/quality.mjs` (rule `js/syntax`).

## Instancing scene models (2026-12)

- **An instanced prefab's objects share one geometry and its materials** (`instanced: true`, `js/engine/instancing.js`).
  Never change a shared geometry or material in place — every copy changes with it. Clone first and put the clone on
  the mesh (DeformKit's `embed`, the furnace glow and the `materials` field already do): a mesh whose geometry or
  material is no longer the shared one is drawn on its own, and joins the instances again when it gets them back.
- **The object's own meshes stay in the scene, hidden** (`visible = false`): raycasting, bounds (`Box3.setFromObject`)
  and behaviours work as before. Do not show them yourself — the instancing decides each frame. A part that the model
  hides by itself (visible `false` when built) is left alone.
- The instance matrix is the hidden mesh's world matrix, taken each frame before rendering (after behaviours and LOD).
  The instanced meshes live outside the objects' root, so editor picking hits the objects, not the instances.
- A prefab that caches its model must not dispose of the shared geometry when one object goes (`dispose: null`).

## Freeing GPU memory (2026-12, quality mode `leak`)

- `geometry.dispose()` does not free an **InstancedMesh**'s instance matrices and colours — call `mesh.dispose()`
  (the shared `disposeObject` in `js/render/dispose.js` does). The same for a light's **shadow map**
  (`light.dispose()`) and a **skeleton's bone texture** (`skeleton.dispose()`).
- **Replacing a buffer attribute** (`geo.setAttribute('color', new …)`) keeps the old one's GPU buffer until the whole
  geometry is disposed — write into the existing attribute and set `needsUpdate` (CaveKit's repaint).
- A texture built for one model (lettering, a dial, a band table) is marked `texture.userData.owned = true`: the shared
  `disposeObject` then frees it even when it keeps the materials.
- **three.js (r186, still in r188), shadows:** the shadow pass's shared depth material takes every caster's `material.map` without
  changing its program, so its `map` uniform can still hold a texture that was just disposed; the next caster without
  a map uploads it once more — a GPU texture nobody frees. Textures of parts that go away with their shadow (a rebuilt
  building) are freed with `disposeLate(...)` from `js/render/dispose.js`: now and once more two frames later.

## Tooling: Playwright from Node (2026-12)

- **A function given as a string is not called by `page.evaluate` in Node** (the Python API detects one; Node evaluates
  the string as an expression). The headless tools pass `(${fn})(${JSON.stringify(arg)})` as an expression — it goes
  through the browser protocol, so the labs' strict CSP does not block it; `waitForFunction` with a string polls inside
  the page instead. Wait for conditions from Node (`hold()` in `tools/shared/headless.mjs`).
- **A button in a collapsed window or another panel tab is not "visible"**: `locator.click()` waits until its timeout.
  Click through the DOM (`element.click()`) when the test is about what the button does.
- **`assert.equal` from `node:assert/strict` uses `Object.is`**: `-0` is not `0` there (Python's `==` says it is).
- On a software GPU an action can wait for a busy frame: give clicks a long timeout (`page.setDefaultTimeout`), not
  only navigation.
