# Fizyka jądrowa (`js/behaviors/nuclear/`)

Reakcje w akceleratorze i rozpady promieniotwórcze na prawdziwych danych (NUBASE2020 / AME2020). Zachowanie bez
środowiska — jądro działa tak samo w kosmosie, w wodzie i na lądzie. Używają go laboratorium atomowe i gry (np.
Satisfactoria Mechanica). Stałe: `js/core/units.js` (`NUCLEAR`: e²/4πε₀, ħc, ħ, u, masa nukleonu, elektronu).

Zasada projektu — fizyka prawdziwa tam, gdzie się da: energia z prawdziwych mas, zachowanie Z i A, bariera Coulomba,
czasy życia z pomiarów. Uproszczenia (opisane w nagłówku `reaction.js`): bez momentu pędu (fuzja tylko z falą s
we wzorze Wonga), bez reakcji bezpośrednich i fragmentacji pocisku, poprawka powłokowa z różnicy mas względem modelu
kroplowego, wzbudzenie ponad 4 MeV na nukleon unoszą cząstki przedrównowagowe.

## `nuclides.js` — tablica nuklidów

`await loadNuclides()` (przeglądarka) albo `makeTable(JSON)` (Node) → tablica: `get(Z, A)` (`{ Z, A, N, dm, est, half,
decay, abundance, year }`; `half`: s, `Infinity` — trwały, `0` — niezwiązany, `null` — nieznany), `mass(Z, A)` (MeV;
poza tablicą — model kroplowy Myersa–Świąteckiego dopasowany do zmierzonych mas, przesunięty do najbliższego izotopu),
`isotopes(Z)`, `stable(Z)`, `longest(Z)`, `separation(Z, A, 'n'|'p'|'d'|'t'|'h'|'a')`, `q(wejście, wyjście)`,
`shell(Z, A)` (masa zmierzona − kroplowa: −10,6 MeV dla ²⁰⁸Pb), `all()`. `DECAY` — tryby rozpadu (zmiana Z i A, nazwy
EN/PL; wszystkie tryby z danych, z rozpadem klastrowym — ¹⁴C … ³⁴Si), `decayBranches(decay)` — udziały jako gałęzie
rozłączne (w NUBASE β z opóźnioną cząstką jest częścią β: Li-11 B- 100 % w tym B-n 86,3 % → czysty β⁻ 6,0 %),
`LIGHT` — cząstki odparowania. Udziały w danych także w zapisie wykładniczym (U-238: SF 5,44·10⁻⁵ %).

## `reaction.js` — reakcje

| Krok | Jak |
|---|---|
| kinematyka | E_cm = E_lab · A_t / (A_p + A_t) |
| bariera Coulomba | Bass: R = 1,07 (A_p^⅓ + A_t^⅓) + 2,72 fm, V = 1,44 Z_p Z_t / R MeV |
| fuzja | wzór Wonga (ħω = 4 MeV): pod barierą tunelowanie, nad nią σ → πR²(1 − V/E); neutrony π(R + ƛ)², połowa rozpraszanie |
| quasi-rozszczepienie | P_CN = exp(−(Z_p Z_t − 1000)/140) dla ciężkich par (⁴⁸Ca + ²⁴⁹Cf ok. 10⁻³, ⁷⁰Zn + ²⁰⁸Pb ok. 3·10⁻⁵) |
| jądro złożone | Z, A sumą; E* = E_cm + Q (Q z nadwyżek mas) |
| stygnięcie | szerokości Weisskopfa (MeV) z ilorazu gęstości poziomów ρ(U)/ρ(E*), a = A/8; odparowanie n, p, d, t, ³He, α (bariera emisji 0,8 bariery fuzji), rozszczepienie Bohra–Wheelera (bariera Cohena–Świąteckiego podniesiona powłokami; dla Z ≥ 90 co najmniej 7 MeV, gaśnie z E* jak exp(−E*/18,5)), γ ze stałą szerokością promienistą (0,03 eV) |
| energia cząstki | rozkład Maxwella, temperatura √(U/a), w sześciu równych kwantylach |
| elektrony | widmo hamowania f/k (f — grubość tarczy w długościach radiacyjnych), gigantyczny rezonans dipolowy (Lorentz, reguła sum TRK 60·NZ/A mb·MeV), dalej jak wyżej |
| rozszczepienie | dwa fragmenty (aktynowce niesymetrycznie, ciężki wokół A = 139), ładunek w proporcji do masy, 2,5 neutronu |
| rozpady | NUBASE: czasy połowicznego rozpadu i udziały trybów (gałęzie rozłączne, `decayBranches`); poza tablicą — natychmiastowa emisja nukleonu; swobodny neutron — β⁻ na proton |

API:
- `yields(table, { target: [Z, A], beam: 'p'|'n'|'e'|[Z, A], energy })` → prawdopodobieństwa na jedno trafienie
  (`residues: [{ Z, A, p, via }]`, `pFission`, `pCN`, `ecm`, `barrier`, `q`, `sigma` mb, `cn`).
- `bombard(table, { …, current, time, thickness, rng })` → oczekiwane (λ) i wylosowane (Poisson) liczby jąder.
- `collide(table, { target, beam, energy, rng })` → jedno zderzenie krok po kroku.
- `decayChain(table, Z, A, rng)`, `mainChain(table, Z, A)` → `[{ Z, A, half, mode }]`.
- `barrier`, `fusionSigma`, `fissionBarrier`, `fissionFragments`, `pCN`, `poisson`, `beamNuclide`.

Złe argumenty — błąd z opisem (`target`, `beam`, `energy`, `current`, `time`, `thickness`).

## Sprawdzenie na liczbach

| Reakcja | Wynik |
|---|---|
| ⁴He + ⁴He, 60 MeV | ⁷Li + p, ⁷Be + n (progi z mas: −17,3 i −19,0 MeV) |
| ⁷Li + α, 10 MeV | ¹⁰B, ¹¹B, ¹⁰Be |
| ²³⁸U + n, 2 MeV | głównie ²³⁹U (γ), ślad rozszczepienia; łańcuch ²³⁹U → ²³⁹Np → ²³⁹Pu |
| ²⁴⁹Cf + ⁴⁸Ca, 250 MeV, 1 pμA, 10¹⁸ at/cm² | ok. 0,02 atomu oganesonu na godzinę (eksperymenty: ok. jeden na kilka dni) |
| ²⁰⁸Pb + ⁷⁰Zn, 350 MeV | ok. 0,05 atomu kopernika na godzinę |
