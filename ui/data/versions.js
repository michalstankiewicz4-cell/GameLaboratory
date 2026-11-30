// Wersje GameLaboratory — jedno miejsce (CLAUDE.md, „Wersjonowanie”): wersja programu (strona startowa, wspólne
// warstwy, narzędzia wspólne) i osobna wersja każdego laboratorium. Zmiany: CHANGELOG.md w katalogu głównym.
// x.y.z — y: nowa funkcja, z: poprawka, x: duży zwrot. Klasyczny skrypt (strony ze skryptami klasycznymi
// i z modułami, także pod CSP 'self'); wypełnia każdy znacznik data-lab-version="labs/….html" (i "app").
(function () {
  "use strict";
  const V = {
  app: "0.132.0",
  labs: {
    "labs/vehicles-space.html": "1.11.3",
    "labs/bodies.html": "1.5.5",
    "labs/systems.html": "1.5.4",
    "labs/scale.html": "1.1.11",
    "labs/surface.html": "1.4.3",
    "labs/buildings.html": "1.4.3",
    "labs/vehicles-land.html": "1.25.3",
    "labs/sound.html": "1.4.2",
    "labs/sound-effects.html": "1.3.2",
    "labs/sound-speech.html": "1.0.3",
    "labs/creator.html": "1.4.3",
    "labs/life.html": "1.5.5",
    "labs/human.html": "1.3.5",
    "labs/structures.html": "1.7.1",
    "labs/city.html": "1.3.10",
    "labs/streets.html": "1.0.4",
    "labs/mechanics.html": "1.3.0",
    "labs/water.html": "1.5.3",
    "labs/land.html": "1.10.3",
    "labs/plants.html": "1.8.3",
    "labs/rocks.html": "1.1.4",
    "labs/look.html": "1.8.4",
    "labs/pixel.html": "1.2.2",
    "labs/art.html": "1.3.3",
    "labs/gameui.html": "1.7.5",
    "labs/trees.html": "1.1.2",
    "labs/items.html": "1.2.5",
    "labs/materials.html": "1.2.1",
    "labs/interiors.html": "0.1.0",
    "labs/chemistry.html": "0.4.1",
    "labs/building-materials.html": "0.3.0",
    "labs/blocks.html": "1.2.2",
    "labs/effects.html": "1.4.4",
    "labs/effects-land.html": "1.0.7",
    "labs/zombies.html": "1.2.3",
    "tools/doctor.html": "1.14.2",
    "labs/transform.html": "1.3.3",
    "tools/kitcheck.html": "1.0.9",
    "labs/filters.html": "0.6.3",
    "editor/index.html": "0.62.0",
    "play.html": "0.1.0",
    "editor/index.html?doctor": "0.33.1",
    "labs/vehicles-water.html": "1.6.5",
    "labs/morgue.html": "1.1.3",
    "labs/walkers.html": "0.23.10",
    "labs/lang.html": "0.24.3",
    "labs/img.html": "0.29.3",
    "labs/caves.html": "1.3.2",
    "labs/gear.html": "1.2.2",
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
