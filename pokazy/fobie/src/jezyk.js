const KLUCZ = 'gameLab.pokazy.fobie.jezyk'; let z = null; try { z = localStorage.getItem(KLUCZ); } catch {}
export const JEZ = z === 'pl' || z === 'en' ? z : /^pl\b/i.test(navigator.language || '') ? 'pl' : 'en';
export const zmien = (j) => { try { localStorage.setItem(KLUCZ, j); } catch {} location.reload(); };
const T = {
  tyt: ['Fobie', 'Phobias'], lad: ['Zapalam lampę', 'Switching on the lamp'], pauza: ['Pauza', 'Pause'], jak: ['Jakość', 'Quality'], auto: ['auto', 'auto'], wys: ['wysoka', 'high'], nis: ['niska', 'low'], wybor: ['Wybierz potwora', 'Choose a monster'], zach: ['Zachowanie', 'Behaviour'], sam: ['Samo', 'On its own'],
  przec: ['Przeciągnij, żeby się rozejrzeć. Kółko albo dwa palce zbliżają.', 'Drag to look around. Scroll or pinch to zoom.'],
  uwaga: ['Te potwory powstały z prawdziwych lęków. Dziuplak ma skórę pełną skupisk otworów i oczu, Gaśnik gasi światło, a Zaokienny jest dużo za duży.', 'These monsters are made of real fears. The Hollower has skin full of clustered holes and eyes. The Snuffer puts out the light. The One Outside is far too big.'],
  dziuplak_n: ['Dziuplak', 'The Hollower'], dziuplak_k: ['trypofobia', 'trypophobia'], dziuplak: ['Nie ma twarzy. W każdym otworze coś mieszka i wygląda na zewnątrz, kiedy patrzysz.', 'It has no face. Something lives in every hole, and it peers out when you look.'], czai: ['Czai się', 'Lurks'], pelznie: ['Pełznie', 'Crawls'], patrzy: ['Patrzy', 'Stares'],
  gasnik_n: ['Gaśnik', 'The Snuffer'], gasnik_k: ['nyktofobia', 'nyctophobia'], gasnik: ['Boi się światła, więc je gasi. Kiedy lampa znowu się zapala, stoi już gdzie indziej.', 'It fears the light, so it puts it out. When the lamp comes back on, it is standing somewhere else.'], stoi: ['Stoi', 'Stands'], gasi: ['Gasi światło', 'Puts out the light'],
  zaokienny_n: ['Zaokienny', 'The One Outside'], zaokienny_k: ['megalofobia', 'megalophobia'], zaokienny: ['Stoi za oknem, ale widać tylko oko. Reszta się nie mieści.', 'It stands outside the window, but all you see is an eye. The rest does not fit.'], zaglada: ['Zagląda', 'Peers in'], odchodzi: ['Odchodzi', 'Walks away'],
  brak: ['Ta przeglądarka nie obsługuje WebGL 2, więc nie pokaże tej sceny.', 'This browser does not support WebGL 2, so it cannot show this scene.'], blad: ['Nie udało się uruchomić sceny: ', 'The scene could not start: '],
};
export const t = (k, v) => { const s = T[k][JEZ === 'pl' ? 0 : 1]; return v === undefined ? s : s.replace('{}', v); };
