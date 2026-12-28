// Wersje GameLaboratory — jedno miejsce (CLAUDE.md, „Wersjonowanie”): wersja programu (strona startowa, wspólne
// warstwy, narzędzia wspólne) i osobna wersja każdego laboratorium. Zmiany: CHANGELOG.md w katalogu głównym.
// x.y.z — y: nowa funkcja, z: poprawka, x: duży zwrot. Klasyczny skrypt (strony ze skryptami klasycznymi
// i z modułami, także pod CSP 'self'); wypełnia każdy znacznik data-lab-version="labs/….html" (i "app").
(function () {
  "use strict";
  const V = {
  app: "0.204.11",
  labs: {
    "labs/vehicles-space.html": "1.11.9",
    "labs/bodies.html": "1.5.11",
    "labs/systems.html": "1.5.12",
    "labs/scale.html": "1.1.15",
    "labs/surface.html": "1.4.10",
    "labs/buildings.html": "1.5.5",
    "labs/vehicles-land.html": "1.29.4",
    "labs/sound.html": "1.4.7",
    "labs/sound-effects.html": "1.5.1",
    "labs/sound-speech.html": "1.1.4",
    "labs/creator.html": "1.7.0",
    "labs/life.html": "1.6.3",
    "labs/human.html": "1.5.0",
    "labs/skin.html": "0.1.2",
    "wiki/index.html": "0.1.2",
    "blog/index.html": "0.4.11",
    "labs/structures.html": "1.8.5",
    "labs/city.html": "1.5.1",
    "labs/streets.html": "1.0.13",
    "labs/mechanics.html": "1.6.1",
    "labs/watchmaker.html": "0.2.0",
    "labs/water.html": "1.5.10",
    "labs/land.html": "1.13.4",
    "labs/plants.html": "1.12.8",
    "labs/rocks.html": "1.4.0",
    "labs/minerals.html": "0.1.3",
    "labs/biology.html": "0.13.9",
    "labs/genetics.html": "0.2.8",
    "labs/look.html": "1.8.17",
    "labs/pixel.html": "1.2.10",
    "labs/art.html": "1.3.15",
    "labs/gameui.html": "1.11.0",
    "labs/graphics.html": "1.0.7",
    "labs/trees.html": "1.1.10",
    "labs/items.html": "1.2.19",
    "labs/materials.html": "1.5.1",
    "labs/interiors.html": "0.7.0",
    "labs/atoms.html": "0.2.3",
    "labs/chemistry.html": "0.5.5",
    "labs/chem-play.html": "0.11.1",
    "labs/chem-models.html": "0.4.3",
    "labs/building-materials.html": "0.3.13",
    "labs/blocks.html": "1.2.14",
    "labs/effects.html": "1.4.15",
    "labs/effects-land.html": "1.0.18",
    "labs/zombies.html": "1.2.8",
    "labs/film-camera.html": "0.6.4",
    "labs/film-studio.html": "0.8.3",
    "tools/player.html": "0.5.2",
    "tools/doctor.html": "1.22.0",
    "labs/transform.html": "1.4.1",
    "tools/kitcheck.html": "1.0.13",
    "tools/graphics-options.html": "1.0.3",
    "labs/filters.html": "0.6.13",
    "editor/index.html": "0.89.5",
    "play.html": "0.5.3",
    "editor/index.html?doctor": "0.33.2",
    "labs/vehicles-water.html": "1.6.16",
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
