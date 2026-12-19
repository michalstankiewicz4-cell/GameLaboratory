# Laboratorium dźwięku · mowa (`labs/sound-speech.html`)

Mowa bez nagrań, w dwóch trybach (decyzja 2 planu `docs/guides/poligon.md`; przełącznik na pasku, `?mode=speechkit` |
`?mode=voices`, ostatni wybór zapamiętany — `gameLab.speech.mode`, `js/labs/sound-speech/mode.js`):

1. **Mowa (SpeechKit)** — pierwszy: prawdziwa polska mowa liczona od zera w przeglądarce z reguł fonetyki
   (`js/audio/speech/`, z poligonu Tornado.io, laboratorium mowy 0.91; strona `js/labs/sound-speech/speechkit.js`).
2. **Głosy postaci** (VoiceKit, `js/audio/voice/voicekit.js`; strona `js/labs/sound-speech/voices.js`) — mowa
   przeglądarki, bełkot postaci z formantów, szept, efekty; zasób „voice”. VoiceKit zostaje — używają go okno dialogowe
   UI gry, MusicKit i zasób sceny „voice”.

W obu trybach okno **Usta** (`js/labs/sound-speech/mouth.js`; decyzja 7, pomysł właściciela 2026-12-18) i okno
**Mikser**. Gra przez szynę mowy miksera silnika ([`../audio/README.md`](../audio/README.md)). Arkusze
`ui/pages/audio.css`, `ui/pages/sound-speech.css`. Grupa dźwięku: muzyka ([`sound.md`](sound.md)) · efekty
([`sound-effects.md`](sound-effects.md)) · mowa.

## Okno Usta

Głowa LifeKit (Human I, `js/models/human/`) w zbliżeniu. Jej usta prowadzi skrypt silnika **ruch ust**
(`js/scripts/lipsync.js`, decyzja 6; [`../scripts/README.md`](../scripts/README.md)) przypięty do twarzy
(`attachScripts`, część `face`) — z tego samego planu wypowiedzi co dźwięk: SpeechKit `speak().plan` albo VoiceKit
`say().plan` (głos syntetyczny; szept i mowa przeglądarki nie mają planu — usta stoją). Kanał skryptu `speech`:
`{ plan, at }` (chwila z zegara miksera). Mruganie i spojrzenia — z twarzy LifeKit. Głowa wczytuje się przy starcie
strony; rysuje się, gdy okno widać. Stan: `SpeechApi.state().mouth` (szczęka, zaokrąglenie, rozciągnięcie).

## Mowa (SpeechKit)

Bez nagrań i bez cudzych syntezatorów (eSpeak NG i podobne: nie kopiujemy; wiedza z opisów fonetyki i publikacji,
kod własny).

### Droga od tekstu do dźwięku

| Plik | Co robi |
|---|---|
| `g2p.js` | tekst → głoski: liczby (do miliardów) i skróty na słowa, skrótowce wielkimi literami literowane, dwuznaki i zmiękczenia, samogłoski nosowe, upodobnienia, sylaby, akcent |
| `prosody.js` | głoski w czasie (długości) i krzywa tonu (melodia zdania) |
| `synth.js` | syntezator formantowy: źródło LF, kaskada F1…F5 z nosowym biegunem i zerem, szum szczelinowych i plozji |
| `phones.js` | głoski (SAMPA → IPA), cechy, cele formantów, loci, widma szumu |
| `speechkit.js` | `speak(text, voice)` → próbki, IPA, SAMPA, głoski, wyrazy, ton, tory formantów, plan ust (LipsyncKit); `wav()`; rodzaje głosu |

### Reguły wymowy (g2p.js)

- **Zmiękczenia**: si, zi, ci, ni, dzi + samogłoska → ś, ź, ć, ń, dź (i nie jest sylabą); przed spółgłoską i w wygłosie
  — z samogłoską i („nic”, „dzień”). Wargowe przed i + samogłoska → miękkie + j („pies” pʲjɛs), k, g, ch → kʲ, ɡʲ, xʲ.
- **Dwuznaki**: ch, cz, sz, rz, dz, dż, dź; ó → u, ł → w, w → v, h → x; au, eu → aw, ew (bez przedrostków na-, za-, po-… i -eusz).
- **Samogłoski nosowe** (wg następnej głoski w wyrazie): przed p, b → em/om; przed t, d, c, dz, cz, dż → en/on; przed ć, dź → eń/oń;
  przed k, g → eŋ/oŋ; przed l, ł — bez nosowości („wziął”, „wzięli”); przed ś, ź → ej̃/oj̃; przed innymi szczelinowymi
  i samogłoskami → ew̃/ow̃; w wygłosie ę → e, ą → ow̃. Ponadto n przed k, g → ŋ („bank”).
