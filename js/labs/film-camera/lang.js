// Język kamery filmowej, studia filmowego i playera filmów (strony z własnym polskim, <html data-own-pl>):
// T(pl, en), translateDom() — z js/labs/building-materials/lang.js; tk(tekst) — nazwy z kitów filmu (js/render/film/,
// js/labs/film-camera/cast.js — pisane po polsku, jak na poligonie, żeby kopie dało się łączyć) po angielsku;
// weatherName(id, w) — pogoda SkyKit po polsku (z lang.js materiałów budowlanych).
import { EN } from '../building-materials/lang.js';
export { T, EN, LOC, num, translateDom, weatherName } from '../building-materials/lang.js';

const KIT = {
  // RigKit (js/render/film/rigs.js): ujęcia
  'Wolna (orbita)': 'Free (orbit)', 'Statyw': 'Tripod', 'Wózek (dolly)': 'Dolly', 'Kran (wysięgnik)': 'Crane (jib)', 'Dron': 'Drone',
  'Z ręki': 'Handheld', 'Z auta obok': 'Tracking car', 'Na masce': 'On the bonnet', 'Po ścieżce (dron, steadicam)': 'Along a path (drone, steadicam)',
  'Oczy kierowcy': "Driver's eyes",
  'Kamera do rozglądania się: przeciągnij — obrót wokół auta, kółko — odległość. Bez ruchu własnego.': 'A camera for looking around: drag — rotate around the car, wheel — distance. No motion of its own.',
  'Kamera na statywie przy drodze. Z panoramą obraca się za autem (głowica płynna), bez niej auto przejeżdża przez nieruchomy kadr.': 'A camera on a tripod by the road. With panning it turns after the car (a fluid head); without it the car drives through a still frame.',
  'Wózek na szynach równoległych do drogi: rusza, gdy auto się zbliża, i jedzie za nim do końca toru.': 'A dolly on rails parallel to the road: it starts when the car comes close and follows it to the end of the track.',
  'Kamera na końcu wysięgnika: gdy auto przejeżdża, ramię podnosi się od drogi wysoko w górę.': 'A camera at the end of a jib arm: as the car drives past, the arm rises from the road high up.',
  'Dron leci za autem i nad nim, powoli okrążając je w bok; patrzy przed maskę.': 'A drone flies behind and above the car, slowly circling it sideways; it looks ahead of the bonnet.',
  'Operator stoi przy drodze z kamerą na ramieniu i odwraca się za autem; obraz lekko pływa i drży.': 'An operator stands by the road with the camera on the shoulder and turns after the car; the picture floats and shakes a little.',
  'Kamera na drugim aucie jadącym równo obok (ujęcie „tracking”): tło ucieka, auto zostaje w kadrze.': 'A camera on a second car driving level alongside (a tracking shot): the background rushes by, the car stays in the frame.',
  'Kamera przykręcona do maski (przyssawka): patrzy przez przednią szybę na kierowcę (albo na pasażera, gdy stoi po jego stronie, x < 0) albo przed auto. Rusza się razem z nadwoziem.': 'A camera fixed to the bonnet (a suction mount): it looks through the windscreen at the driver (or at the passenger when it stands on their side, x < 0) or ahead of the car. It moves with the body.',
  'Kamera leci po ścieżce przez punkty (krzywa Catmulla–Roma mierzona długością łuku): postęp 0…1 to miejsce na ścieżce — w studiu domyślnie od początku do końca ujęcia albo z klatek kluczowych. Punkty w świecie albo względem auta (x — w lewo od auta, y — w górę, z — do przodu).': 'The camera flies along a path through points (a Catmull–Rom curve measured by arc length): progress 0…1 is the place on the path — in the studio by default from the start to the end of the shot, or from keyframes. Points in the world or relative to the car (x — left of the car, y — up, z — forward).',
  'Z miejsca kierowcy: przed nami deska, kierownica i droga przez szybę. Rusza się razem z nadwoziem.': "From the driver's seat: the dashboard, the steering wheel and the road through the windscreen ahead. It moves with the body.",
  // RigKit: parametry ujęć
  'Od osi drogi': 'From the road axis', 'Wysokość': 'Height', 'Miejsce przy drodze': 'Place along the road', 'Panorama za autem': 'Pan after the car',
  'Środek toru': 'Track centre', 'Długość toru': 'Track length', 'Miejsce': 'Place', 'Długość ramienia': 'Arm length', 'Kolumna': 'Column',
  'Wysokość lotu': 'Flight height', 'Odległość': 'Distance', 'Okrążanie': 'Circling', 'Kierunek na starcie': 'Start bearing', 'Drżenie': 'Shake',
  'Tempo drżenia': 'Shake rate', 'Odstęp w bok': 'Side offset', 'Przed / za autem': 'Ahead of / behind the car', 'Celowanie przed środek': 'Aim ahead of the centre',
  'Na kierowcę': 'At the driver', 'W bok od środka': 'Sideways from the centre', 'Wzdłuż maski': 'Along the bonnet', 'Postęp na ścieżce': 'Progress on the path',
  'Względem auta': 'Relative to the car', 'Patrz na auto': 'Look at the car', 'Spojrzenie w bok': 'Look sideways', 'W dół': 'Down',
  // LensKit (js/render/film/lens.js), RecordKit (record.js)
  'Pełna klatka (VistaVision)': 'Full frame (VistaVision)', 'Mikro 4/3': 'Micro 4/3',
  '2,39 : 1 (anamorfik, kino)': '2.39 : 1 (anamorphic, cinema)', '1,85 : 1 (kino, płaski)': '1.85 : 1 (cinema, flat)', '16 : 9 (telewizja)': '16 : 9 (television)', '4 : 3 (stare kino)': '4 : 3 (old cinema)',
  '8 Mb/s (lekki)': '8 Mb/s (light)', '32 Mb/s (wysoka jakość)': '32 Mb/s (high quality)', '64 Mb/s (prawie bez strat)': '64 Mb/s (nearly lossless)',
  // AnimKit (anim.js), EditKit (edit.js)
  'Łagodnie (przystanki)': 'Smooth (stops)', 'Płynnie przez klucze': 'Flowing through keys', 'Liniowo': 'Linear', 'Skokowo': 'Stepped',
  'Cięcie': 'Cut', 'Przenikanie': 'Dissolve', 'Z czerni': 'Fade in', 'Do czerni': 'Fade out',
  'Tytuł (środek, duży)': 'Title (centre, large)', 'Napis dialogowy (na dole)': 'Subtitle (bottom)', 'Podpis miejsca (w rogu)': 'Place caption (corner)', 'Napisy (środek, małe)': 'Credits (centre, small)',
  'Dialog': 'Dialogue', 'Silnik Poloneza': "The Polonez's engine", 'Wiatr': 'Wind', 'Trąba': 'Tornado',
  // plan „studio” (kamery, prowadzący, spojrzenia)
  'Kamera 1: cały stół': 'Camera 1: the whole table', 'Kamera 2: prowadzący A': 'Camera 2: host A', 'Kamera 3: prowadzący B': 'Camera 3: host B', 'Kamera 4: na wózku': 'Camera 4: on the dolly',
  'Kamera studia na statywie, na wprost stołu: obaj prowadzący i ekran za nimi.': 'A studio camera on a tripod, straight at the table: both hosts and the screen behind them.',
  'Zbliżenie prowadzącego w lewym fotelu.': 'A close-up of the host in the left chair.', 'Zbliżenie prowadzącego w prawym fotelu.': 'A close-up of the host in the right chair.',
  'Kamera na torze przed stołem: miejsce na torze z kluczy to przejazd, a kamera cały czas celuje w środek stołu.': 'A camera on a track in front of the table: keys on the track position make a move, and the camera keeps aiming at the middle of the table.',
  'Obrót w bok': 'Pan', 'Obrót w górę': 'Tilt up', 'Miejsce na torze': 'Position on the track',
  'Kamera ruchoma': 'Moving camera', 'Kamera na kranie albo w ręce operatora: miejsce w studiu z suwaków, a ruch z ich kluczy. Cały czas celuje w wybrany cel; obrót przesuwa go w kadrze, drżenie daje ujęcie z ręki.': 'A camera on a crane or in the operator\'s hands: its place in the studio from the sliders, its motion from their keys. It keeps aiming at the chosen target; pan and tilt shift the target in the frame, shake makes it handheld.',
  'W bok': 'Sideways', 'W głąb': 'Depth', 'Celuje w': 'Aims at', 'Przechylenie': 'Roll', 'Ekran': 'Screen', 'Stół': 'Table', 'Gołąb': 'Pigeon', 'Kartka': 'Sheet', 'Prowadzący, cała postać': 'Host, full figure',
  'Na gołębia': 'At the pigeon', 'Na kartkę': 'At the sheet', 'W fotelu': 'In the chair', 'Przy ekranie': 'By the screen', 'Obok stołu': 'Beside the table', 'Przed stołem': 'In front of the table',
  'Stoi': 'Stands', 'Dziobie': 'Pecks', 'Idzie do': 'Walks to', 'Leci do': 'Flies to', 'Nie ma go': 'Is away', 'Stół, środek': 'Table, middle', 'Stół, z lewej': 'Table, left', 'Stół, z prawej': 'Table, right', 'Na ekranie': 'On the screen', 'Na oparciu fotela B': 'On the back of chair B', 'Na głowie prowadzącego A': 'On host A\'s head', 'Na ramieniu prowadzącego A': 'On host A\'s shoulder', 'Poza kadrem': 'Out of the frame',
  'Gołąb w studiu (Claude, odcinek 1)': 'A pigeon in the studio (Claude, episode 1, in Polish)',
  'Droga (Polonez, trąba)': 'Road (Polonez, tornado)', 'Studio filmowe (stół, ekran)': 'Film studio (table, screen)', 'Prowadzący A': 'Host A', 'Prowadzący B': 'Host B',
  'W kamerę': 'At the camera', 'Na rozmówcę': 'At the other host', 'Na ekran': 'At the screen', 'Na stół': 'At the table',
  'Próba kamery (Claude w studiu)': 'Camera test (Claude in the studio, in Polish)',
  'Kierowca': 'Driver', 'Pasażer': 'Passenger', 'Auto': 'Car',
  'Spokojnie': 'Calm', 'Uśmiech': 'Smile', 'Zaskoczenie': 'Surprise', 'Strach': 'Fear', 'Złość': 'Anger', 'Smutek': 'Sadness',
  'Prosto drogą (w kółko)': 'Straight along the road (round and round)', 'Zawracanie na drodze': 'A U-turn on the road', 'Własna trasa (punkty)': 'Own route (points)',
  'Ogniskowa': 'Focal length', 'Ostrość': 'Focus', 'Przysłona': 'Aperture', 'Ekspozycja': 'Exposure', 'Temperatura': 'Temperature', 'Odcień': 'Tint', 'Kontrast': 'Contrast', 'Nasycenie': 'Saturation',
  'Łowcy burz (cały film)': 'Storm Hunters (the whole film)', 'Łowcy burz — próba': 'Storm Hunters — a test', 'Zawracanie (animacja)': 'U-turn (animation)', 'Rozmowa w Polonezie (obsada, dialog)': 'A talk in the Polonez (cast, dialogue)',
  // ScriptKit (script.js): plany
  'Detal (ECU)': 'Extreme close-up (ECU)', 'Zbliżenie (CU)': 'Close-up (CU)', 'Bliski średni (MCU)': 'Medium close-up (MCU)', 'Średni (MS)': 'Medium shot (MS)',
  'Amerykański (MLS)': 'Medium long shot (MLS)', 'Ogólny (WS)': 'Wide shot (WS)', 'Bardzo ogólny (EWS)': 'Extreme wide shot (EWS)',
  // obsada (js/labs/film-camera/cast.js)
  'Bardzo jasna': 'Very fair', 'Jasna': 'Fair', 'Średnia': 'Medium', 'Oliwkowa': 'Olive', 'Brązowa': 'Brown', 'Ciemna': 'Dark',
  'Czarne': 'Black', 'Ciemnobrązowe': 'Dark brown', 'Brązowe': 'Brown', 'Rude': 'Red', 'Blond': 'Blond', 'Siwe': 'Grey',
  // lakiery Poloneza (RoadKit js/models/road/cars/polonez.js)
  'Czerwony': 'Red', 'Kość słoniowa': 'Ivory', 'Niebieski': 'Blue', 'Zielony': 'Green', 'Brąz': 'Brown', 'Srebrny': 'Silver',
  'Granatowy': 'Navy', 'Grafitowy': 'Graphite', 'Rdzawy': 'Rust', 'Piaskowy': 'Sand', 'Biały': 'White', 'Zniszczony': 'Worn out',
};
export const tk = (s) => (EN && typeof s === 'string' && Object.hasOwn(KIT, s) ? KIT[s] : s);


