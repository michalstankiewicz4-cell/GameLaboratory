# Zasady gry

Liczby są takie jak w kodzie; przy każdym rozdziale stoi plik, w którym się je zmienia.

## Ludzie (`src/ludnosc.js`, `src/obsada.js`)

- 128 studentów w ośmiu grupach (A–H) i 25 pracowników. Każdy ma cztery cechy od 0 do 1 (odwaga, ciekawość, agresja, plotkarstwo), sprawę do załatwienia i sekret.
- **Cel zawsze ma powód.** Osoba wybiera go z potrzeb (głód, pragnienie, toaleta, sen), sprawy, nastroju i relacji, ale tylko taki, na który starczy czasu przed zajęciami.
  Zmiana planu też ma powód, widoczny na karcie osoby.
- **Nastrój**: radość od −1 do 1 oraz złość, strach i stres od 0 do 1. Zmieniają go zdarzenia, a potem powoli wraca do równowagi.
- **Relacje** od −100 do 100, w obie strony osobno. Plotka przechodzi z ust do ust w rozmowie i zmienia je.
- **Pamięć** (`src/pamiec.js`): do 260 zdarzeń na osobę. Gdy brakuje miejsca, znikają najpierw drobiazgi. Pożar i wołanie o pomoc to jedno wspomnienie, które się odświeża.
- Oprócz tego, co widać i słychać, każdy pamięta własne przeżycia: kto go wypuścił, kto mu pomógł, kogo rozdzielał, kogo pouczył. Osiem najważniejszych wspomnień każdej osoby zapisuje się z grą.
- Osoby korzystają z pamięci, gdy jest potrzebna. Kto słyszał wołanie, a był zajęty, wraca otworzyć drzwi albo mówi o nich strażakom. Komu ktoś pomógł, ten pomaga jemu. Portier i nauczyciel wiedzą, kogo rozdzielają drugi raz, a policjant, kogo dziś pouczył. W rozmowie z tobą ktoś może zacząć od tego, co mu zrobiłeś.
- W zeznaniu liczy się to, co złe: kto ratował albo pomagał, nie staje się przez to podejrzany.
- **Wzrok**: 20 m, stożek 110° wokół kierunku głowy. Znajomą twarz widać z 11–12 m, dalej tylko ubranie i włosy (rysopis). Zasłaniają mury i zamknięte drzwi, a meble tylko to, co jest za nimi niżej niż ich wierzch: przez ladę widać osobę, która stoi, ale nie leżącą. Przez dziurę w murze, wybitą szybę i drzwi z szybą widać, przez całe okno nie.
- **Kolejki**: w dziekanacie i w ksero ludzie stoją w kolejce do okienka, a nie wszyscy naraz. Głód rośnie do pełna w około 6 godzin; kto nie zdąży do bufetu, zjada przed zajęciami własną kanapkę.
- **Zajęta sala**: w sali, w której trwają zajęcia, nikt inny się nie uczy, nie sprząta i nie robi obchodu.
- **Obchód**: portier i dozorca zaczynają od sal, w których najdawniej byli, więc w ciągu dnia zaglądają prawie wszędzie. Znajdą też kogoś, kto leży za regałem.
- **Zaczepiony do rozmowy** czeka około minuty, z wolnym czasem około dwóch, tuż przed zajęciami krótko, każdy trochę inaczej. Każda twoja odpowiedź liczy ten czas od nowa. Kto robi coś pilnego, nie zatrzymuje się.
- **Ruch**: trasa po siatce 25 cm. Ludzie mijają się z wyprzedzeniem i nie przechodzą przez ściany. Gdy ktoś zastawia drogę bliżej niż 1,35 m, obie osoby skręcają tułów i mijają się bokiem; zajmują wtedy 52% zwykłej szerokości. Kto nie może dojść do zajętego punktu, omija go po chwili.
- **Tempo** (`src/tempo.js`): spacer, chód, szybki krok (do 2,15 m/s) i bieg. Każdy ma własne tempo, długość kroku i pracę rąk, zależne od wzrostu, wieku i osoby. Kto ma mniej niż 4 minuty zapasu, przyspiesza, a poniżej 2 minut idzie szybkim krokiem. Na schodach każdy zwalnia.
- **Razem i w tłumie**: znajomi, którzy idą w to samo miejsce, idą obok siebie, czekają na siebie i zagadują. W tłumie każdy zbliża się do jego tempa. Kto biegnie albo panikuje, nie dopasowuje się do nikogo.
- **Styk z otoczeniem** (`src/styk.js`): blisko kamery ruch z nagrania jest na końcu poprawiany. Ręka zgina się przed ścianą, szafą i drzwiami, bark się cofa, a gdy to nie wystarcza, odsuwa się całe ciało, razem z plecakiem. Kto zatrzyma się twarzą do ściany, odwraca się tam, gdzie jest miejsce.
- **Klamki**: kto podchodzi do zamkniętych drzwi, chwyta klamkę i dopiero wtedy je otwiera. Biegnący wpada w drzwi od razu. Skrzydło zatrzymuje się na osobie, która stoi mu na drodze, a stojącego obok odsuwa. Okno otwiera się tak samo: pani Danuta staje przy klamce, w razie potrzeby się nachyla i ciągnie skrzydło.
- **Miejsce odcięte** (na przykład zastawione meblami): kto nie znajdzie do niego drogi, przez pięć minut o nim nie myśli i wybiera coś innego.

