// Wersje GameLaboratory — jedno miejsce (CLAUDE.md, „Wersjonowanie”): wersja programu (strona startowa, wspólne
// warstwy, narzędzia wspólne) i osobna wersja każdego laboratorium. Zmiany: CHANGELOG.md w katalogu głównym.
// x.y.z — y: nowa funkcja, z: poprawka, x: duży zwrot. Klasyczny skrypt (strony ze skryptami klasycznymi
// i z modułami, także pod CSP 'self'); wypełnia każdy znacznik data-lab-version="labs/….html" (i "app").
(function () {
  "use strict";
  const V = {
  app: "0.143.3",
  labs: {
    "labs/vehicles-space.html": "1.11.6",
    "labs/bodies.html": "1.5.8",
    "labs/systems.html": "1.5.9",
    "labs/scale.html": "1.1.13",
    "labs/surface.html": "1.4.8",
    "labs/buildings.html": "1.5.2",
    "labs/vehicles-land.html": "1.25.8",
    "labs/sound.html": "1.4.4",
    "labs/sound-effects.html": "1.3.6",
    "labs/sound-speech.html": "1.0.5",
    "labs/creator.html": "1.5.5",
    "labs/life.html": "1.6.2",
    "labs/human.html": "1.4.2",
    "labs/structures.html": "1.7.6",
    "labs/city.html": "1.3.16",
    "labs/streets.html": "1.0.8",
    "labs/mechanics.html": "1.3.7",
    "labs/water.html": "1.5.7",
    "labs/land.html": "1.10.7",
    "labs/plants.html": "1.8.8",
    "labs/rocks.html": "1.1.9",
    "labs/look.html": "1.8.8",
    "labs/pixel.html": "1.2.6",
    "labs/art.html": "1.3.9",
    "labs/gameui.html": "1.9.2",
    "labs/trees.html": "1.1.6",
    "labs/items.html": "1.2.10",
    "labs/materials.html": "1.2.5",
    "labs/interiors.html": "0.1.3",
    "labs/chemistry.html": "0.4.7",
    "labs/building-materials.html": "0.3.5",
    "labs/blocks.html": "1.2.8",
    "labs/effects.html": "1.4.9",
    "labs/effects-land.html": "1.0.12",
    "labs/zombies.html": "1.2.6",
    "tools/doctor.html": "1.14.5",
    "labs/transform.html": "1.3.7",
    "tools/kitcheck.html": "1.0.11",
    "labs/filters.html": "0.6.8",
    "editor/index.html": "0.67.2",
    "play.html": "0.1.0",
    "editor/index.html?doctor": "0.33.1",
    "labs/vehicles-water.html": "1.6.10",
    "labs/morgue.html": "1.1.4",
    "labs/walkers.html": "0.23.12",
    "labs/lang.html": "0.24.5",
    "labs/img.html": "0.29.4",
    "labs/caves.html": "1.3.7",
    "labs/gear.html": "1.2.5",
  },
  };
  window.GameLabVersions = V;
  function fill() {
    document.querySelectorAll("[data-lab-version]").forEach((e) => {
      const k = e.dataset.labVersion, v = k === "app" ? V.app : V.labs[k];
      if (v) e.textContent = "v" + v;
    });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", fill); else fill();
})();
