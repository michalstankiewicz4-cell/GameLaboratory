# Narzędzie kopiowania z poligonu — `tools/poligon.mjs`

Porównuje poligon (repozytorium Tornado.io, sklonowane obok) z GameLaboratory i pomaga kopiować: pokazuje, co jest nowe,
co zmieniło się tylko na poligonie, a co po obu stronach, łączy pliki trzystronnie na właściwej bazie i zapisuje
pochodzenie kopii. Poligonu nie zmienia (skopiowane laboratoria skasowano tam osobno, 2026-12-26; bazy w `copies.json` zostają, bo
narzędzie czyta je z historii git). Zasady i decyzje:
`docs/guides/poligon.md`; co i kiedy skopiowano: `docs/history/poligon.md`.

## Użycie

```
node tools/poligon.mjs ../tornado.io                    # raport
node tools/poligon.mjs ../tornado.io --all              # także pliki takie same i nowsze u nas
node tools/poligon.mjs ../tornado.io --json             # raport jako JSON
node tools/poligon.mjs ../tornado.io --copy <plik>…     # kopia pliku nowego albo zmienionego tylko na poligonie
node tools/poligon.mjs ../tornado.io --merge <plik>…    # łączenie trzystronne do naszego pliku
node tools/poligon.mjs ../tornado.io --mark <plik>…     # zapis bazy po łączeniu (gdy wynik sprawdzony)
node tools/poligon.mjs ../tornado.io --record           # zapis baz znalezionych w historii (uzupełnienie copies.json)
```

`<plik>` to ścieżka na poligonie; ścieżkę u nas wylicza mapa. Przy błędzie jednego pliku reszta idzie dalej, kod
wyjścia 1. `--merge` zapisuje wynik do naszego pliku, ze znacznikami `<<<<<<<` przy konfliktach; bazę zapisuje dopiero
`--mark`, po rozwiązaniu konfliktów i sprawdzeniu. `--copy` odmawia, gdy plik zmienił się także u nas.

## Rodzaje plików w raporcie

| Rodzaj | Znaczenie | Co zrobić |
|---|---|---|
| nowe na poligonie | u nas brak | skopiować przy pozycji planu (`--copy`), dopasować |
| zmienione tylko na poligonie | nasza wersja = baza | `--copy` |
| zmienione po obu stronach | obie wersje różne od bazy | `--merge`, rozwiązać konflikty, sprawdzić, `--mark` |
| przerobione u nas | nasz plik powstał z przeróbki (inna budowa), poligon się zmienił | przenieść zmiany ręcznie |
| różne, bez wspólnej bazy | nie da się ustalić, od czego się rozeszły | porównać ręcznie, potem `--mark` |
| nowsze u nas | poligon = baza, zmieniliśmy tylko my | nic |
| takie same | ta sama treść | nic |

## Baza (od czego obie strony się rozeszły)

Kolejność szukania:

1. **zapisana** w `tools/poligon/copies.json` (`bases`; `how`: `kopia` — zapisana przez `--copy` / `--mark`, inne —
   przez `--record`);
2. **wspólna** — najpóźniejsza treść, którą miały oba repozytoria (bez zgadywania);
3. **domyślna** — wersja poligonu w `defaultBase` (`de17473`, stan, z którego kopiowało przeniesienie z 30.11). Historia
   poligonu zaczyna się dopiero tam, a część plików skopiowaliśmy wcześniej (mechanika 28.11), więc samo zgadywanie
   dawałoby kierunek odwrotny i nasze dopasowania wyglądałyby jak zmiany poligonu;
4. **zgadnięta** — najbliższa wersja źródła sprzed pierwszej wersji kopii. Tak jest, gdy kopię zmieniono w tym samym
   commicie, w którym powstała (VoiceKit i SfxKit na poligonie, 14.12). Żeby tego unikać: **przy kopiowaniu w dowolną
   stronę najpierw commit samej kopii, potem zmiany** (wtedy baza jest „wspólna”, dokładna).

## `tools/poligon/copies.json`

- `defaultBase` — commit poligonu, od którego liczy się „domyślna” baza;
- `skip` — pliki i foldery poligonu pomijane (kod gry, pliki współpracy, własne rejestry poligonu: wersje, katalog); `folder/*.py` — pliki z tym
  rozszerzeniem w folderze i niżej (skrypty pokazów w Pythonie: nasze repozytorium jest tylko w JavaScripcie);
  wpis z `/` na końcu — cały folder;
- `prefixes` — przedrostki ścieżek poligon → u nas (pierwszy, pod którym plik u nas jest; nowy plik — pierwszy pasujący);
- `files` — pojedyncze pliki o innej ścieżce u nas;
- `adapted` — pliki poligonu, które u nas stały się czymś innym (np. scena poligonu `core/stage.js` → `js/labs/shared/lab-stage.js`,
  laboratorium skał poligonu → nasze laboratorium minerałów): tylko raport zmian, bez łączenia;
- `bases` — zapisane bazy: klucz — nasz plik, `from` — plik poligonu, `repo` (`poligon` | `gl`), `commit`, `how`.

## Części

`tools/poligon.mjs` (polecenia) i `tools/poligon/`: `git.js` (odczyt obu repozytoriów: pliki, historia jednym
wywołaniem, treść), `paths.js` (mapa ścieżek, `copies.json`), `base.js` (baza łączenia), `compare.js` (rodzaje,
`git merge-file`), `report.js` (raport), `actions.js` (kopia, łączenie, zapis bazy).