## Telefony i wiadomości (`src/lacznosc.js`)

**Nic nie wiadomo samo z siebie.** Każdy wie tylko to, co sam zobaczył, usłyszał, przeczytał albo usłyszał od kogoś. Karetka, policja i straż przyjeżdżają wyłącznie po telefonie.

| Kto do kogo | Czy może zadzwonić albo napisać |
|---|---|
| pracownik do pracownika | tak |
| student do studenta | tak, gdy obie strony lubią się na co najmniej 20 |
| student do pracownika i pracownik do studenta | nie; muszą się spotkać |
| każdy na numer alarmowy | tak |

- **Droga wiadomości**: kto widzi albo słyszy, pisze po kolei do najbliższych sobie osób (najwyżej do czterech), mówi o tym w rozmowie albo, jeśli prowadzi zajęcia, całej sali. Wiadomość idzie od 8 do 48 sekund.
- **Wypadek**: najbliższa osoba dzwoni pod 112, a potem szuka pielęgniarki albo portiera. Pracownik może do nich zadzwonić, student musi do nich pobiec.
- **Twój telefon** [P] wygląda jak smartfon. Ekran główny pokazuje godzinę, datę i najbliższe zajęcia, a pod nimi są aplikacje: plan, dziennik, zdjęcia, wąż, telefon, wiadomości i aparat. Dolna kreska wraca na ekran główny.
- **Ty** też możesz zadzwonić pod 112 (telefon [P], aplikacja Telefon). O odwołanych zajęciach i wypadkach dowiadujesz się tak jak inni: od znajomych, na zajęciach albo z kartki.
- Jedyny automat to czujnik dymu, który włącza alarm. Straż i tak musi ktoś wezwać.

## Waga zdarzeń (`src/wagi.js`)

Każde zdarzenie ma wagę od −10 do +10, na przykład: zabójstwo −10, pożar −8, dziura w ścianie −7, cios −5, kradzież −4, wołanie o pomoc −2, kawa +3, pomoc +5, gaszenie ognia +7.

- Krzywda przyjaciela waży 1,3 raza więcej, a wroga 0,4 raza. Z daleka (ponad 12 m) liczy się 0,7, a ze słuchu 0,35.
- Zmiana relacji ze sprawcą to 0,8 · waga², ze znakiem wagi.

## Reakcje (`src/reakcje.js`)

| Reakcja | Kiedy | Nastrój | Relacja ze sprawcą |
|---|---|---|---|
| śmiech | żart w rozmowie, czyjeś poślizgnięcie, cudzy śmiech obok | radość w górę, stres w dół | w 35% przypadków lepsza |
| radość | dobre zdarzenie, miłe słowo, kawa, zdane kolokwium | radość w górę | w 45% lepsza |
| panika | zdarzenie o wadze −6 i gorsze; wielu od razu ucieka | strach i stres w górę | w 40% gorsza |
| złość | szkoda, obraza, krzywda przyjaciela, oblane kolokwium | złość w górę, radość w dół | w 40% gorsza |

Ta sama osoba reaguje najwyżej raz na 20–35 sekund. Kto się poślizgnął, ma po wstaniu pretensje do tych, którzy się śmiali.

## Grupy i stopnie (`src/grupy.js`)

Każda osoba należy do grupy i ma w niej stopień. Grupa decyduje, co osoba robi w zagrożeniu, a stopień, kto przejmuje zadanie, gdy ktoś wypadnie. Widać je na karcie osoby (starosta) i w panelu deweloperskim.

| Grupa | Stopnie | Pożar | Bójka | Nieprzytomny |
|---|---|---|---|---|
| student | 1 zwykły, 2 starosta | z zajęć wychodzi ze swoją grupą; gdy pali się tuż obok, ucieka | patrzy, ucieka albo broni przyjaciela | woła o pomoc |
| nauczyciel | 1 doktorant, 2 wykładowca, 3 dziekan | wychodzi z sali ostatni i liczy grupę | rozdziela | pomaga, gdy nie ma pielęgniarki |
| obsługa | 1 pracownik, 2 portier | do dwóch osób gasi mały ogień, portier dzwoni po straż | portier rozdziela, inni do niego dzwonią | przychodzi pielęgniarka, gdy ktoś jej powie albo do niej zadzwoni |
| funkcjonariusz | 1 zwykły, 2 dowódca | straż gasi, policja odsuwa ludzi | policja przerywa | ratownicy zajmują się swoją ofiarą |

- **Starosta** to najodważniejsza osoba w grupie zajęciowej. Gdy zginie albo zostanie zatrzymana, starostą jest następna.
- Biją się tylko studenci. Zaatakowany pracownik żąda spokoju i odchodzi, a gracz za taki atak albo za obrazę pracownika idzie do dziekana.
- Kogo rozdzielono, ten przez dwie minuty nie zacznie nowej bójki. Jeśli w bójce był gracz i zadał cios, idzie do dziekana. Student, który drugi raz tego dnia się bije albo uderzył pracownika, też idzie do dziekana. Po napaści na pracownika dziekan odsyła go do domu.

## Co jest ważniejsze (`src/priorytety.js`)

Każde zachowanie ma miejsce na jednej skali, a nowe przerywa obecne tylko wtedy, gdy stoi wyżej. Skala ma siedem poziomów:

