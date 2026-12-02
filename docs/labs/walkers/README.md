> **W GameLaboratory** (przeniesione z repozytorium NeuroLabPA, z historią): SDF Walkers to `labs/walkers.html`
> (skrypty `js/labs/walkers/`, model — shadery, cechy, render — `js/models/human/zombie/walkers/`, dane `data/walkers/`),
> laboratorium języka to `labs/lang.html` (`js/labs/lang/`, teksty `data/lang/`, narzędzia `tools/lang/`), laboratorium obrazów
> to `labs/img.html` (`js/labs/img/`, rysunki `data/img/`, narzędzie `tools/img/`).
> Pierwotne SDF Morgue: `docs/labs/morgue/sdf-morgue-original.html`. Ścieżki niżej są obecne (po przeniesieniu).
> Grupa **postaci SDF i pixel art** z Kostnicą SDF i generatorem zombie: przełącznik Kostnica · Walkers · Generator na pasku (2026-11-28).

# SDF Walkers

*Repozytorium NeuroLabPA*

Generator pixel-artowych zombie do gier przeglądarkowych. Postać nie jest rysowana ani generowana przez model graficzny: powstaje z **funkcji odległości (SDF)** liczonych w shaderze WebGL2, a potem jest zamieniana na pixel art (paleta, kontur, dithering).

Strona robi trzy rzeczy:

1. **Generuje zombie**: losowo albo ręcznie w edytorze (22 cechy: płeć, wzrost, budowa, barki, włosy, ubranie, buty, kolory, uszkodzenia…).
2. **Renderuje sprite sheet**: 5 animacji (walk, idle, attack, hit, death) × 4 kierunki × 8 klatek, przezroczyste tło, plus plik JSON dla silnika gry.
3. **Uczy się gustu**: oceniasz zombie (Good / Bad + zła część ciała), a mała sieć neuronowa w przeglądarce uczy się, co Ci się podoba, i steruje losowaniem (Smart roll). Panel *Network view* pokazuje sieć na żywo.

## Uruchomienie

Projekt nie ma żadnego kroku budowania ani zależności. Wystarczy serwer plików statycznych:

```bash
# z katalogu projektu
python -m http.server 8000
# potem http://localhost:8000
```

W VS Code działa też rozszerzenie *Live Server*.

**Wersja online:** https://michalstankiewicz4-cell.github.io/NeuroLabPA/. Stronę publikuje workflow `.github/workflows/static.yml` przy każdym wypchnięciu do gałęzi `main`.

> Otwieranie `index.html` bezpośrednio z dysku (`file://`) też powinno działać, ale serwer jest pewniejszy.

## Gdzie zapisują się oceny

| Gdzie działa strona | Zapis ocen | Eksport plików |
|---|---|---|
| artefakt na claude.ai, oglądany przez właściciela | baza danych artefaktu (kolekcja `ratings`) | okno zapisu claude.ai |
| GitHub Pages / serwer lokalny | `localStorage` przeglądarki (`sdf-walkers-ratings-v2`) | zwykłe pobieranie pliku |

Sieć neuronowa nie jest nigdzie zapisywana: przy każdym otwarciu uczy się od nowa z ocen. Uczenie i walidacja krzyżowa (5 przebiegów) idą we własnym wątku (`train-worker.js`), więc strona odpowiada w trakcie; *Network view* odtwarza kolejne epoki, jak wcześniej. Strona otwarta z dysku (`file://`, bez wątków) uczy się sama, jak dawniej. Wytrenowany model można wyeksportować (**Export model**) i wczytać (**Import model**). Plik modelu zawiera listę wejść, więc model z innej wersji generatora zostanie odrzucony, a nie błędnie wczytany. Przed podmianą sieci import sprawdza też wersję formatu (1), warstwę ukrytą (1–64 neurony), wymiary każdej macierzy i to, czy wszystkie wagi są skończonymi liczbami — uszkodzony plik nic nie zmienia.

## Laboratorium języka

Osobna strona `labs/lang.html` (link w nagłówku SDF Walkers): sieć uczy się polskiego od zera, na Twoich plikach .txt, na własnym silniku napisanym w JS (bez bibliotek). Konstrukcje idą w kolejności historycznej, każda naprawia słabość poprzedniej: bigram → sieć z oknem i embeddingami → sieć rekurencyjna (zwykła RNN i GRU) → transformer. Transformer może liczyć na procesorze albo na karcie graficznej (WebGPU). Tekst może być dzielony na litery albo na tokeny BPE, a krok 5 dostraja wytrenowaną sieć do rozmowy i pozwala z nią porozmawiać. Wszystkie mierzone tą samą miarą (błąd na tekście sprawdzającym, bity na znak), więc różnice widać w tabeli porównania.

