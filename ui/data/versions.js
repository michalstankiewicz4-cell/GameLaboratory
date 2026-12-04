// Wersje GameLaboratory — jedno miejsce (CLAUDE.md, „Wersjonowanie”): wersja programu (strona startowa, wspólne
// warstwy, narzędzia wspólne) i osobna wersja każdego laboratorium. Zmiany: CHANGELOG.md w katalogu głównym.
// x.y.z — y: nowa funkcja, z: poprawka, x: duży zwrot. Klasyczny skrypt (strony ze skryptami klasycznymi
// i z modułami, także pod CSP 'self'); wypełnia każdy znacznik data-lab-version="labs/….html" (i "app").
(function () {
  "use strict";
  const V = {
  app: "0.157.0",
  labs: {
    "labs/vehicles-space.html": "1.11.8",
    "labs/bodies.html": "1.5.9",
    "labs/systems.html": "1.5.10",
    "labs/scale.html": "1.1.14",
    "labs/surface.html": "1.4.9",
    "labs/buildings.html": "1.5.3",
    "labs/vehicles-land.html": "1.25.10",
    "labs/sound.html": "1.4.5",
    "labs/sound-effects.html": "1.3.7",
    "labs/sound-speech.html": "1.0.6",
    "labs/creator.html": "1.5.6",
    "labs/life.html": "1.6.3",
    "labs/human.html": "1.4.3",
    "labs/structures.html": "1.7.7",
    "labs/city.html": "1.3.18",
    "labs/streets.html": "1.0.10",
    "labs/mechanics.html": "1.3.9",
    "labs/water.html": "1.5.9",
    "labs/land.html": "1.13.1",
    "labs/plants.html": "1.12.1",
    "labs/rocks.html": "1.3.1",
    "labs/look.html": "1.8.10",
    "labs/pixel.html": "1.2.7",
    "labs/art.html": "1.3.10",
    "labs/gameui.html": "1.10.1",
    "labs/graphics.html": "1.0.1",
    "labs/trees.html": "1.1.7",
    "labs/items.html": "1.2.12",
    "labs/materials.html": "1.2.7",
    "labs/interiors.html": "0.1.5",
    "labs/chemistry.html": "0.4.9",
    "labs/building-materials.html": "0.3.7",
    "labs/blocks.html": "1.2.10",
    "labs/effects.html": "1.4.11",
    "labs/effects-land.html": "1.0.14",
    "labs/zombies.html": "1.2.7",
    "tools/doctor.html": "1.14.6",
    "labs/transform.html": "1.3.8",
    "tools/kitcheck.html": "1.0.12",
    "tools/graphics-options.html": "1.0.1",
    "labs/filters.html": "0.6.10",
    "editor/index.html": "0.73.0",
    "play.html": "0.3.0",
    "editor/index.html?doctor": "0.33.1",
    "labs/vehicles-water.html": "1.6.12",
    "labs/morgue.html": "1.1.5",
    "labs/walkers.html": "0.23.13",
    "labs/lang.html": "0.24.6",
    "labs/img.html": "0.29.5",
    "labs/caves.html": "1.3.8",
    "labs/gear.html": "1.2.6",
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