| Poziom | Co na nim jest |
|---|---|
| 1. ciało | zatrucie, zatrzymanie przez policję (nieprzytomność i upadek działają poza skalą); tego nie przerywa nic |
| 2. zagrożenie | ucieczka, alarm, uwięzienie, zacięty zamek |
| 3. ratunek i służba | gaszenie, wyprowadzanie grupy, otwieranie drzwi uwięzionym, pomoc rannym, rozdzielanie bójki |
| 4. pilne | bójka, zgłoszenie, przesłuchanie, pilna toaleta |
| 5. obowiązki | naprawy, zajęcia, umówione spotkanie, powrót do domu, czekanie na przesłuchanie, kara, donos, sprawdzanie hałasu, rozmowa u dziekana, mokra podłoga, praca, sprzątanie |
| 6. potrzeby | toaleta, szatnia, przebieranie, bufet, kanapka |
| 7. czas wolny | ciekawość, kłótnia, dziekanat, ksero, nauka, odpoczynek, rozmowa |

- **Służba**: obsługa, nauczyciele i funkcjonariusze mają ratunek ponad własną ucieczką, student nie.
- **Bez wahania**: rzeczy z poziomów 1–4 nie przerywa nic z tego samego poziomu.
- **Powrót**: przerwana praca, nauka albo odpoczynek czeka 20 minut i osoba do niej wraca.
- **Pasujące reakcje**: nikt nie śmieje się ani nie cieszy w alarmie, w ucieczce, w bójce, przy ratowaniu ani w silnym strachu.
- Prowadzący, który musi do toalety, mówi, że zaraz wraca, a zajęcia na niego czekają.

## Zajęcia (`src/zajecia.js`, `src/wyklady.js`, `src/wyklady2.js`, `src/wf.js`)

- Dwanaście przedmiotów z prawdziwą treścią i WF. Plan układa się na każdy dzień, a ten sam dzień ma zawsze ten sam plan.
- **Tablica** (`src/tablica.js`): po liście obecności prowadzący ściera tablicę i pisze temat znak po znaku, a wzory dopisuje w trakcie wykładu. Gdy pisze, nie widzi sali.
- **Obchód sali**: gdy tablica jest gotowa, prowadzący czasem idzie między ławki, głównie podczas zadań. Staje przy jednej albo dwóch osobach i zagląda do zeszytu. Chętniej podchodzi do kogoś z telefonem, a wtedy telefon trzeba schować.
- **Godzina zajęć**: wykład z przerwami na notatki (ok. 6 minut), potem zadania, a prowadzący co 1–2 minuty pyta salę. Ostatnie 11 minut to powtórka i jeszcze parę pytań.
- **Lista obecności**: po nazwisku masz 6 s na [H]. Potem pada pytanie, czy jesteś głuchy, i masz jeszcze 6 s. Cisza to nieobecność, a druga taka cisza albo zachowanie poniżej 70 to dziekan.
- **Spóźnienie**: −2. **Nieobecność**: −6. **Notatki** ponad 85%: +3 i jedno zadanie mniej na kolokwium.
- **Pytania do sali** po trzecim, szóstym i dziewiątym zdaniu. Dobra odpowiedź to plus, a dwa plusy to piątka.
- **Kolokwium** bywa w około 30% dni: cztery zadania z losowymi liczbami. [C] to ściąganie; prowadzący może je zobaczyć.
- **WF**: zbiórka, trzy okrążenia, 20 pajacyków, 15 przysiadów, pięć celnych rzutów, mecz. Bez stroju −3.

- **WF na basenie** jest na drugiej i piątej godzinie. Hala basenu stoi za salą gimnastyczną, a wchodzi się do niej z przebieralni przez natryski.
  - Studenci przebierają się, biorą prysznic i stają w szeregu na brzegu. Potem skaczą do wody na nogi, pływają kraulem i na plecach w trzech torach, prawą stroną, a na koniec wychodzą.
  - Twoje zadanie to cztery długości basenu w każdym stylu. Woda sięga do piersi, więc idzie się w niej wolniej. Wychodzi się klawiszem [E] przy brzegu.
  - Gdy włączy się alarm albo ktoś ma ważniejszy powód, najpierw wychodzi z wody, a potem idzie dalej.

## Siłownia (`src/silownia.js`)

- Dobudówka przy sali gimnastycznej, wejście obok drzwi na boisko. Dziesięć stanowisk: ława ze sztangą, dwa miejsca z hantlami, wyciąg, drążek, dwa rowery, dwie bieżnie i mata.
- Student, który lubi ćwiczyć (około 30% osób i ludzie z AZS), przychodzi tu w dłuższym okienku, najwyżej raz dziennie. Przebiera się, robi dwa albo trzy różne ćwiczenia i wraca do szatni.
- Ty siadasz klawiszem [E]. [Spacja] to jedno powtórzenie, a na rowerze i bieżni kolejny krok. Ćwiczenia budzą pragnienie.

## Zastępstwa i odwołane zajęcia (`src/wydzial.js`)

