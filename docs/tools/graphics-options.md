# Graphics options table — `tools/graphics-options.html`

The catalog of the engine's graphics options for games (`js/core/graphics-options.js`) as one table: every option with
its values, default, the MIN / NORMAL / MAX presets' values, the cost on the graphics card (none · low · medium · high),
when it makes sense (only with space, sea or sun shadows), whether AUTO changes it while playing, and the cost measured
in the [graphics options lab](../labs/graphics.md) on this computer (pick the scene it was measured on).

- Tick what the game's scenes have (space, sea or water, sun shadows): options that make no sense are greyed out.
- Tick the options the game shows its players; **All that fit** — every option that fits (the JSON is then simply
  `"graphics": "standard"`), **None** — start from nothing.
- **Copy JSON** — the line for the game UI definition (`screens.graphics`); **Save the set** — the asset **graphics**
  (`{ options, costs }`) used with `"graphics": { "standard": true, "asset": "name" }`.

Kept in the browser: `gameLab.graphicsTool.v1`. For AI the same catalog: `{ "cmd": "graphicsOptions" }`.
