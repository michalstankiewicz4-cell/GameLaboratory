# GameLaboratory

An engine for AI in the browser: laboratories where AI builds, shapes and tests 3D models, worlds and games.
JavaScript and Three.js, no build step, no server.

**[Open GameLaboratory](https://michalstankiewicz4-cell.github.io/GameLaboratory/)** ·
[Scene editor](https://michalstankiewicz4-cell.github.io/GameLaboratory/editor/index.html) ·
[Wiki](https://michalstankiewicz4-cell.github.io/GameLaboratory/wiki/index.html) ·
[Blog](https://michalstankiewicz4-cell.github.io/GameLaboratory/blog/index.html) ·
[Po polsku](#po-polsku)

[![GameLaboratory start screen](assets/og-image.jpg)](https://michalstankiewicz4-cell.github.io/GameLaboratory/)

## What is inside

- **Laboratories** (`labs/`): over 70 pages, each for one thing — a model, an environment, a sound, the game UI. You change it live, save it under
  a name and use it in a scene. Vehicles, space, water and land, geology, machines, life, materials, effects, sound, film and more.
- **Scene editor** (`editor/`): puts models, environments, behaviors and rules together. **▶ Play** runs the scene as a game. Twelve ready scenes
  to start from.
- **Engine** (`js/`): physics of three environments (vacuum, water, land), weather, sound, game UI, saves. A game can use it without the editor.
- **API for AI**: the editor and most laboratories take commands, so an AI can build and check its work by itself.
- **Model doctor** (`tools/doctor.html`): finds holes, flickering faces, loose parts and other faults in models.
- **Showcases** (`pokazy/`, `kraina-wulkanu/`): separate projects with their own look, opened in a new window.

The interface is in English and Polish.

## Run it locally

The pages are ES modules, so they need a local server; a file opened straight from the disk will not work.

```
git clone https://github.com/michalstankiewicz4-cell/GameLaboratory.git
cd GameLaboratory
python3 -m http.server 8000
```

Then open `http://localhost:8000/`. Any other static file server is fine too.

## Documentation

Most of the documentation is in Polish.

| For | Read |
|---|---|
| An AI that uses the engine | [docs/guides/ai.md](docs/guides/ai.md) |
| Using the laboratories | [docs/guides/using-the-labs.md](docs/guides/using-the-labs.md) |
| A game built on the engine | [docs/guides/engine-api.md](docs/guides/engine-api.md) |
| How the engine is built | [docs/guides/engine-architecture.md](docs/guides/engine-architecture.md) |
| Everything else | [docs/README.md](docs/README.md) |
| Working on this repository | [CLAUDE.md](CLAUDE.md), [AI_COLLABORATION.md](AI_COLLABORATION.md) |
| Changes and plans | [CHANGELOG.md](CHANGELOG.md), [TODO.md](TODO.md) |

Check your changes with `node tools/quality.mjs --changed` (needs Node.js and Playwright) or, without a browser, `node tools/quality.mjs --static`.

## Licence

MIT, © 2026 Michał Stankiewicz. Third-party parts keep their own licences; all of them are in [LICENSE](LICENSE).

---

## Po polsku

Silnik dla AI w przeglądarce: laboratoria, w których AI buduje, kształtuje i sprawdza modele 3D, światy i gry. JavaScript i Three.js, bez budowania
i bez serwera.

**[Otwórz GameLaboratory](https://michalstankiewicz4-cell.github.io/GameLaboratory/)**

- **Laboratoria** (`labs/`): ponad 70 stron, każda do jednej rzeczy — modelu, środowiska, dźwięku, UI gry. Zmieniasz na żywo, zapisujesz pod nazwą
  i używasz w scenie. Pojazdy, kosmos, woda i ląd, geologia, maszyny, życie, materiały, efekty, dźwięk, film i inne.
- **Edytor sceny** (`editor/`): składa modele, środowiska, zachowania i reguły. **▶ Graj** uruchamia scenę jako grę. Na początek jest dwanaście
  gotowych scen.
- **Silnik** (`js/`): fizyka trzech środowisk (próżnia, woda, ląd), pogoda, dźwięk, UI gry, zapis stanu. Gra może go używać bez edytora.
- **API dla AI**: edytor i większość laboratoriów przyjmują polecenia, więc AI może samo budować i sprawdzać swoją pracę.
- **Doktor modeli** (`tools/doctor.html`): znajduje dziury, migotanie ścian, wiszące części i inne błędy modeli.
- **Pokazy** (`pokazy/`, `kraina-wulkanu/`): osobne projekty z własnym wyglądem, w nowym oknie.

Interfejs jest po angielsku i po polsku. Uruchomienie na własnym komputerze: trzy polecenia wyżej, potem `http://localhost:8000/`.

Dokumentacja: [mapa](docs/README.md), [przewodnik dla AI](docs/guides/ai.md), [API silnika](docs/guides/engine-api.md),
[zmiany](CHANGELOG.md), [plany](TODO.md).

Licencja: MIT, © 2026 Michał Stankiewicz. Cudze części mają swoje licencje, wszystkie w pliku [LICENSE](LICENSE).
