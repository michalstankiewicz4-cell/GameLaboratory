// Kity ze Space w scenie (ShipKit — statki, dron, stacja; MarineKit — roboty morskie; BodyKit — niebo; SystemKit — gotowe tła) ładowane
// dopiero wtedy, gdy scena ich potrzebuje (powierzchnia „kosmos” albo model z rodziny space). Kity są modułami ES:
// same importują THREE (js/core/three-global.js — z pomocnikami LIGHT_SCALE i srgbColor) i kity, których potrzebują;
// tu — tylko pliki wejściowe (statki, części ludzi i stworów, rodzaje ciał), w kolejności laboratoriów.
const SHIP_FILES = ['codewing', 'scribe', 'swarmer', 'haven'];
let loading = null;

export const spaceReady = () => !!(window.ShipKit && window.MarineKit && window.VehicleKit && window.BodyKit && window.SystemKit && window.BodyKit.GAME_KINDS && window.BodyKit.GAME_KINDS.sky);

export function loadSpace() {
  if (!loading) loading = (async () => {
    await import('../core/three-global.js');
    await import('../models/ships-space/shipkit.js');
    for (const f of SHIP_FILES) await import(`../models/ships-space/ships/${f}.js`);
    await import('../models/marine/marinekit.js');   // roboty morskie (ślizgacz, barka, nurek, amfibia) — też globalne THREE
    await import('../models/vehicles/vehiclekit.js'); // łaziki (zwiadowca, transporter, gąsienicowy, budowniczy)
    await import('../models/base/basekit.js');        // moduły bazy planetarnej (lądowisko, habitat, panele, kopalnia…)
    // ludzie i stwory (LifeKit): kolejność jak w laboratoriach ludzi i życia
    for (const f of ['life/lifekit', 'human/walk', 'human/face', 'human/data/bust-head', 'human/data/human-head', 'human/human', 'life/move/quad', 'life/creatures/strider']) await import(`../models/${f}.js`);
    await import('../models/bodies/bodykit.js');
    for (const k of ['planets', 'giants', 'pulsars', 'suns', 'rocks', 'holes', 'sky']) await import(`../models/bodies/kinds/${k}.js`);   // kolejność jak w laboratorium ciał niebieskich
    await import('../envs/space/systemkit/systemkit.js');
    if (window.LabLog) window.LabLog.add('info', 'Space kits loaded (ShipKit, MarineKit, VehicleKit, BodyKit sky, SystemKit)');
  })().catch((e) => { loading = null; throw e; });   // nieudane — następne wywołanie próbuje od nowa (moduły już wczytane przeglądarka ma w pamięci)
  return loading;
}

// tła: gotowe z SystemKit (id, np. "crimson") i niebo zapisane w laboratorium ciał niebieskich (zasób „sky”)
// env.sky (dla każdej powierzchni): '' — domyślne dla powierzchni (morze, ląd — dzienne; kosmos — „Deep field”),
// 'day' — niebo dzienne (pora dnia i pogoda), 'preset:<id>' — gotowe tło kosmosu, '<nazwa>' — zasób „sky”
export const SKY_PRESET = 'preset:', SKY_DAY = 'day';
export function skyPresets() { return spaceReady() ? window.SystemKit.SKIES.map((s) => ({ id: s.id, name: s.name, none: !!s.none, values: s.values })) : []; }