- **Dźwięczność**: zbitka spółgłosek właściwych w wyrazie przyjmuje dźwięczność ostatniej; w i rz po bezdźwięcznej
  tracą dźwięczność i nie udźwięczniają poprzedniej („kwiat” kfʲat, „przy” pʂɨ, „swój” sfuj); wygłos bezdźwięczny
  („chleb” xlɛp, „krew” krɛf), chyba że następny wyraz zaczyna się dźwięczną spółgłoską właściwą — wtedy dźwięczny
  („jak dobrze” jaɡ dɔbʐɛ). Przyimki w, z łączą się z następnym wyrazem („w szkole” fʂkɔlɛ, „z wami” zvamʲi).
- **Akcent**: przedostatnia sylaba. Wyjątki: -yka/-ika w wyrazach co najmniej trzysylabowych („matematyka”,
  „fizyka”; bez rodzimych „papryka”, „motyka”), -liśmy/-łyśmy/-liście/-łyście („robiliśmy”), tryb przypuszczający
  — akcent jak w formie bez „by” („zrobiłbym”, „zrobilibyśmy”), skrótowce na ostatniej („PKP”). Jednosylabowe
  przyimki, spójniki i zaimki nieakcentowane (się, mi, go, że, i…); „nie” przed jednosylabowym i przyimek przed
  jednosylabowym zaimkiem biorą akcent („nie ma”, „do mnie”).
- Sylaby: spółgłoski między samogłoskami do następnej sylaby; j, ł, sonorant przed spółgłoską — do poprzedniej.

### Prozodia (prosody.js)

- Długości własne głosek (samogłoski 74–92 ms, szczelinowe 60–98 ms…), sylaba akcentowana ×1,2 (główny akcent frazy
  ×1,32), ostatnia sylaba frazy ×1,45, spółgłoski w zbitkach ×0,8, długie wyrazy ściśnięte, tempo.
- Ton: opadanie w frazie (Opadanie tonu), wzniesienie na sylabach akcentowanych wyrazów treściowych, zakończenie:
  oznajmienie — spadek o 22 %, pytanie rozstrzygnięcia — wzrost o 50 % (od akcentu głównego), pytanie z zaimkiem
  pytajnym (kto, co, gdzie…) — wysoko na zaimku, potem spadek, przecinek — lekkie wzniesienie, wykrzyknienie — szerzej.
  Suwak Melodia mnoży wszystkie ruchy tonu.
- Przerwy: przecinek 0,2 s, średnik i dwukropek 0,3 s, kropka, pytajnik, wykrzyknik 0,46 s.

### Syntezator (synth.js)

- Źródło: pochodna przepływu przez głośnię z modelu LF (Fant, Liljencrants, Lin 1985), kształt z jednego parametru
  Rd (Fant 1995: Ra, Rk, Rg z Rd; ε i α z warunków ciągłości i zerowego pola) — tablica na okres, w pamięci podręcznej.
  Rd: suwak Głos (0,3 napięty … 2,7 zdyszany); sylaba akcentowana napięta mocniej, koniec frazy łagodniej.
- Jitter (Drżenie tonu, % okresu), shimmer (Drżenie głośności), powolne wahanie tonu (proces Ornsteina-Uhlenbecka),
  szum oddechu bramkowany fazą otwarcia głośni (Oddech).
- Trakt: kaskada rezonatorów (wzory Klatta) F1, F2, F3 z głosek, F4 3,5 kHz, F5 4,5 kHz; biegun nosowy 270 Hz i zero
  nosowe (nosówki: m 1150, n 1650, ń 2200, ŋ 2700 Hz; w̃, j̃ niżej — samogłoski nosowe). Długość traktu skaluje formanty.
- Przejścia: na granicy głosek połowa drogi między celami (locus), samogłoska dochodzi do celu w ≤ 45 ms; tylnojęzykowe
  biorą locus z sąsiedniej samogłoski („ki” wyżej niż „ku”).
