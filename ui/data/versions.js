// Wersje GameLaboratory — jedno miejsce (CLAUDE.md, „Wersjonowanie”): wersja programu (strona startowa, wspólne
// warstwy, narzędzia wspólne) i osobna wersja każdego laboratorium. Zmiany: CHANGELOG.md w katalogu głównym.
// x.y.z — y: nowa funkcja, z: poprawka, x: duży zwrot. Klasyczny skrypt (strony ze skryptami klasycznymi
// i z modułami, także pod CSP 'self'); wypełnia każdy znacznik data-lab-version="labs/….html" (i "app").
(function () {
  "use strict";
  const V = {
  app: "0.165.1",
  labs: {
    "labs/vehicles-space.html": "1.11.8",
    "labs/bodies.html": "1.5.10",
    "labs/systems.html": "1.5.11",
    "labs/scale.html": "1.1.14",
    "labs/surface.html": "1.4.10",
    "labs/buildings.html": "1.5.4",
    "labs/vehicles-land.html": "1.25.10",
    "labs/sound.html": "1.4.6",
    "labs/sound-effects.html": "1.3.9",
    "labs/sound-speech.html": "1.0.7",
    "labs/creator.html": "1.5.6",
    "labs/life.html": "1.6.3",
    "labs/human.html": "1.4.3",
    "labs/skin.html": "0.1.0",
    "wiki/index.html": "0.1.1",
    "labs/structures.html": "1.7.8",
    "labs/city.html": "1.3.19",
    "labs/streets.html": "1.0.11",
    "labs/mechanics.html": "1.3.11",
    "labs/water.html": "1.5.10",
    "labs/land.html": "1.13.2",
    "labs/plants.html": "1.12.4",
    "labs/rocks.html": "1.3.2",
    "labs/look.html": "1.8.11",
    "labs/pixel.html": "1.2.8",
    "labs/art.html": "1.3.11",
    "labs/gameui.html": "1.10.2",
    "labs/graphics.html": "1.0.3",
    "labs/trees.html": "1.1.8",
    "labs/items.html": "1.2.13",
    "labs/materials.html": "1.2.10",
    "labs/interiors.html": "0.3.0",
    "labs/atoms.html": "0.2.0",
    "labs/chemistry.html": "0.4.10",
    "labs/building-materials.html": "0.3.9",
    "labs/blocks.html": "1.2.11",
    "labs/effects.html": "1.4.12",
    "labs/effects-land.html": "1.0.15",
    "labs/zombies.html": "1.2.7",
    "tools/doctor.html": "1.14.6",
    "labs/transform.html": "1.3.8",
    "tools/kitcheck.html": "1.0.12",
    "tools/graphics-options.html": "1.0.2",
    "labs/filters.html": "0.6.11",
    "editor/index.html": "0.76.0",
    "play.html": "0.5.1",
    "editor/index.html?doctor": "0.33.1",
    "labs/vehicles-water.html": "1.6.12",
    "labs/morgue.html": "1.1.5",
    "labs/walkers.html": "0.23.13",
    "labs/lang.html": "0.24.6",
    "labs/img.html": "0.29.6",
    "labs/caves.html": "1.3.9",
    "labs/gear.html": "1.2.7",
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
