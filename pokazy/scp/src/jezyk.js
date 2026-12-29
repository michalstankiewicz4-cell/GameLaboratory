const KLUCZ = 'gameLab.pokazy.scp.jezyk'; let z = null; try { z = localStorage.getItem(KLUCZ); } catch {}
export const JEZ = z === 'pl' || z === 'en' ? z : /^pl\b/i.test(navigator.language || '') ? 'pl' : 'en';
export const zmien = (j) => { try { localStorage.setItem(KLUCZ, j); } catch {} location.reload(); };
const T = {
  tyt: ['SCP w celi', 'SCP containment cell'], lad: ['Otwieram celę', 'Opening the cell'], pauza: ['Pauza', 'Pause'], jak: ['Jakość', 'Quality'], auto: ['auto', 'auto'], wys: ['wysoka', 'high'], nis: ['niska', 'low'], wybor: ['Wybierz SCP', 'Choose an SCP'], zach: ['Zachowanie', 'Behaviour'], sam: ['Samo', 'On its own'],
  przec: ['Przeciągnij, żeby obejść celę. Kółko albo dwa palce zbliżają.', 'Drag to walk around the cell. Scroll or pinch to zoom.'],
  lis: ['Lisica z dziewięcioma ogonami. Potrafi przybrać ludzką postać, ale to jest jej prawdziwa.', 'A vixen with nine tails. She can take human form, but this is her true one.'], lis_k: ['Keter · 8 kg', 'Keter · 8 kg'], siedzi: ['Siedzi', 'Sits'], chodzi: ['Chodzi', 'Walks'], lezy: ['Leży', 'Lies down'],
  sluz: ['Przyjazny, półprzezroczysty śluz. Je same słodycze, a do gości wyciąga ramiona.', 'A friendly, translucent slime. It eats only sweets and reaches out to its guests.'], sluz_k: ['Safe · 54 kg', 'Safe · 54 kg'], spi: ['Odpoczywa', 'Rests'], pelza: ['Pełza', 'Crawls'], wita: ['Wita się', 'Says hello'], je: ['Je', 'Eats'],
  wst: ['Wysoki, blady i spokojny, dopóki nie zobaczysz jego twarzy. Chodzi wzdłuż ściany i odwraca się od kamery.', 'Tall, pale and calm, as long as you do not see its face. It paces along the wall, turned away from the camera.'], wst_k: ['Euclid · 2,38 m', 'Euclid · 2.38 m'], twarz: ['Pokaż twarz', 'Show the face'], sygnal: ['Utracono obraz z celi', 'Lost the feed from the cell'],
  str: ['Dwie ciekawskie krople na kółku. Nigdy nie mrugają, nie mają hamulców i jeżdżą za każdym, kto je polubi.', 'Two curious teardrops on wheels. They never blink, have no brakes and follow anyone who is kind to them.'], str_k: ['Safe · 30 cm', 'Safe · 30 cm'], patrza: ['Patrzą', 'Watch you'], jezdza: ['Jeżdżą', 'Race'], wspinaja: ['Po ścianie', 'Climb the wall'], ogladaja: ['Oglądają', 'Watch TV'],
  zrodlo: ['Na podstawie {}, SCP Wiki, CC BY-SA 3.0', 'Based on {}, SCP Wiki, CC BY-SA 3.0'],
  brak: ['Ta przeglądarka nie obsługuje WebGL 2, więc nie pokaże tej sceny.', 'This browser does not support WebGL 2, so it cannot show this scene.'], blad: ['Nie udało się uruchomić sceny: ', 'The scene could not start: '],
};
export const t = (k, v) => { const s = T[k][JEZ === 'pl' ? 0 : 1]; return v === undefined ? s : s.replace('{}', v); };
