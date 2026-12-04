# Graphics Options Lab — the options a game gives its players

`labs/graphics.html` (`js/labs/graphics/graphics.js`), catalog `js/core/graphics-options.js` (owner, 2026-12-04: every
game made with the engine has full optimisation options, as in Space, only the ones that make sense). Settings of the
lab are kept in the browser (`gameLab.graphics.v1`, its own player settings `gameLab.graphics.settings.v1` — the lab does
not change the settings of the games; measured costs `gameLab.graphics.costs.v1`).

## What it shows

- **A live game scene**: a ready scene of the scene editor (bar: harbour, Warsaw with the tornado, engine, workshop,
  tiled room, junkyard…) played by the engine (`js/engine/game.js`) — the same world, camera pipeline, shadows and
  automatic resolution as in a game. Drag to orbit, wheel to zoom.
- **Options** (left): every option of the catalog by group — resolution and frame rate, shadows and light, detail and
  distance, image — with the presets AUTO · MIN · NORMAL · MAX on top (the current one and AUTO's tier shown). An option
  greyed out makes no sense in this scene (space, sea, sun shadows). The tick before an option: the game shows it to
  its players.
- **Cost and the set** (right): **Measure** draws frames one after another, each finished by reading one pixel (the
  graphics card must finish), so the time is the work of the card and the processor, not the screen's 60 fps; first
  with the current settings, then each option moved to its other end (cheap ↔ dear: a switch off / on, a slider min /
  max, a choice the MIN / MAX preset's value), then the three presets. **+ ms** — what the dearer end costs over the
  cheaper one. Options that need a reload or rebuild (textures, effects density) and the ones with no cost (target
  frame rate, limiter, highest resolution) are not measured. On software rendering (no graphics card) the numbers are
  noisy — measure on the computer the game is for.
- **Set for a game**: the ticked options saved under a name as the asset **graphics** (`{ options, costs }`); in the
  game UI `"graphics": { "standard": true, "asset": "name" }` shows exactly that set; `"standard"` alone — every option
  that fits the scene; the JSON for the definition is shown and can be copied.
- **Performance** (right, standard window): frames, frame time, triangles, draw calls.

## API (console)

`GraphicsApi.options()` (ids that fit the scene), `get()`, `set({ id: value })` (unknown ids listed), `preset('auto' |
'min' | 'normal' | 'max')`, `measure()` → `{ base, items, presets, gpu }`, `save(name, ids?)`, `saved()`,
`scene(id)`, `defaults()`. The whole catalog for AI: `{ "cmd": "graphicsOptions" }` in the scene editor's API.