```
labs/lang.html              strona laboratorium
ui/pages/lang.css           układ (kolory i czcionki z ui/pages/walkers.css)
js/labs/lang/engine.js      silnik CPU: tensory, autograd, komórki RNN i GRU, klocki transformera, Adam z obcinaniem gradientu, PCA
js/labs/lang/wasm.js        mnożenie macierzy w WebAssembly SIMD (wygenerowane z tools/lang/matmul.wat)
js/labs/lang/gpu.js         silnik GPU (WebGPU, shadery WGSL) dla transformera: nagrany raz cały krok nauki
js/labs/lang/data.js        przykładowy tekst, słownik liter
js/labs/lang/bpe.js         tokenizer BPE: nauka sklejeń, kodowanie i dekodowanie
js/labs/lang/worker.js      trening w tle (Web Worker): bigram, sieć z oknem, RNN/GRU, najlepsza wersja, zapis/wczytanie modelu
js/labs/lang/lang.js        strona: dane, wykres, wizualizacje, porównanie
tools/lang/                 matmul.wat (źródło WASM) i build-wasm.js (kompilacja: npm install wabt@1.0.36, potem node tools/lang/build-wasm.js)
data/lang/                  zestawy przykładowe: grabinski/, wikipedia/, rozmowy/ (manifest.json, opis i licencje w README)
```

Wczytanie modelu z pliku sprawdza go przed dekodowaniem wag i budową sieci (`checkModelFile`, `worker.js`): znany rodzaj, słownik do 2048 tokenów (do 1024 sklejeń BPE), budowa sieci tylko z wartości dostępnych w oknie laboratorium, długość każdego tensora zgodna z siecią i skończone wagi — inaczej komunikat i nic się nie zmienia.

Uwaga: Web Worker nie działa z pliku otwartego bezpośrednio (`file://`), laboratorium trzeba uruchomić przez serwer lub GitHub Pages.

## Laboratorium obrazów

Osobna strona `labs/img.html`: sieć uczy się rysować od zera, na rysunkach 16×16 w 16 odcieniach z 12 kategorii (Quick, Draw!, CC BY 4.0). Ten sam silnik co w laboratorium języka (`js/labs/lang/`). Kategoria to jeszcze jedna liczba na początku ciągu: sieć nie zna słów, uczy się tylko, jakie kształty idą za którym numerem. Pięć konstrukcji w kolejności historycznej: statystyka pikseli → piksel po pikselu (transformer, jak ImageGPT) → VAE → GAN → dyfuzja (jak Stable Diffusion, z siłą podpowiedzi). Na stronie jest graf modelu w dwóch widokach: bloki z kształtami danych i parametrami albo neurony z połączeniami w kolorze prawdziwych wag.

**Dane do wyboru** (lista na pasku narzędzi; adres `?set=gray` / `?set=color`, wybór pamiętany w przeglądarce, `gameLab.img.set`):
- **16×16 · 16 odcieni szarości** — rysunki Quick, Draw! (`data/img/`), 12 kategorii po 2000.
- **64×40 · 256 kolorów** — zdjęcia CIFAR-10 (`data/img-color/`), 10 kategorii po 600: środkowy pas 32×20 powiększony ×2,
  jedna wspólna paleta 256 kolorów (median cut, w `manifest.json`). Statystyka i transformer zgadują numer koloru
  (1 z 256); VAE, GAN, dyfuzja i klasyfikator widzą obrazek jako 2560 × R, G, B (7680 liczb), a wynik sprowadzamy
  do najbliższego koloru palety (tablica 32×32×32 w wątku treningowym). Transformer ma tu ciąg 2560 pikseli, więc
  mniejsze ustawienia na start (2 warstwy × 32, 2 głowy, 2 obrazki na krok, 1000 kroków), a podgląd rysuje 4 obrazki
  co minutę. Zgadywanie z rysunku myszką i mapa uwagi (2560 × 2560 na głowę) są tylko przy 16×16.

