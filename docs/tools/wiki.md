# Wiki GameLaboratory

`wiki/index.html` (`wiki/wiki.js`, styl `ui/pages/wiki.css`) — link w menu Pomoc (bez kafelka
na stronie startowej i bez pozycji w menu Narzędzia — właściciel, 2026-12-14). Wszystko, z czego zbudowany jest silnik: modele, materiały, powierzchnie ciała, filtry kamery, pogoda
i pory dnia, wygląd wody, biomy, efekty, zachowania, dźwięki, kity, laboratoria, narzędzia, sceny i technologie —
każdy wpis z miniaturą (zrzut z silnika), opisem po angielsku i po polsku, danymi, laboratorium, w którym go
znajdziesz (przycisk „Otwórz w laboratorium”), i powiązaniami w obie strony (Powiązane, Odnośniki tutaj; laboratorium
pokazuje „W tym laboratorium”). Wyszukiwanie po nazwach i opisach EN/PL; adresy: `#/`, `#/cat/<kategoria>`,
`#/e/<id>` (np. `#/e/model/sea/orzel`), `#/search/<tekst>`.

Język tekstów (właściciel, 2026-11-27): proste zwroty z porównaniami i przykładami, a obok nazwy fachowe — żeby
zrozumiał każdy, a profesjonalista też się odnalazł.

## Skąd dane

Wiki buduje się z silnika — nowy model, materiał czy biom trafia do wiki przy następnej budowie bez pisania czegokolwiek.

| Plik | Co |
|---|---|
| `tools/wiki/collect.js` | zbieranie w przeglądarce: katalog (laboratoria, narzędzia, sceny), prefabrykaty sceny (modele z rodziną, środowiskiem i laboratorium; dane gatunków roślin i rodzajów skał), MatKit, SkinKit, filtry LookPipeline, pogoda SkyKit, pory dnia sceny bazowej, wygląd wody WaterKit, biomy RegionKit, efekty EffectKit i ogień FireKit, zachowania, dźwięki SfxKit, kity z katalogu; nazwy polskie z pól `*Pl` albo ze słowników stron (`ui/i18n/pl/`) |
| `tools/wiki/articles.js` | teksty pisane ręcznie: opisy kategorii, filtrów kamery i gotowych wyglądów, kitów, artykuły o technologiach (PBR, tekstury z kodu, relief, sierść, niebo, fale, cienie, post-processing, LOD, instancing, ląd, cząstki, SDF, bryły sztywne, zniszczenie, okręty, koło na szynie, reakcje jądrowe, dźwięk, scena jako dane, doktor, kontrola jakości, przeświecanie, przeglądarka) |
| `tools/wiki/thumbs.js` | miniatury z silnika na scenie bazowej w potoku kamery gry: model na swojej powierzchni (kamera po stronie słońca, dobrana do bryły), kula z materiałem lub powierzchnią ciała, ten sam widok przez filtr kamery, niebo w pogodzie i porze dnia, morze w wyglądzie, teren biomu z roślinnością |
| `tools/wiki/build.mjs` | budowa: własny serwer plików, Chromium (Playwright), zbieranie, łączenie z tekstami, powiązania (tylko istniejące, wstecz), miniatury, zapis `wiki/data/wiki.js` (generowany — nie edytować) |
| `tools/wiki/collect.html` | strona bez interfejsu, na której działa zbieranie i miniatury |

Miniatury: `assets/wiki/<id>.webp`, 320 × 200, WebP. Laboratoria i narzędzia — zrzut widoku strony; sceny — ich obraz
(`assets/scenes/`); efekty i ogień — zrzut laboratorium efektów po `EffectsApi.play` / `FireApi.light`; kity,
zachowania i technologie — miniatura wpisu, na który wskazują.

## Budowa

```
node tools/wiki/build.mjs                    # dane + brakujące miniatury
node tools/wiki/build.mjs --shots=none       # same dane (szybko, np. po zmianie tekstów)
node tools/wiki/build.mjs --shots=all        # wszystkie miniatury od nowa (ok. pół godziny bez karty graficznej)
node tools/wiki/build.mjs --only=models      # tylko kategoria
node tools/wiki/build.mjs --ids=model/sea/orzel,material/rusty   # tylko te wpisy
```
