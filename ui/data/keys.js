// Klawiszologia — skróty klawiszowe każdej strony (Pomoc → Klawiszologia, ui/shell/menubar.js wczytuje ten moduł przy
// otwarciu okna). Strona — jak w ui/data/versions.js ("labs/look.html", "editor/index.html"); sekcja — { title, keys },
// klawisz — [klawisz, tekst EN, tekst PL] (klawisz napisem albo [EN, PL]). player: true — klawisze gracza z ustawień
// (js/core/settings.js: KEY_ACTIONS i settings.keys — to, co gracz sam przypisał). Nowy skrót w kodzie strony = wpis tu.
// keysFor(strona, język) → [{ title, rows: [[klawisz, tekst]] }] (pusta lista — strona nie ma skrótów)
import { KEY_ACTIONS, keyName, createSettings } from '../../js/core/settings.js';

const SPACE = ['Space', 'Spacja'];
const H = ['H', 'Hide / show the windows', 'Chowa i pokazuje okna'];
const FLY = (where = ['Free flight', 'Swobodny lot']) => ({ title: where, keys: [
  ['W / A / S / D', 'Move forward, left, back, right', 'Naprzód, w lewo, wstecz, w prawo'],
  ['Q / E', 'Down / up', 'W dół / w górę'],
  ['Shift', 'Faster (held)', 'Szybciej (przytrzymany)'],
] });