- **Prowadzący zasłabł albo ktoś go ogłuszył**: grupa czeka i zajęcia wracają, gdy on wróci. Po 10 minutach bez niego zajęcia przepadają.
- **Prowadzącego dziś nie będzie** (zginął, jest w szpitalu albo zatrzymany): dziekanat, gdy się o tym dowie, dzwoni po wolnych wykładowcach i doktorantach. Kto się zgodzi, prowadzi ten sam przedmiot. Muzyki nie zastąpi nikt.
- **Nie ma zastępstwa**: 20 minut przed zajęciami dziekanat je odwołuje. Pisze do kadry, a na drzwiach wisi kartka. Kto o tym nie wie, przyjdzie pod salę i przeczyta.
- **Po śmierci na wydziale** dziekanat odwołuje następne zajęcia, a grupa ofiary ma wolne do końca dnia.
- **W deszczu** WF przechodzi do sali, także wtedy, gdy zacznie padać w trakcie.

## Muzyka (`src/muzyka.js`)

- Zajęcia są w auli przy fortepianie, grupa A ma je we wtorek i czwartek. Mgr Kalina Słowik po zdaniu gra przykład: oktawę, kwintę, półtony, akord durowy i molowy, tryton, rytm mazurka i początek marsza żałobnego Chopina.
- Na koniec prosi o początek „Ody do radości”. Podejdź do fortepianu [E]: pierwsze osiem dźwięków bez pomyłki to 5,0 i +3. Gdy nie podejdziesz w 13 sekund, zagra ktoś z sali.

## Pogoda (`src/deszcz.js`)

- Deszcz ma stały plan: poniedziałek 9:12–11:36, wtorek 12:36–14:36, czwartek 7:42–10:24, piątek 13:12–16:12. Środa jest sucha.
- Kto wchodzi z mokrego dziedzińca, zostawia ślady butów, ok. 30 kroków, coraz słabsze. Podłoga jest brudna, ale **nie śliska**. Sprzątaczka najpierw myje najbrudniejsze miejsca.
- W deszczu nikt nie siada na dziedzińcu ani na dachu, nie gra w piłkę, a WF jest w sali.

## Żałoba (`src/zaloba.js`)

- Gdy umrze ktoś z grupy, na jej zajęciach jedno miejsce w ławce zostaje puste, a na pulpicie pali się znicz. Nie dotyczy WF-u.
- Nastrój spada od razu i przez kolejne dni wraca wolniej: najmocniej u przyjaciół (stosunek ponad 40), potem w grupie, a najsłabiej u reszty. Wrogów to nie rusza. Co dzień smutek słabnie o 28% początkowej siły. Smutny jest tylko ten, kto już wie.
- Następnego dnia pierwsze i drugie zajęcia zaczynają się od minuty ciszy.

## Zachowanie i dziekan (`src/dyscyplina.js`)

Zaczynasz ze 100 punktami. Uwagę daje tylko ktoś, kto naprawdę cię widzi; oko na ekranie rośnie, zanim padnie. Ta sama rzecz trzeci raz jednego dnia kończy się u dziekana.

| Za co | 1., 2. i 3. raz |
|---|---|
| telefon na zajęciach, wagary | 2, 4, 8 |
| jedzenie | 1, 3, 6 |
| chodzenie po sali | 1, 3, 8 |
| szeptanie, bieganie po korytarzu | 1, 2, 5 |
| spanie | 2, 3, 6 |
| ściąganie | 6, 10, 15 |
| rzucanie | 3, 8, 14 |
| niszczenie | 4, 8, 14 |
| fałszywy alarm | 10, 15, 20 |

- Zgaszone światło na zajęciach: najpierw prośba (−3), a gdy nie zapalisz, prowadzący robi to sam i wysyła cię do dziekana (jeszcze −5).
- U dziekana masz być w ciągu 45 minut gry, inaczej −10. Możesz przeprosić, zaprzeczyć (świadkowie się liczą), zapłacić 150 zł albo milczeć.

## Szkody, hałas i pieniądze (`src/kary.js`)

- Na start masz 500 zł, a każdego ranka dochodzi 25 zł.
- Pracownik, który widzi szkodę, przychodzi z rachunkiem: podstawa i połowa kosztu naprawy, razem od 20 do 450 zł. Podstawy: niszczenie 40, grzebanie w kurtce 60,
  zatkany zlew 80, zniszczona kurtka 120, fałszywy alarm 150, podpalenie 200, żyrandol 300.
- Pracownik, który widział szkodę z daleka i nie poznał sprawcy, nie wystawia rachunku, tylko przychodzi i pyta.
- Kto odmówi (także klawiszem Esc), traci 10 punktów i idzie do dziekana. Gdy pracownik cię nie znajdzie, rachunek czeka w portierni, także następnego dnia.
- **Hałas**: najbliżsi się odwracają, ciekawski idzie zobaczyć, a pracownik przychodzi i wypytuje osobę, która stała najbliżej. Student może powiedzieć, kto to był albo kto stał obok.
- Student, który widział szkodę, może iść na ciebie donieść; zależy to od jego plotkarstwa i relacji z tobą.

## Skakanie i okna (`src/gra.js`)

- [Spacja] to skok na około 60 cm. Można wskoczyć na ławkę albo stół.
- Przez otwarte albo wybite okno przechodzi się [Spacją], jeśli parapet jest najwyżej 1,35 m nad stopami i po drugiej stronie jest wolne miejsce. Na parterze działa to w obie strony.
- Z pierwszego i drugiego piętra można wyskoczyć, ale upadek boli.
- Zamkniętego okna nie otworzysz z dworu. Trzeba je wcześniej zostawić otwarte albo wybić szybę.

## Drzwi (`src/zamki.js`)