- Spółgłoski: zwarte — zwarcie (dźwięczne: pasek dźwięczności, dolnoprzepustowo), plozja 8–12 ms z widmem miejsca,
  przydech 18–30 ms (polskie bezdźwięczne mają krótki); zwarto-szczelinowe — zwarcie i szum; szczelinowe — szum
  przez dwa filtry pasmowe na szczyt (s ~7 kHz, ś ~4,3 kHz, sz ~2,8 kHz, f płasko i cicho, ch nisko); dźwięczne
  szczelinowe — szum modulowany głośnią; r — 1–2 uderzenia (spadki dźwięczności).
- 44,1 kHz, parametry co 64 próbki, filtr górnoprzepustowy 60 Hz, poziom do −1 dBFS. Deterministyczne (Ziarno).

### Laboratorium (tryb SpeechKit)

- Pasek: tekst (Enter — mów), ▶ Say, ■ Stop, Przykłady, Formanty (tory F1–F3 na spektrogramie), Pobierz WAV.
- Widok: przebieg, spektrogram szerokopasmowy (okno ~6 ms, 0–8 kHz), ton (Hz), głoski (IPA; akcentowane złote), wyrazy
  (ciemne tło jak przyrząd pomiarowy — w obu motywach).
- Okno Głos: rodzaj (Mężczyzna, Kobieta, Dziecko, Starszy pan, Własny) i suwaki; okno Wymowa: IPA, SAMPA, wyrazy
  z akcentem.
- Dźwięk przez szynę mowy miksera (głośność gracza, nagranie); u nas zamiast własnego AudioContext poligonu.
- Zapis: `gameLab.speechkit.v1` (tekst, głos, formanty; złe pola odrzucone).
- Dla AI: `SpeechApi.say(text?, voice?)`, `transcribe(text)`, `set(voice)`, `play()`, `stop()`, `wav()`, `state()`
  (z ustami), `frame()`; pole głosu spoza listy, liczba poza zakresem albo pusty tekst — błąd z opisem.
- Propozycje dalszych kroków (właściciel, 2026-12-18): `TODO.md` — „SpeechKit — co wziąć z historii syntezy mowy bez
  sieci neuronowych”.

### Źródła wiedzy (nie kodu)

- W. Jassem — pomiary formantów polskich samogłosek; opisy fonetyki polskiej (zmiękczenia, nosówki, upodobnienia,
  akcent — podręczniki i normy wymowy).
- D. Klatt, *Software for a cascade/parallel formant synthesizer* (JASA 1980) — budowa kaskady i rezonatorów.
- G. Fant, J. Liljencrants, Q. Lin, *A four-parameter model of glottal flow* (1985); G. Fant, *The LF-model revisited* (1995) — Rd.
- Polska wersja SAMPA (J. C. Wells) — zapis głosek.

## Głosy postaci (VoiceKit)

### Rodzaje głosu

- **Mowa przeglądarki** (`speech`) — synteza mowy systemu: prawdziwe słowa w wybranym języku (polski, angielski,
  niemiecki…), głos z listy przeglądarki, tempo, wysokość. Gra poza grafem Web Audio: bez efektów i nie do nagrania;
  głośność — szyna mowy × ogólna. To głos robota z MusicKit (przeniesiony tu, z historią).
- **Głos syntetyczny** (`formant`) — tekst czytany jako „mowa” postaci, jak w wielu grach: sylaby z tekstu,
  samogłoski — trzy formanty (rezonanse krtani), spółgłoski — szum (s, sz, f), zwarcia (p, t, k), nosówki (m, n, l);
  wysokość głosu (Hz), wielkość krtani (przesunięcie formantów: dziecko — olbrzym), tempo, intonacja (na końcu zdania
  w dół, przy pytaniu w górę; przecinek i kropka — przerwy), oddech.
- **Szept** (`whisper`) — szept bez słów z MusicKit (warstwa szeptów — przeniesiona tu): sylaby szumu przez formanty
  samogłosek; długość z tekstu.

**Efekty głosu** (syntetyczny i szept): radio (pasmo 300–3400 Hz, przester, szum), robot (modulacja pierścieniowa),
echo, odległość (przytłumienie). **Nagranie** następnej kwestii — plik .webm.

Gotowe głosy: narrator, robot stacji (mowa przeglądarki), wieśniak, dziecko, olbrzym, radiooperator, android, szept
ducha. Zapis pod nazwą — zasób **voice**: `{ mode, lang, voice, rate, pitch, hz, size, speed, melody, breath, fx }`.

### API dla AI

`window.VoiceApi`: `say(tekst, głos?)`, `voice`, `presets`, `voices(język)` (głosy przeglądarki), `save(nazwa)` →
zasób `voice`. Zakładka **API**: `{ text, voice }` jako JSON.