export const PAGES = {
  'index.html': [{ title: ['Globe', 'Glob'], keys: [
    [['Drag', 'Przeciągnij'], 'Turn the planet; at a model — look around', 'Obrót planety; przy modelu — rozglądanie się'],
    [['Wheel, two fingers', 'Kółko, dwa palce'], 'Closer / farther; near a model flies to it, at the model goes in', 'Bliżej / dalej; blisko modelu podlatuje do niego, przy modelu — wejście'],
    [['Click', 'Kliknięcie'], 'A model or a name: fly closer', 'Model albo nazwa: podlot'],
    ['Enter', 'Go into the chosen lab or scene', 'Wejście do wybranego laboratorium albo sceny'],
    ['Esc', 'Back to orbit', 'Z powrotem na orbitę'],
  ] }],
  'editor/index.html': [
    { title: ['Editing', 'Edycja'], keys: [
      ['P', 'Play (▶ Play)', 'Graj (▶ Graj)'],
      ['W / E / R', 'Move, rotate, scale (the handle)', 'Przesuń, obróć, skaluj (uchwyt)'],
      ['F', 'Frame the selected object', 'Pokaż wybrany obiekt'],
      ['Delete, Backspace', 'Remove the selected object', 'Usuń wybrany obiekt'],
      ['Ctrl+D', 'Duplicate', 'Powiel'],
      ['Ctrl+Z', 'Undo', 'Cofnij'],
      ['Ctrl+Y, Ctrl+Shift+Z', 'Redo', 'Ponów'],
      ['Esc', 'Select the environment', 'Wybierz środowisko'],
      H,
    ] },
    { title: ['Placing base modules', 'Stawianie modułów bazy'], keys: [
      ['R', 'Turn the module by 45°', 'Obróć moduł o 45°'],
      [['Esc, right click', 'Esc, prawy przycisk'], 'Stop placing', 'Koniec stawiania'],
    ] },
    { title: ['API console', 'Konsola API'], keys: [['Ctrl+Enter', 'Run the commands', 'Wykonaj polecenia']] },
    { title: ['▶ Play', '▶ Graj'], player: true, keys: [
      ['1 … 9, 0', 'The player\'s actions in order, 0 — the tenth (listed in the status line)', 'Akcje gracza po kolei, 0 — dziesiąta (lista w linii stanu)'],
      ['Esc', 'Stop (unless the game UI takes it: pause, a window, a dialogue)', 'Zatrzymaj (chyba że weźmie go UI gry: pauza, okno, dialog)'],
      ['F5', 'Quick save (unless the scene turned the keys off)', 'Szybki zapis (chyba że scena wyłączyła klawisze)'],
      ['F9', 'Quick load', 'Szybkie wczytanie'],
    ] },
    { title: ['▶ Play — building site', '▶ Graj — plac budowy'], player: true, keys: [
      ['1 … 8', 'Tool: brick, board, floor tile, plaster, smooth, sandpaper, paint, remove', 'Narzędzie: cegła, deska, posadzka, tynk, wygładzanie, papier ścierny, farba, usuń'],
      ['R', 'Rotate the element 90°', 'Obrót elementu o 90°'],
      ['F', 'Board on edge', 'Deska na sztorc'],
      [['Left mouse button', 'Lewy przycisk myszy'], 'Place the element · drag over a wall to work with the tool', 'Postaw element · przeciąganie po murze — praca narzędziem'],
    ] },
    { title: ['▶ Play — the tornado you steer', '▶ Graj — trąba gracza'], player: true, keys: [
      ['W A S D', 'Move the tornado (relative to the camera)', 'Ruch trąby (względem kamery)'],
      [['Left mouse button', 'Lewy przycisk myszy'], 'Throw the heaviest carried thing at the target under the cursor', 'Rzut najcięższą niesioną rzeczą w cel pod kursorem'],
    ] },
  ],
  'labs/look.html': [{ title: ['Look lab', 'Laboratorium wyglądu'], keys: [['F', 'Fire a salvo', 'Salwa'], H] }],
  'labs/water.html': [{ title: ['Water lab', 'Laboratorium wody'], keys: [H] }],
  'labs/land.html': [
    { title: ['Land lab', 'Laboratorium lądu'], keys: [H] },
    FLY(),
    { title: ['Sailing (a ship on the water)', 'Żegluga (okręt na wodzie)'], keys: [
      ['W / S', 'Throttle a step up / down', 'Gaz o stopień w górę / w dół'],
      ['A / D', 'Rudder left / right (held)', 'Ster w lewo / w prawo (przytrzymany)'],
    ] },
  ],
  'labs/skin.html': [{ title: ['Body surface lab', 'Laboratorium powierzchni ciała'], keys: [
    [['Shift + drag, right drag', 'Shift + przeciąganie, prawy przycisk'], 'Spin the shape (with momentum — the fur lags and swings back)', 'Kręci bryłą (z rozpędem — sierść zostaje w tyle i dobija)'],
  ] }],
  'labs/plants.html': [{ title: ['Plants lab', 'Laboratorium roślin'], keys: [H] }, FLY(['Landscape', 'Krajobraz'])],
  'labs/structures.html': [
    { title: ['Structures lab', 'Laboratorium budowli'], keys: [H] },
    { title: ['Junkyard machines', 'Maszyny złomowiska'], keys: [['R / F', 'Tilt the crucible (held)', 'Przechyl tygiel (przytrzymany)']] },
  ],
  'labs/transform.html': [{ title: ['Transformer', 'Transformator'], keys: [H] }],
  'labs/caves.html': [FLY(['Inside the cave', 'W jaskini'])],
  'labs/gear.html': [FLY(['Camera', 'Kamera'])],
  'labs/vehicles-water.html': [
    { title: ['Vehicle lab · water', 'Laboratorium pojazdów · woda'], keys: [['F', 'Frame the ship', 'Pokaż okręt'], H] },
    { title: ['Marine robots', 'Roboty morskie'], keys: [
      ['W / A / S / D', 'Steer', 'Sterowanie'],
      ['Q / E', 'Dive / rise (the diver)', 'Zanurzenie / wynurzenie (nurek)'],
    ] },
  ],
  'labs/vehicles-land.html': [
    { title: ['Driving', 'Jazda'], keys: [
      ['W / S', 'Throttle / back (switches the auto drive off)', 'Gaz / wstecz (wyłącza jazdę samą)'],
      ['A / D', 'Steer left / right', 'Skręt w lewo / w prawo'],
    ] },
    { title: ['Landing a spaceship', 'Lądowanie statku'], keys: [
      [SPACE, 'Lift engines', 'Silniki podnośne'],
      ['W / S', 'Main engine', 'Silnik główny'],
      ['A / D', 'Heading', 'Kurs'],
    ] },
    { title: ['Grapple loader (junkyard)', 'Przeładowarka (złomowisko)'], keys: [
      ['W / S', 'Drive forward / back', 'Jazda naprzód / wstecz'],
      ['A / D', 'Steer', 'Skręt'],
      [['← / →', '← / →'], 'Slew the crane', 'Obrót żurawia'],
      [['↑ / ↓', '↑ / ↓'], 'Boom up / down', 'Wysięgnik w górę / w dół'],
      ['F / R', 'Stick out / in', 'Ramię od siebie / do siebie'],
      [SPACE, 'Open / close the jaws', 'Otwórz / zamknij chwytak'],
    ] },
    { title: ['Refuse truck · dumping on a bank', 'Śmieciarka · wysyp na skarpie'], keys: [
      ['W / S', 'Drive forward / back', 'Jazda naprzód / wstecz'],
      ['A / D', 'Steer', 'Skręt'],
      [['↑ / ↓', '↑ / ↓'], 'Raise / lower the body', 'Podnieś / opuść skrzynię'],
      ['R / F', 'Open / close the tailgate', 'Otwórz / zamknij klapę'],
      ['E / Q', 'Ejector plate out / back', 'Płyta wypychająca do tyłu / z powrotem'],
    ] },
  ],
  'labs/surface.html': [
    { title: ['On the ground', 'Na gruncie'], keys: [
      ['W / ↑, S / ↓', 'Forward / back', 'Naprzód / wstecz'],
      ['A / ←, D / →', 'Turn left / right', 'Skręt w lewo / w prawo'],
      ['Shift', 'Faster (held)', 'Szybciej (przytrzymany)'],
    ] },
    { title: ['Building the base', 'Budowa bazy'], keys: [
      ['B', 'Build (the first module) / cancel', 'Buduj (pierwszy moduł) / przerwij'],
      ['R', 'Turn the module', 'Obróć moduł'],
      ['Esc', 'Cancel building', 'Przerwij budowę'],
      ['Delete', 'Remove the module under the pointer', 'Usuń moduł pod kursorem'],
    ] },
  ],
  'labs/items.html': [{ title: ['Items lab · Deformation', 'Laboratorium przedmiotów · Deformacja'], keys: [
    ['R', 'Start over (new barrels, presses up)', 'Od nowa (nowe beczki, prasy do góry)'],
    ['U', 'Lift the presses', 'Podnieś prasy'],
    ['W / A / S / D', 'Move the camera', 'Przesuwanie kamery'],
  ] }],
  'labs/streets.html': [{ title: ['Streets lab', 'Laboratorium ulic'], keys: [H] }],
  'labs/mechanics.html': [{ title: ['Mechanics lab', 'Laboratorium mechaniki'], keys: [['W / A / S / D', 'Move the camera', 'Przesuwanie kamery'], H] },
    { title: ['Mechanics lab · Workshop', 'Laboratorium mechaniki · Warsztat'], keys: [
      ['L', 'Connect the selected part to… (then click the other part)', 'Połącz wybraną część z… (potem kliknij drugą)'],
      ['R', 'Rotate the selected part 90°', 'Obróć wybraną część o 90°'],
      ['Del / Backspace', 'Delete the selected part', 'Usuń wybraną część'],
      ['Esc', 'Cancel connecting / inserting', 'Przerwij łączenie / wstawianie'],
    ] }],
  'labs/chemistry.html': [{ title: ['Chemistry lab', 'Laboratorium chemiczne'], keys: [
    ['W / A / S / D', 'Move the camera', 'Przesuwanie kamery'],
    ['Del / Backspace', 'Take the selected vessel away', 'Zabierz wybrane naczynie'],
    H,
  ] }],
  'labs/building-materials.html': [{ title: ['Building materials lab', 'Laboratorium materiałów budowlanych'], keys: [
    ['W / A / S / D', 'Move the camera', 'Przesuwanie kamery'],
    ['R', 'Rotate the element 90°', 'Obrót elementu o 90°'],
    ['F', 'Board on edge / flat', 'Deska na sztorc / płasko'],
    ['Del / Backspace', 'Remove', 'Usuń'],
    ['Esc', 'Pause / resume placing', 'Przerwij / wznów układanie'],
    H,
  ] }],
  'labs/blocks.html': [{ title: ['Blocks lab', 'Laboratorium bloków'], keys: [['Shift', 'While biting: the left button orbits (held)', 'Przy gryzieniu: lewy przycisk obraca widok (przytrzymany)']] }],
  'labs/city.html': [{ title: ['Drawing a footprint', 'Rysowanie obrysu'], keys: [
    ['Enter', 'Finish the footprint', 'Zakończ obrys'],
    ['Backspace', 'Remove the last point', 'Usuń ostatni punkt'],
    ['Esc', 'Cancel', 'Anuluj'],
  ] },
  { title: ['Destruction', 'Zniszczenie'], keys: [
    ['1 / 2 / 3', 'Tool: hit, throw, tornado', 'Narzędzie: uderzenie, rzut, trąba'],
    ['B', 'Rebuild', 'Odbuduj'],
  ] }],
  'labs/trees.html': [{ title: ['Editing the tree', 'Edycja drzewka'], keys: [
    ['Delete', 'Remove the selected node', 'Usuń wybrany węzeł'],
    ['Esc', 'Back to the select tool', 'Powrót do wybierania'],
  ] }],
  'labs/effects-land.html': [{ title: ['Effects lab · land', 'Laboratorium efektów · ląd'], keys: [[SPACE, 'Light the fire again', 'Rozpal ogień ponownie']] }],
  'labs/effects.html': [{ title: ['Effects lab', 'Laboratorium efektów'], keys: [[SPACE, 'Play the effect', 'Odtwórz efekt']] }],
  'labs/sound.html': [{ title: ['Music', 'Muzyka'], keys: [[SPACE, 'Play / pause', 'Graj / pauza']] }],
  'labs/sound-effects.html': [{ title: ['Sound effects', 'Efekty dźwiękowe'], keys: [[SPACE, 'Play the sound', 'Zagraj dźwięk']] }],
  'labs/sound-speech.html': [{ title: ['Speech', 'Mowa'], keys: [['Ctrl+Enter', 'Say the text', 'Powiedz tekst']] }],
  'labs/pixel.html': [
    { title: ['Pixel Studio', 'Pixel Studio'], keys: [[SPACE, 'Play / stop the animation', 'Odtwórz / zatrzymaj animację']] },
    { title: ['Draw mode', 'Tryb „Draw”'], keys: [
      ['B', 'Pencil', 'Ołówek'], ['E', 'Eraser', 'Gumka'], ['G', 'Fill', 'Wypełnienie'], ['L', 'Line', 'Linia'], ['R', 'Rectangle', 'Prostokąt'], ['I', 'Colour picker', 'Pipeta'],
      ['Ctrl+Z', 'Undo', 'Cofnij'], ['Ctrl+Shift+Z', 'Redo', 'Ponów'],
    ] },
  ],
  'labs/oak.html': [{ title: ['Oak from the simulation', 'Dąb z symulacji'], keys: [[['Drag', 'Przeciągnij'], 'Orbit the camera', 'Obrót kamery'], [['Wheel', 'Kółko'], 'Camera distance', 'Odległość kamery'], [['Space', 'Spacja'], 'Pause / resume', 'Pauza / wznów'], [['Left / Right', 'Strzałki ← →'], 'Time slower / faster', 'Czas wolniej / szybciej'], ['F', 'Full screen', 'Pełny ekran'], H] }],
  'labs/oak-beauty.html': [{ title: ['Our oak, beautified', 'Nasz dąb z upiększeniami'], keys: [[['Drag', 'Przeciągnij'], 'Orbit the camera', 'Obrót kamery'], [['Wheel', 'Kółko'], 'Camera distance (down to 12 cm)', 'Odległość kamery (do 12 cm)'], ['W A S D', 'Move the camera', 'Przesuwanie kamery'], ['Q / E', 'Camera up / down', 'Kamera w górę / w dół'], [['Space', 'Spacja'], 'Grow / pause', 'Rośnij / pauza'], [['Click (✂ Pick a branch on)', 'Kliknięcie (✂ Wskaż gałąź)'], 'Choose the place to cut', 'Wybór miejsca cięcia'], H] }],
  'labs/city-pigeon.html': [{ title: ['City pigeon from data', 'Gołąb miejski z danych'], keys: [[['Click the paving', 'Kliknij bruk'], 'Scatter crumbs there', 'Okruszki w tym miejscu'], [['Drag', 'Przeciągnij'], 'Orbit the camera', 'Obrót kamery'], [['Wheel', 'Kółko'], 'Camera distance', 'Odległość kamery'], ['1 – 9', 'Behaviours', 'Zachowania'], ['O', 'Scatter crumbs', 'Sypnij okruszki'], ['Z', 'Slow motion', 'Zwolnione tempo'], [['Space', 'Spacja'], 'Pause / resume', 'Pauza / wznów'], H] }],
  'labs/rocket.html': [{ title: ['Model rocket', 'Rakieta modelarska'], keys: [[['Drag', 'Przeciągnij'], 'Orbit the camera', 'Obrót kamery'], [['Wheel', 'Kółko'], 'Camera distance', 'Odległość kamery'], [['Space', 'Spacja'], 'Launch / reset', 'Start / od nowa']] }],
  'labs/sounding-rocket.html': [{ title: ['Sounding rocket', 'Rakieta sondażowa'], keys: [[['Drag', 'Przeciągnij'], 'Orbit the camera', 'Obrót kamery'], [['Wheel', 'Kółko'], 'Camera distance', 'Odległość kamery'], [['Space', 'Spacja'], 'Launch / reset', 'Start / od nowa']] }],
  'labs/orbital-rocket.html': [{ title: ['Orbital rocket', 'Rakieta orbitalna'], keys: [[['Drag', 'Przeciągnij'], 'Orbit the camera', 'Obrót kamery'], [['Wheel', 'Kółko'], 'Camera distance', 'Odległość kamery'], [['Space', 'Spacja'], 'Launch / reset', 'Start / od nowa']] }],
  'labs/fireworks.html': [{ title: ['Fireworks', 'Fajerwerki'], keys: [[['Drag', 'Przeciągnij'], 'Look around', 'Rozglądanie'], [['Wheel', 'Kółko'], 'Zoom', 'Zbliżenie'], [['Space', 'Spacja'], 'Launch', 'Odpalenie']] }, { title: ['Fireworks: creator', 'Fajerwerki: kreator'], keys: [[['Arrows', 'Strzałki'], 'Fine step (Shift — larger)', 'Drobny krok (Shift — większy)'], ['PageUp / PageDown', 'Move in depth', 'Przesunięcie w głąb'], ['Alt', 'Ignore the magnet', 'Bez magnesu'], [['Shift + wheel', 'Shift + kółko'], 'Offset the working plane', 'Odsunięcie płaszczyzny pracy'], ['Ctrl+Z / Ctrl+Y', 'Undo / redo', 'Cofnij / ponów'], ['Ctrl+D', 'Duplicate', 'Powiel'], ['Delete', 'Delete the element', 'Usuń element'], ['Escape', 'Back to moving', 'Powrót do przesuwania']] }],
  'labs/engine.html': [{ title: ['Combustion engine', 'Silnik spalinowy'], keys: [[['Drag', 'Przeciągnij'], 'Orbit the camera', 'Obrót kamery'], [['Wheel', 'Kółko'], 'Camera distance', 'Odległość kamery'], [['Click a part', 'Kliknij część'], 'Fit / remove it', 'Załóż / zdejmij'], [['Space', 'Spacja'], 'Pull the rope / stop', 'Pociągnij linkę / wyłącz']] }],
  'labs/randomness.html': [{ title: ['Randomness', 'Laboratorium losowości'], keys: [[['Drag', 'Przeciągnij'], 'Orbit the camera', 'Obrót kamery'], [['Wheel', 'Kółko'], 'Camera distance', 'Odległość kamery'], [['Space', 'Spacja'], 'Throw / drop', 'Rzuć / upuść']] }],
  'labs/forge.html': [{ title: ['Forge', 'Kuźnia'], keys: [[['Mouse', 'Myszka'], 'Aim the hammer', 'Celowanie młotem'], [['Click / Space', 'Klik / Spacja'], 'Strike', 'Uderzenie'], ['A / D', 'Turn to the next station', 'Obrót do następnego stanowiska'], ['W / S', 'Slide the billet; in the forge and at the tanks: in / out', 'Przesuw kęsa; w piecu i przy zbiornikach: głębiej / płycej'], ['Q / E', 'Weaker / stronger swing', 'Słabszy / mocniejszy zamach'], ['R', 'Turn the billet 90°', 'Obrót kęsa o 90°'], [['Right button', 'Prawy przycisk'], 'Look around', 'Rozglądanie'], [['Wheel', 'Kółko'], 'Zoom', 'Przybliżenie']] }],
  'labs/terrarium.html': [{ title: ['Closed jar terrarium', 'Terrarium w słoiku'], keys: [[['Drag', 'Przeciągnij'], 'Look around', 'Rozglądanie'], ['A / D', 'Walk around the jar', 'Obejście słoika'], ['W / S', 'Closer / farther', 'Bliżej / dalej'], [['Wheel', 'Kółko'], 'Zoom', 'Przybliżenie']] }],
  'labs/blackjack.html': [{ title: ['Blackjack', 'Blackjack'], keys: [[['Space', 'Spacja'], 'Deal / reveal', 'Rozdaj / odkryj'], ['H', 'Hit', 'Dobierz'], ['S', 'Stand', 'Stój'], ['D', 'Double', 'Podwój'], ['P', 'Split', 'Rozdziel'], [['Wheel', 'Kółko'], 'Camera distance', 'Odległość kamery']] }],
  'labs/war.html': [{ title: ['Strategy game', 'Gra strategiczna'], keys: [[['Space', 'Spacja'], 'Play / pause', 'Graj / pauza'], [', / .', 'Slower / faster', 'Wolniej / szybciej'], [['Drag', 'Przeciągnij'], 'Move the map', 'Przesuwanie mapy'], [['Right button or Shift + drag', 'Prawy przycisk albo Shift + przeciągnij'], 'Turn and tilt', 'Obrót i nachylenie'], ['W A S D', 'Move the camera', 'Przesuwanie kamery'], ['Q / E', 'Turn', 'Obrót'], ['R / F', 'Tilt', 'Nachylenie'], ['+ / −', 'Zoom', 'Zbliżenie'], [['Wheel', 'Kółko'], 'Zoom', 'Zbliżenie']] }],
  'labs/art.html': [{ title: ['Art lab', 'Laboratorium sztuki'], keys: [['Ctrl+V', 'Paste an image (anywhere on the page)', 'Wklej obraz (w dowolnym miejscu strony)']] }],
  'labs/lang.html': [{ title: ['Language lab', 'Laboratorium języka'], keys: [['Enter', 'Send the message', 'Wyślij wiadomość']] }],
  'labs/img.html': [{ title: ['Image lab', 'Laboratorium obrazów'], keys: [[['Enter, Space', 'Enter, Spacja'], 'Pick the focused image', 'Wybierz zaznaczony obraz']] }],
  'labs/walkers.html': [{ title: ['The HUD (its title bar focused)', 'Panel HUD (gdy jego pasek tytułu ma fokus)'], keys: [
    [['Arrows', 'Strzałki'], 'Move it (Shift — farther)', 'Przesuń (Shift — dalej)'],
    ['+ / −', 'Wider / narrower', 'Szerszy / węższy'],
  ] }],
};

export function keysFor(page, lang = 'en') {
  const L = lang === 'pl' ? 1 : 0, txt = (k) => (Array.isArray(k) ? k[L] : k);
  const out = [];
  for (const s of PAGES[page] || []) {
    let rows = s.keys.map((k) => [txt(k[0]), k[1 + L]]);
    if (s.player) {   // klawisze gracza: to, co jest teraz w ustawieniach (gracz może je zmienić), przed resztą sekcji
      let keys = null; try { keys = createSettings().data.keys; } catch (e) { /* storage blocked */ }
      rows = [...KEY_ACTIONS.map((a) => [keyName((keys && keys[a.id]) || a.key), L ? a.labelPl : a.label]), ...rows];
    }
    out.push({ title: txt(s.title), rows });
  }
  return out;
}