- **Prąd** (`src/prad.js`): na korytarzu każdego piętra, przy wschodnich schodach, wisi rozdzielnia [E] z sześcioma bezpiecznikami: trzy odcinki korytarza, sale od południa, sale od północy ze schodami i gniazdka z komputerami. Główna rozdzielnia jest w warsztacie i wyłącza całe piętro, salę gimnastyczną z siłownią albo basen. Bez prądu nie działa włącznik, komputer ani ksero.
- **Kable** biegną po ścianach. Z nożem można przeciąć [X] kabel każdego odcinka korytarza i gruby kabel zasilający piętro. Pod napięciem kopie (28 albo 45 zdrowia) i wybija bezpiecznik, więc najpierw wyłącz prąd. Samo włączenie bezpiecznika nie pomoże, dopóki kabel jest przecięty.
- Kto siedzi po ciemku, mówi o tym, a wiadomość trafia do pana Henryka. On włącza bezpieczniki i naprawia kable. Kto widzi gracza przy tej robocie, traktuje to jak niszczenie.
- **Odkładanie** [R]: rzecz z ręki, także krzesło, doniczka albo odłamek, ląduje tam, gdzie patrzysz: na półce, ławce, parapecie, pianinie czy podłodze. Gdy przytrzymasz R, widać ją na miejscu, kółko ją obraca, a prawy przycisk zabiera z powrotem. Rzecz nie wchodzi w ściany. Gdy ktoś zabierze albo rozbije mebel pod nią, spada.
- **Farby w sprayu** leżą na blacie w warsztacie. Lewy przycisk maluje to, na co patrzysz, do 1,7 m: ściany, drzwi, szyby, meble i podłogę. Z bliska smuga jest cienka i mocna, z daleka szeroka i blada. Prawy przycisk zmienia kolor (osiem). Farba rusza się razem z drzwiami, oknem i krzesłem, a odpada z tynkiem i z wybitą szybą.
- Malowanie to niszczenie wydziału, więc świadkowie i kadra reagują jak przy innych szkodach. Farbę zmywa pani Danuta, gdy ją zobaczy albo ktoś jej powie.
- Farba i rzeczy odłożone w dowolnym miejscu zostają w zapisie gry.
- Zamek można zapchać gumą, a czyszczenie trwa minutę. Drzwi na klucz (kotłownia, strych) otwiera wytrych. Przy dłubaniu widać, jak pracuje w zamku. Zapałkę pociera się o bok pudełka i dopiero wtedy się pali.
- Kto utknął w środku, podchodzi do drzwi. Najwyżej dwie osoby pukają i wołają o pomoc, reszta czeka.
- Przychodzi ktoś wolny z tej samej kondygnacji: student z odległości do 19 m, pracownik do 26 m. Student odetka gumę, ale klucza nie ma.
- Gdy przez 7 minut gry nikt nie przyjdzie, osoba, która to umie, dłubie w zamku od środka. Uwolnieni bardziej lubią wybawcę, także ciebie.

## Woda i porządek (`src/woda.js`, `src/dyzur.js`)

- **Plama wody**: pani Danuta przychodzi z mopem, gdy sama ją zobaczy albo gdy ktoś jej powie. Na korytarzu, w holu i w toalecie najpierw stawia żółty znak „Uwaga, ślisko”.
- **Magazynek** na parterze, przy schodach B: zapas kredy, gąbek, szczotek i papieru, wiadra oraz cztery znaki. Pani Danuta bierze stąd znak i odnosi go, gdy jego plama wyschnie. Ty też możesz wziąć gąbkę albo kredę.
- Gdy pani Danuty albo pana Henryka nie ma, zastępują się nawzajem.
- Kto widzi znak w pobliżu, zwalnia do 0,75 m/s (uciekający do 1,9 m/s), więc się nie ślizga. Poślizgnąć się można od 2,2 m/s.
- **Zatkana umywalka**: pan Henryk, dozorca, odtyka ją, gdy sam zobaczy, że się przelewa, albo gdy ktoś mu o tym powie lub, z pracowników, zadzwoni. Zajmuje mu to dwie i pół minuty gry.

## Rzeczy w rękach i drobne wspomnienia (`src/rzeczy.js`)

- Każda rzecz ma tagi: ostre, broń, ciężkie, ogień, włamanie, trucizna i inne. Reakcja zależy od tagu i osoby, więc młotek u dozorcy jest zwykły, a u studenta nie.
- Kto to zobaczy z bliska, ten zapamiętuje, kto co podniósł, trzymał albo odłożył, a także kto biegł po budynku. Każdy ma do 40 takich wspomnień z jednego dnia.
- Student pyta, po co Ci to, a przy nożu albo innej broni może się odsunąć. Pracownik każe rzecz oddać. Kto po 14 sekundach dalej trzyma ją na widoku, idzie do dziekana.
- Pracownik, który widział, jak coś zabierasz, a potem spotyka Cię z pustymi rękami, prosi o pokazanie plecaka. Odmowa to dziekan.
- **Na przesłuchaniu** świadek mówi też o drobnych wspomnieniach, które pasują do sprawy: „O 9:36 podniósł młotek”. Takiej osobie policjant każe pokazać kieszenie
  albo plecak. Pasująca rzecz obciąża o 0,7, odmowa o 0,3.
