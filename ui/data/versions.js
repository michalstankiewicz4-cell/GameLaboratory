// Wersje GameLaboratory — jedno miejsce (CLAUDE.md, „Wersjonowanie”): wersja programu (strona startowa, wspólne
// warstwy, narzędzia wspólne) i osobna wersja każdego laboratorium. Zmiany: CHANGELOG.md w katalogu głównym.
// x.y.z — y: nowa funkcja, z: poprawka, x: duży zwrot. Klasyczny skrypt (strony ze skryptami klasycznymi
// i z modułami, także pod CSP 'self'); wypełnia każdy znacznik data-lab-version="labs/….html" (i "app").
(function () {
  "use strict";
  const V = {
  app: "0.209.0",
  labs: {
    "labs/vehicles-space.html": "1.11.9",
    "labs/bodies.html": "1.5.11",
    "labs/systems.html": "1.5.12",
    "labs/scale.html": "1.1.15",
    "labs/surface.html": "1.4.10",
    "labs/buildings.html": "1.5.5",
    "labs/vehicles-land.html": "1.29.6",
    "labs/sound.html": "1.4.7",
    "labs/sound-effects.html": "1.5.2",
    "labs/sound-speech.html": "1.1.5",
    "labs/creator.html": "1.7.0",
    "labs/life.html": "1.6.3",
    "labs/human.html": "1.5.0",
    "labs/skin.html": "0.1.3",
    "wiki/index.html": "0.1.2",
    "blog/index.html": "0.4.11",
    "labs/structures.html": "1.8.8",
    "labs/city.html": "1.5.3",
    "labs/streets.html": "1.0.15",
    "labs/mechanics.html": "1.6.5",
    "labs/watchmaker.html": "0.2.1",
    "labs/water.html": "1.5.11",
    "labs/land.html": "1.13.5",
    "labs/plants.html": "1.12.9",
    "labs/rocks.html": "1.4.0",
    "labs/minerals.html": "0.1.4",
    "labs/biology.html": "0.13.10",
    "labs/genetics.html": "0.2.8",
    "labs/look.html": "1.8.17",
    "labs/pixel.html": "1.2.11",
    "labs/art.html": "1.3.16",
    "labs/gameui.html": "1.11.2",
    "labs/graphics.html": "1.0.8",
    "labs/trees.html": "1.1.12",
    "labs/items.html": "1.2.21",
    "labs/materials.html": "1.5.2",
    "labs/interiors.html": "0.7.1",
    "labs/atoms.html": "0.2.4",
    "labs/chemistry.html": "0.5.8",
    "labs/chem-play.html": "0.11.5",
    "labs/chem-models.html": "0.4.4",
    "labs/building-materials.html": "0.3.15",
    "labs/blocks.html": "1.2.15",
    "labs/effects.html": "1.4.16",
    "labs/effects-land.html": "1.0.18",
    "labs/zombies.html": "1.2.9",
    "labs/film-camera.html": "0.6.4",
    "labs/film-studio.html": "0.8.3",
    "tools/player.html": "0.5.2",
    "tools/doctor.html": "1.23.0",
    "labs/transform.html": "1.4.1",
    "tools/kitcheck.html": "1.0.13",
    "tools/graphics-options.html": "1.0.3",
    "labs/filters.html": "0.6.14",
    "editor/index.html": "0.89.9",
    "play.html": "0.5.4",
    "editor/index.html?doctor": "0.33.3",
    "labs/vehicles-water.html": "1.6.18",
    "labs/morgue.html": "1.1.5",
    "labs/walkers.html": "0.23.14",
    "labs/lang.html": "0.24.10",
    "labs/img.html": "0.29.9",
    "labs/caves.html": "1.3.11",
    "labs/gear.html": "1.2.7",
    "labs/birds.html": "0.1.0",
    "labs/rodents.html": "0.1.0",
    "labs/reptiles.html": "0.1.0",
    "labs/frogs.html": "0.1.0",
    "labs/animal-genetics.html": "0.1.0",
    "labs/oak.html": "0.1.0",
    "labs/oak-beauty.html": "0.1.0",
    "labs/city-pigeon.html": "0.1.0",
    "labs/pigeon-beauty.html": "0.1.0",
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