```
labs/img.html               strona laboratorium
ui/pages/img.css            układ (reszta z ui/pages/walkers.css i ui/pages/lang.css)
js/labs/img/img.js          strona: dane z PNG, graf modelu, nauka, rysowanie, mapa uwagi
js/labs/img/worker.js       trening w tle: statystyka pikseli, transformer piksel po pikselu (CPU/GPU, KV cache), VAE, GAN, dyfuzja
data/img/                   rysunki do nauki: jeden PNG na kategorię (siatka 16×16), manifest.json, LICENCJA.txt
data/img-color/             obrazki 64×40 × 256 kolorów: PNG z paletą na kategorię, manifest.json (z paletą), LICENCJA.txt
tools/img/build-quickdraw.py  robi data/img/ z Quick, Draw! (pobiera tylko pierwsze 2000 rysunków każdej kategorii)
tools/img/build-cifar.py    robi data/img-color/ z CIFAR-10 (kopia JPEG: github.com/YoongiKim/CIFAR-10-images)
```

## Struktura

```
labs/walkers.html                        strona
ui/pages/walkers.css                     wygląd
ui/data/versions.js                           numer wersji (labs/walkers.html; js/labs/walkers/version.js go czyta)
js/render/sdf-glsl.js                    funkcje odległości GLSL wspólne z Kostnicą SDF
js/models/human/zombie/walkers/shaders.js  GLSL: przebieg 1 (raymarching SDF), przebieg 2 (paleta, kontur, dithering)
js/models/human/zombie/walkers/traits.js   palety, słowniki cech, animacje, generator okazów z ziarnem
js/models/human/zombie/walkers/render.js   WebGL, renderowanie klatek, sprite sheet i jego JSON
js/labs/walkers/editor.js                edytor cech
js/labs/walkers/preview.js               animowany podgląd 4 kierunków
js/labs/walkers/storage.js               zapis ocen (localStorage)
js/labs/walkers/net-core.js              sieć: MLP z 7 wyjściami i jej uczenie (wspólne dla strony i wątku)
js/labs/walkers/train-worker.js          wątek uczenia: walidacja krzyżowa i trening, epoki do podglądu
js/labs/walkers/network.js               cechy wejściowe, uruchamianie treningu, wnioski, panel modelu
js/labs/walkers/io.js                    eksport / import ocen i modelu
js/labs/walkers/grid.js                  siatka oceniania
js/labs/walkers/roll.js                  losowanie (zwykłe i sterowane siecią)
js/labs/walkers/hud.js                   panel Network view
js/labs/walkers/walkers.js                  start i podpięcie zdarzeń
docs/labs/morgue/sdf-morgue-original.html     pierwsza wersja: sama głowa zombie
docs/labs/walkers/img/                   zrzuty laboratorium obrazów (do docs/history/walkers.md)
data/walkers/                            oceny Claude'a i sieć wytrenowana na nich (przycisk Load repo model)
```

Prototyp w Pythonie i składacz artefaktu claude.ai z NeuroLabPA nie zostały przeniesione (są w historii git).

Skrypty są zwykłymi `<script>` (bez modułów ES) i dzielą zmienne globalne, dlatego **kolejność wczytywania w `labs/walkers.html` ma znaczenie**.

## Sieć w skrócie

- Wejście: 56 liczb opisujących zombie (one-hot dla wyborów, liczby dla suwaków, 3 kontrasty kolorów w Oklab).
- Jedna warstwa ukryta (12 neuronów, tanh) i 7 wyjść (sigmoid): `good` oraz po jednym na część ciała (`Head`, `Torso`, `Arms`, `Legs`, `Skin colour`, `Clothes colour`).
- Ocena Good uczy wszystkie części „OK”. Bad z tagami uczy wskazane części. Bad bez tagów uczy tylko `good`; wyjścia części są wtedy maskowane.
- Jakość mierzy 5-krotna walidacja krzyżowa: jak często sieć zgadza się z ocenami, których nie widziała.

## Plany

Plan: `docs/labs/walkers/roadmap.md`. Historia zmian: `CHANGELOG.md` (od przeniesienia) i `docs/history/walkers.md` (NeuroLabPA).

## Wersjonowanie

Wersja jest w `ui/data/versions.js` (`labs/walkers.html`) i na pasku menu. Zmiany od przeniesienia: `CHANGELOG.md` w katalogu głównym; historia z NeuroLabPA: `docs/history/walkers.md`. Schemat: `0.MINOR.PATCH`. MINOR rośnie przy nowych funkcjach, a każda zmiana listy wejść sieci (nowa cecha) też podnosi MINOR, bo unieważnia wyeksportowane modele.