- **Sama obecność** waży tym mniej, im więcej osób było na miejscu. Tak samo bieg, bo po zbrodni ucieka wiele osób.
- **Do wskazania** policjant podaje tylko tych, którzy naprawdę byli wtedy w pobliżu. Potem pyta świadków, czy to prawda. Gdy ktoś widział tę osobę gdzie indziej, obciąża to Ciebie.

## Gdy ktoś kogoś bije (`src/przemoc.js`)

- Ciosy bez przerwy dłuższej niż półtorej minuty to jedno zajście. Każdy świadek decyduje raz, według odwagi, strachu, stosunku do ofiary, broni i tego, co już dziś widział:
  - odsuwa się na 4–6 metrów i patrzy albo nagrywa,
  - ucieka, gdy się boi,
  - biegnie po kogoś z kadry i mówi, co się dzieje (najwyżej dwie osoby),
  - staje w obronie przyjaciela,
  - chwyta napastnika od tyłu, gdy jest naprawdę odważny.
- **Kadra** przerywa bicie także wtedy, gdy ofiara nie oddaje. Za pierwszym razem sprawa trafia do dziekana. Za drugim razem, przy broni albo gdy ktoś bije dalej, pracownik dzwoni na policję.
- **Telefon na policję**: świadek dzwoni, gdy widzi broń, drugie bicie tej samej osoby tego dnia, pięć ciosów z rzędu albo nieprzytomną ofiarę.
- **Chwyt**: jedna osoba trzyma z tyłu, druga pomaga powalić na ziemię. Bardzo odważny powala sam. Może się nie udać. Ty wyrywasz się [Spacją]; im więcej osób trzyma, tym trudniej. Upuszczasz to, co masz w ręku.
- **Policja przy pobiciu** nie zamyka budynku. Pyta, kto to zrobił, a gdy na miejscu nikt nie wie, szuka świadka. Pierwszy raz to mandat 500 zł i dziekan. Drugi raz tego dnia albo broń to zatrzymanie. Kto się ukrywa, dostaje mandat do portierni.
- **Ofiara**, którą boli, idzie do pielęgniarki i mówi, co się stało. Kto się bardzo boi, mówi, że spadł ze schodów. Pielęgniarka opatruje i dzwoni do dziekana, więc dziekan dowiaduje się o pobiciu, nawet gdy nikt inny tego nie zgłosił.

## Walka i wypadki (`src/bron.js`, `src/cialo.js`, `src/sledztwo.js`)

- Obrażenia: pięść 12 (w biegu 18), młotek 46, nóż 58; od tyłu 1,5 raza więcej. Proca 13, wiatrówka 17, w głowę 2,1 raza więcej. Każdy ma 100 punktów zdrowia.
- Pięści i pociski nie zabijają, tylko ogłuszają. Broni palnej nie ma.
- Upadek boli od 5,5 m/s. Krzaki go łagodzą.
- Meble przewraca prawdziwa siła i środek ciężkości, a przewrócony regał może pociągnąć następny. Kogo regał przewróci, na tego potem spada i dociska go ciężarem. Skutek zależy od siły: ogłuszenie, ciężki wypadek albo śmierć. Żyrandol wisi na linie, którą da się przeciąć nożem.
- Gdy stracisz przytomność, budzisz się w holu 25 minut później.
- **Upadek przy ścianie**: kto mdleje albo dostał słabo, pada tam, gdzie się zmieści, zwykle wzdłuż ściany. Mocny cios rzuca go na ścianę. Ręce, stopy i tułów leżącego nie wchodzą w mur, meble ani drzwi.

## Ciężki wypadek (`src/sledztwo.js`, `src/karetka.js`)

- Ciężko ranny leży, aż zabierze go karetka. Sam nie wstanie, a pielęgniarka zostaje przy nim do przyjazdu lekarza.
- Nikt o nim nie wie, dopóki ktoś go nie znajdzie. Wtedy ktoś dzwoni pod 112. Kogo nikt nie znalazł za dnia, tego znajduje nocny stróż.
- Karetka zabiera go żywego do szpitala. Następny dzień też tam spędza, a policja sprawdza sprawę jak każdą inną.

## Trucizny (`src/sledztwo.js`)

Cztery zmyślone fiolki z laboratorium: Sesjonal (sen), Bigosol (toaleta), Zwrotka (wymioty) i Ostatni Termin (śmierć). Można je wsypać do kubka, zupy, dzbanka albo kawy.
Działają też na ciebie. Kto zobaczy wsypywanie, wylewa kubek.

## Złoczyńca (`src/sledztwo.js`)

- Losowa osoba z grona studentów, wykładowców i doktorantów. Ma dwa cele: osoby, których najbardziej nie znosi.
- Próbuje najwyżej raz dziennie, między 9:12 a 15:36, gdy ona i ofiara mają wolne. Sposoby: spotkanie na dachu (nie w deszczu), regał w archiwum albo trucizna w kubku, gdy widzi, że ofiara idzie do bufetu.
- Na spotkanie zaprasza liścikiem. Musi go sam podrzucić, więc wcześniej przechodzi tuż obok ofiary.
- Czeka, aż nikt nie patrzy. Gdy jesteś blisko, udaje, że pisze na telefonie, a po chwili rezygnuje.
- Zostawia ślady: guzik, włos, liścik, kartę biblioteczną i odcisk buta.

