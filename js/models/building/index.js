// BuildKit — materiały budowlane: cegły (pełna, dziurawka, kratówka, klinkier, silikatowa, rozbiórkowa), zaprawa w spoinach,
// deski (sosna, świerk, modrzew, dąb), posadzki (gres, terakota, deski podłogowe, panele, klepka) i warstwy wykończenia ściany
// (tynk gipsowy, farba). Pliki: materials.js (dane i wygląd z MatKit), elements.js (bryły), finish.js (tynk i farba na licu), builder.js (układanie z przyciąganiem, mur z listy elementów).
// Laboratorium: labs/building-materials.html (docs/labs/building-materials.md).
export * from './materials.js';
export * from './elements.js';
export { createFinish } from './finish.js';
export { createBuilder, encodeElements, placeElements, elementOk, exampleWall, buildMasonry } from './builder.js';