// komunikaty kitów filmu pokazywane w oknach (uwagi scenariusza ScriptKit, błędy nagrywania RecordKit) — po angielsku
const MSG = [
  [/^Ujęcie (\d+): nie znam „(.*)” — (\S+)$/, 'Shot $1: unknown “$2” — $3'],
  [/^Ujęcie (\d+): ruch „kran w górę” wymaga urządzenia kran \(from: "crane"\)$/, 'Shot $1: the “crane up” move needs the crane rig (from: "crane")'],
  [/^(\d+) ujęć, ([\d.]+) s; (\d+) do samokadrowania, (\d+) kwestii, (\d+) napisów\.$/, '$1 shots, $2 s; $3 to self-frame, $4 lines, $5 titles.'],
  [/^(\d+) ujęć, ([\d.]+) s; (\d+) kwestii, (\d+) slajdów, (\d+) napisów\.$/, '$1 shots, $2 s; $3 lines, $4 slides, $5 titles.'],
  [/^compileScript: scenariusz to obiekt JSON .*$/, 'compileScript: a screenplay is a JSON object (see docs/labs/film-studio.md, “Screenplay”)'],
  [/^Ujęcie (\d+): długość (\S+) s poza zakresem (\S+) s — (\S+) s$/, 'Shot $1: length $2 s outside $3 s — $4 s'],
  [/^compileScript: najwyżej (\d+) ujęć \(jest (\d+)\)$/, 'compileScript: at most $1 shots (there are $2)'],
  [/^compileScript: brak ujęć .*$/, 'compileScript: no shots (scenes[].shots[] or shots[])'],
  [/^Film z dźwiękiem może mieć najwyżej (\d+) min \(ten ma ([\d.]+) min\).*$/, 'A film with sound can be at most $1 min long (this one: $2 min) — shorten it or turn the sound off.'],
  [/^Nagrywanie już trwa\.$/, 'Recording is already in progress.'],
  [/^Ta przeglądarka nie ma WebCodecs.*$/, 'This browser has no WebCodecs (VideoEncoder) — recording works in Chrome, Edge, Firefox 130+.'],
  [/^Przeglądarka nie koduje obrazu (\d+) × (\d+) .*$/, 'The browser does not encode a $1 × $2 picture (H.264, VP9 or AV1) — try a smaller resolution.'],
  [/^Przeglądarka nie koduje dźwięku .*$/, 'The browser does not encode sound (AAC or Opus) — turn the sound off to record the picture alone.'],
  [/^Ta przeglądarka nie ma IndexedDB$/, 'This browser has no IndexedDB'],
];
export function kitMsg(m) {
  if (!EN || typeof m !== 'string') return m;
  for (const [rx, en] of MSG) if (rx.test(m)) return m.replace(rx, en);
  return m;
}