## Policja i karetki (`src/sledztwo.js`, `src/przesluchanie.js`, `src/karetka.js`)

- **Przemoc na oczach policjanta** (`src/sluzby.js`): przerywa bójkę. Pierwszy raz to pouczenie, a dla gracza mandat 500 zł do zapłaty w portierni; drugi raz tego samego dnia albo zepchnięcie kogoś z wysokości to zatrzymanie. Przesłuchujący zostaje przy stole, dopóki drugi policjant może się tym zająć.
- Gdy policja jedzie albo trwa alarm, złoczyńca porzuca plan na ten czas.
- Kto znajdzie ciało, dzwoni pod 112 albo biegnie do portiera. Policja idzie na miejsce, ogląda je i zajmuje pokój doktorantów na 1. piętrze.
- **Zamknięty budynek**: od przyjazdu policji do wyniku nikt nie wychodzi do domu, a bufet jest zamknięty.
- **Zacięte drzwi** nie zatrzymują służb: strażak otwiera zamek w 10 sekund, policjant i ratownik w 40.
- Gdy policja kogoś zatrzyma albo ktoś zginie, mówi o tym dziekanatowi przez telefon.
- **Przesłuchania** są pojedyncze, a reszta wezwanych czeka na korytarzu. Wezwanie dostaje znalazca, kto sam się zgłosi, i kogo wskażą inni, także w trakcie. Prowadzący przychodzi po zajęciach. Czekający może wyjść do toalety i wraca.
- Świadek mówi, co widział, kto jeszcze tam był i, gdy go wskazano, gdzie był i kto to potwierdzi. Odpowiada z własnej pamięci. Złoczyńca nie kłamie, tylko unika odpowiedzi. Tak samo zachowuje się co szósta niewinna osoba, więc samo unikanie nikogo nie zdradza.
- **Ty** dostajesz wezwanie dopiero wtedy, gdy ktoś cię wskaże albo gdy zgłosisz się u policjanta [E]. Drugi policjant szuka cię, jeżeli nie przychodzisz. Po czwartym wezwaniu rezygnuje, ale to cię obciąża.
- Pytania do ciebie: gdzie byłeś, kto to potwierdzi, kogo widziałeś i kto to zrobił. Twoje alibi policjant sprawdza u wskazanej osoby i u tego, kto tam pracuje, na przykład u pani Halinki w bufecie.
- **Wynik** jest po przesłuchaniu wszystkich. Od sumy 0,95 jest zatrzymanie, a ciebie można zatrzymać tylko wtedy, gdy obciąża cię więcej niż jeden świadek.

| Co obciąża | Ile |
|---|---|
| wskazanie przez świadka, który widział czyn | do 1,2 |
| obecność na miejscu zdarzenia | 0,2 za pierwszego świadka i po 0,1 za dwóch następnych |
| świadek przeczy alibi; nikt go nie potwierdza | 0,5; 0,25 |
| odmowa odpowiedzi, niestawienie się | 0,3 |
| odciski na narzędziu (bez rękawiczek), kłamstwo o nich | 0,55; 0,5 |
| narzędzie w kieszeni kurtki | 0,75 |
| rzecz tej osoby na miejscu: guzik; karta biblioteczna | 0,45; 0,55 |
| podkładanie śladów, gdy właściciel widział, kto grzebał w jego kurtce | 0,45 |
| zdjęcie z miejsca zdarzenia; zdjęcie z chwili czynu | 0,4; 1,1 |
| potwierdzone alibi; pewne alibi ze zdjęcia; słabe | −0,4; −0,6; najwyżej −0,2 |

- **Zdjęcia jako dowód** (`src/dowody.js`): pokaż je policjantowi [E] albo w trakcie swojego przesłuchania. Liczy się dzień sprawy i godzina: na miejscu zdarzenia od 7 minut przed do minuty po, gdzie indziej do 2,5 minuty w obie strony. Osoby ze zdjęcia z miejsca dostają wezwanie, a zdjęcie z innego miejsca daje im alibi. Policja zapamięta też, że to ty stałeś tam z telefonem.
- Alibi ze zdjęcia jest pewne tylko wtedy, gdy z tamtego miejsca nie dało się dobiec na czas. Zdjęcie czynu liczy się tylko w sprawie tej samej ofiary.
- **Zeznania**: obciąża tylko to, co dotyczy sprawy. Inne wspomnienia świadka zostają w protokole.
- **Fałszywy trop**: z cudzej kurtki w szatni można urwać guzik albo wziąć kartę biblioteczną i podłożyć je z plecaka [Tab]. Policja zbiera to, co leży do 5 m od miejsca zdarzenia, i wzywa właściciela. Gdy właściciel widział, kto grzebał w jego kurtce, podejrzenie przechodzi na tę osobę. Kto widział samo podkładanie, powie o tym na przesłuchaniu.
- Menu deweloperskie pokazuje protokół przesłuchań na żywo w osobnym okienku, razem z listą czekających i bieżącym obciążeniem.
- Niewinna zatrzymana osoba wraca następnego dnia. Złoczyńca nie.
- Radiowóz i karetki są na miejscu 5–10 minut (czasu gry) po wezwaniu, każde losowane osobno.
- Po każdą ofiarę przyjeżdża osobna karetka z lekarzem i dwojgiem ratowników; naraz stoją najwyżej cztery.

## Naprawy i sprzątanie (`src/naprawy.js`)

