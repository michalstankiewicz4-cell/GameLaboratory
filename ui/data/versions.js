// Wersje GameLaboratory — jedno miejsce (CLAUDE.md, „Wersjonowanie”): wersja programu (strona startowa, wspólne
// warstwy, narzędzia wspólne) i osobna wersja każdego laboratorium. Zmiany: CHANGELOG.md w katalogu głównym.
// x.y.z — y: nowa funkcja, z: poprawka, x: duży zwrot. Klasyczny skrypt (strony ze skryptami klasycznymi
// i z modułami, także pod CSP 'self'); wypełnia każdy znacznik data-lab-version="labs/….html" (i "app").
(function () {
  "use strict";
  const V = {
  app: "0.197.3",
  labs: {
    "labs/vehicles-space.html": "1.11.9",
    "labs/bodies.html": "1.5.11",
    "labs/systems.html": "1.5.12",
    "labs/scale.html": "1.1.14",
    "labs/surface.html": "1.4.10",
    "labs/buildings.html": "1.5.4",
    "labs/vehicles-land.html": "1.29.3",
    "labs/sound.html": "1.4.6",
    "labs/sound-effects.html": "1.4.0",
    "labs/sound-speech.html": "1.1.1",
    "labs/creator.html": "1.5.6",
    "labs/life.html": "1.6.3",
    "labs/human.html": "1.4.3",
    "labs/skin.html": "0.1.2",
    "wiki/index.html": "0.1.2",
    "blog/index.html": "0.4.11",
    "labs/structures.html": "1.8.4",
    "labs/city.html": "1.5.0",
    "labs/streets.html": "1.0.12",
    "labs/mechanics.html": "1.5.4",
    "labs/watchmaker.html": "0.2.0",
    "labs/water.html": "1.5.10",
    "labs/land.html": "1.13.3",
    "labs/plants.html": "1.12.6",
    "labs/rocks.html": "1.4.0",
    "labs/minerals.html": "0.1.2",
    "labs/biology.html": "0.13.5",
    "labs/genetics.html": "0.2.4",
    "labs/look.html": "1.8.15",
    "labs/pixel.html": "1.2.9",
    "labs/art.html": "1.3.13",
    "labs/gameui.html": "1.11.0",
    "labs/graphics.html": "1.0.4",
    "labs/trees.html": "1.1.10",
    "labs/items.html": "1.2.18",
    "labs/materials.html": "1.4.0",
    "labs/interiors.html": "0.3.2",
    "labs/atoms.html": "0.2.2",
    "labs/chemistry.html": "0.5.3",
    "labs/chem-play.html": "0.11.1",
    "labs/chem-models.html": "0.4.3",
    "labs/building-materials.html": "0.3.13",
    "labs/blocks.html": "1.2.13",
    "labs/effects.html": "1.4.14",
    "labs/effects-land.html": "1.0.18",
    "labs/zombies.html": "1.2.7",
    "labs/film-camera.html": "0.5.1",
    "labs/film-studio.html": "0.6.1",
    "tools/player.html": "0.3.1",
    "tools/doctor.html": "1.20.0",
    "labs/transform.html": "1.4.1",
    "tools/kitcheck.html": "1.0.13",
    "tools/graphics-options.html": "1.0.3",
    "labs/filters.html": "0.6.12",
    "editor/index.html": "0.87.0",
    "play.html": "0.5.3",
    "editor/index.html?doctor": "0.33.2",
    "labs/vehicles-water.html": "1.6.14",
    "labs/morgue.html": "1.1.5",
    "labs/walkers.html": "0.23.13",
    "labs/lang.html": "0.24.7",
    "labs/img.html": "0.29.7",
    "labs/caves.html": "1.3.10",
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
