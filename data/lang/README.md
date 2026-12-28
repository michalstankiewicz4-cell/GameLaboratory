# Teksty przykładowe

Lista **Przykład** na stronie laboratorium pokazuje zestawy z `manifest.json`. Przycisk **Wczytaj przykład** skleja pliki zestawu w jeden tekst do nauki.
Gdy zestawów brak (albo strona jest otwarta z dysku), używa krótkiego tekstu z `js/labs/lang/data.js`.

| Folder | Zawartość | Licencja |
|---|---|---|
| `grabinski/` | 43 nowele i opowiadania Stefana Grabińskiego z Wolnych Lektur, ok. 1,1 mln znaków | domena publiczna, szczegóły w głównym `LICENSE`, część 8 |
| `rozmowy/` | 140 krótkich dialogów „Ty: … / Sieć: …” do dostrajania w kroku 5 (nie jest przykładem do wyboru) | CC0, napisane przez Claude'a, `LICENSE`, część 10 |
| `wikipedia/` | 42 „Artykuły na medal” z polskiej Wikipedii z różnych dziedzin, ok. 1,2 mln znaków | CC BY-SA 4.0, autorzy, wersje i zmiany w `LICENSE`, część 9 |

Oba zestawy mają podobną wielkość, żeby porównanie tej samej sieci na prozie i na tekście encyklopedycznym było uczciwe.

Nowy zestaw: folder z plikami TXT, źródło i licencja jako nowa część głównego `LICENSE` i wpis w `manifest.json`:

```json
{ "id": "moj", "name": "Mój zestaw", "label": "Mój", "dir": "moj/",
  "note": "Opis źródła.", "strip": null, "files": [ { "file": "tekst.txt", "title": "Tytuł" } ] }
```

`"strip": "wolnelektury"` pomija przy wczytywaniu notę licencyjną Wolnych Lektur (po linii `-----`) i linię z ISBN; w plikach zostają.