- **Pan Henryk** podnosi przewrócone meble, wstawia nowe w miejsce rozbitych i nadpalonych, szyby i drzwi, muruje dziury, kładzie tynk i nowe dywany, wiesza tablice i zasypuje dołki. Po nowe rzeczy najpierw idzie do warsztatu.
- **Pani Danuta** zamiata gruz, odstawia krzesła i wietrzy po pożarze; gdy dym zejdzie, zamyka okna. Gdy jednego z nich nie ma, drugie robi wszystko.
- **Skąd wiedzą**: sami to zobaczyli (wyłamane drzwi widać z korytarza), zadzwonił nauczyciel albo ktoś z obsługi, albo strażacy powiedzieli, gdzie się paliło. Student mówi o szkodzie temu z kadry, kogo spotka.
- **Kiedy nie wchodzą**: w sali trwają albo za cztery minuty zaczynają się zajęcia, pali się, leży tam ktoś ranny albo zmarły, albo pracuje policja.
- **Czas**: od 8 sekund za krzesło, 40 za regał, 90 za szybę, 2 minuty za drzwi, do 4 minut za dużą dziurę w murze. Zwykła sala jest cała po około pół godzinie.

## Ogień, woda i alarm (`src/zniszczenia.js`, `src/woda.js`, `src/alarm.js`)

- **Dym** (`src/dym.js`) zbiera się pod sufitem i schodzi coraz niżej. Przez zamknięte drzwi sączy się tylko szparami, więc w zamkniętej sali zostaje zawsze co najmniej piąta część. Znika całkiem dopiero po wywietrzeniu: otwartym oknem, wybitą szybą, dziurą w murze albo drzwiami na dwór. Otwarte drzwi przepuszczają go dopiero, gdy zejdzie poniżej nadproża, a klatka schodowa ciągnie go w górę.
- **Dywany** (`src/dywany.js`) palą się polami po ok. 75 cm, nisko i powoli, i przenoszą ogień na meble. Dla służb pole liczy się za jedną trzecią mebla.
- **Okna** otwierają się do środka razem z ramą. Przez otwarte przelatują rzucone rzeczy.
- Palą się drewniane meble, kurtki i rośliny; ogień przechodzi na sąsiednie. Po 11 s sam włącza się alarm. Gaśnica wisi na korytarzu, a za ugaszenie jest +10.
- **Gaśnica się kończy**: jedna starcza na niecałe 40% płonącej sali z ławkami. Ile zostało, widać obok nazwy narzędzia. Rano wszystkie są pełne.
- **Pożar w czasie rzeczywistym**: mebel rozpala się ok. pół minuty, pali się kilka minut, a ogień pomału przechodzi na sąsiednie. Po 5 minutach płonie cała sala.
- **Straż pożarna** (`src/straz.js`) staje przed bramą 5 minut gry po telefonie. Dzwoni portier, a gdy go nie ma, ktoś inny. Czworo strażaków z gaśnicami gasi po kolei najbliższe ognie. Gdy ogień zgasł przed ich przyjazdem, sprawdzają miejsce i odjeżdżają.
- **Wyważanie drzwi**: o uwięzionych strażacy wiedzą z tego, co sami usłyszeli albo co im ktoś powie. Dwoje z nich wyważa drzwi w około osiem sekund; drzwi zostają zniszczone, ale nie obciąża to twojego rachunku.
- Zatkany zlew napełnia się i przelewa. Woda płynie po podłodze, przez otwarte drzwi i schodami w dół, a biegnący się na niej ślizga.
- **Alarm** (`src/alarm.js`): wszyscy wychodzą na boisko, każda grupa zajęciowa w swoje miejsce. Pracownik, który zobaczy ogień, biegnie do przycisku. We wtorek jest próbny, chyba że na wydziale trwa śledztwo.
- **Lista na zbiórce**: grupę liczy prowadzący, a bez niego starosta. Kogo brakuje, tego obsługa szuka w całym budynku i otwiera mu drzwi.
- Powrót następuje, gdy nic się nie pali, doszło 88% osób i nikogo nie brakuje; na brakujących czeka się najdłużej cztery minuty.
- **Mały ogień** (`src/sluzby.js`): do czterech płonących rzeczy gaszą pracownicy gaśnicami ze ściany. Wycofują się, gdy ognia jest więcej niż pięć albo skończy się proszek, a po alarmie odnoszą gaśnice.

## Nowy dzień i zapis (`src/gra.js`, `src/stan.js`, `src/szkody.js`)

- Rano wszyscy przychodzą od nowa: bójki, kolejki i rozmowy z wczoraj znikają, krany są zakręcone, podłogi suche, zamki czyste, kieszenie i kurtki świeże.
- Zapisują się: dzień, kto nie żyje i kto jest zatrzymany, złoczyńca i jego cele, relacje, poznane sekrety, ślady, notatki, oceny, zachowanie, pieniądze, dług, narzędzia, fiolki, guma i plecak.
- Zniszczenia też się zapisują: dym, dywany, otwarte okna, szyby, drzwi, szyldy, rozbite, przewrócone, przypalone i przestawione meble, dziury w murze, dołki w trawniku i gruz. Czego nie zdążono naprawić jednego dnia, to czeka na następny.
- Gdy w przeglądarce brakuje miejsca, najpierw nie zapisuje się gruz, a potem zniszczenia; reszta zapisu zostaje.
