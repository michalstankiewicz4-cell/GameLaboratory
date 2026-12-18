# Laboratorium modeli sprzętu chemicznego (`labs/chem-models.html`)

Każdy model z laboratorium chemicznego osobno, na obrotowym talerzu na stole laboratoryjnym, z ustawieniami, albo
wszystkie naraz (tryb „Wszystkie” — kliknięcie modelu pokazuje go osobno; modele na stole rzędami, duże meble —
dygestorium, szafy — na podłodze obok stołu pod ścianą, kamera z obrysu modeli na stole).

Z Tornado.io (poligon, laboratorium 0.4.0; u nas od 0.4.1), kategoria **Materiały i grafika**, grupa **chemia**
(laboratorium · tryb gry · modele — przełącznik na pasku narzędzi). Scena przez wspólną scenę
bazową laboratoriów (`js/labs/shared/lab-stage.js`, bez gruntu — podłoga z modelu stołu, jak w laboratorium chemicznym).
Strona po polsku z tekstami angielskimi w `data-en` (`translateDom` z `js/labs/building-materials/lang.js`). Zapis
w przeglądarce: `gameLab.chemmodels.v1` (ustawienia modeli sprawdzane z opisem modelu — złe pola odpadają).

## Pliki

- `js/labs/chem-models/catalog.js` — katalog modeli (ChemKit z `js/models/chem/`): kategoria, nazwa, ustawienia,
  budowa i dane. Ten sam katalog czyta doktor modeli (`tools/doctor/sources/chem.js`, rodzina `chem/`: model z ustawieniami
  domyślnymi i każdy wariant pól wyboru do 12 wartości — id `chem/<id modelu>[/<pole>=<wartość>]`).
- `js/labs/chem-models/chem-models.js` — strona: talerz, tryby, okna Modele i Ustawienia, dane w panelu informacji,
  kamera; `ChemModelsApi` dla AI i testów.
- `ui/pages/chem-models.css` — reguły strony.

## Modele i ustawienia

- **Szkło**: zlewki 100/250/600 ml, kolby stożkowe 250/500 ml, cylinder miarowy 100 ml, kolba okrągłodenna 250 ml
  (z pierścieniem korkowym), lejek z sączkiem, biureta z kranikiem, probówka, butelka na odczynniki, butelka-wkraplacz,
  słoiki, butelka grubościenna. Ustawienia: szkło brunatne (butelki, kolby), zamknięcie (korek gumowy bez otworu,
  z jednym albo dwoma otworami; szlif, nakrętka, wkraplacz z gruszką). Dane: pojemność nominalna i do brzegu (z bryły),
  średnica, wysokość, ścianka, masa szkła (2230 kg/m³).
- **Odczynniki**: pojemnik z półki z etykietą wybranego odczynnika (butelka — roztwory, wkraplacz — wskaźniki, słoik —
  ciała stałe), z oznaczeniem zagrożeń.
- **Metale w słoikach**: każdy metal z półki (litowce pod olejem parafinowym, granulki, sztabka galu, rtęć
  w grubościennej butelce).
- **Przyrządy**: termometr (temperatura słupka), kranik biurety (otwarty/zamknięty), korek gumowy (promień szyjki,
  otwory), rurka odprowadzająca, łopatka, pęseta, pipeta Pasteura, łuczywko (zgaszone, tlące się, płonące), mikroskop
  (obiektyw 4×–100×, oświetlacz), szkiełko podstawowe z nakrywkowym i kroplą.
- **Palnik, statyw, mieszadło**: palnik Bunsena z trójnogiem, siatką i wężem (gaz i powietrze — płomień na żywo),
  statyw z uchwytem (łapa uniwersalna, łapa do biuret, pierścień z siatką; wysokość), mieszadło magnetyczne
  z dipolikiem (obroty, grzanie — płyta żarzy się).
- **Destylacja i sączenie**: kolba okrągłodenna z chłodnicą Liebiga (destylacja albo chłodnica zwrotna, woda
  w płaszczu), sączek.
- **Meble i stojaki**: stojak na probówki (liczba probówek), dygestorium (otwarcie okna, prędkość w otworze),
  szafa na odczynniki (drzwi), szafka pod blatem (drzwiczki).
- **Elektrochemia**: elektroda z zaciskiem (Zn, Cu, Fe, Mg, Al, grafit), multimetr, zasilacz (napięcie na
  wyświetlaczu), klucz elektrolityczny, przewód.

W panelu informacji: dane modelu, wymiary (z widocznych siatek), liczba części, trójkątów i materiałów; przycisk
„Zbadaj doktorem modeli” uruchamia `tools/doctor/modeldoctor.js` na pokazywanym modelu (grunt — dół bryły).

## API

`ChemModelsApi`: `list()`, `show(id, ustawienia?)`, `mode('one' | 'all')`, `state()` (id, ustawienia, wymiary,
części, trójkąty, dane), `doctor()`, `spin(on)`, `view(target, dist, yaw, pitch)`. Zły argument — błąd z opisem przed
zmianą: nieznany model, pole spoza opisu modelu albo zła wartość (lista — z wartości, pole wyboru — prawda / fałsz,
suwak — liczba w zakresie), tryb inny niż `one` / `all`, kamera — liczby skończone (odległość 0,03–4 m).
