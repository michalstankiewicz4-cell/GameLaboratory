// Silnik GameLaboratory · teksty gry (linia stanu w grze: co się dzieje, prędkość, wysokość…) po angielsku i polsku.
// Język: pasek menu (window.LabMenu.LANG — edytor, laboratoria), a bez niego (strona gry play.html) adres ?lang=,
// wybór z przycisku języka zapisany w tej przeglądarce (gamelab.lang) albo język przeglądarki; inaczej angielski.
// t('klucz', { name: … }) — {name} w tekście zastępuje wartość.
const TEXT = {
  en: {
    'play.none': 'Nothing to play: no model in the scene has a behaviour.',
    'play.on': 'Playing: {name}. {keys} · Esc: stop',
    'play.off': 'Stopped: back to editing.',
    'play.speed': 'speed', 'play.throttle': 'throttle', 'play.vs': 'vertical', 'play.build': 'built', 'play.landed': 'landed',
    'play.alt': 'altitude', 'play.crashed': 'CRASHED', 'play.stall': 'stall', 'play.aground': 'aground', 'play.load': 'load',
    'game.start': 'Click to play', 'game.paused': 'Stopped — click to play again', 'game.loading': 'Building the scene…',
    'game.noScene': 'No scene: open one from the start page, the editor (▶ Play the game) or a scene file (.json).',
    'game.open': 'Open a scene file', 'game.editor': 'Open in the editor', 'game.bad': 'This is not a scene file: {error}',
    'game.noNext': 'The next scene "{scene}" is not a ready scene',
    'play.next': 'The rules lead to the next scene "{scene}" — on the game page it opens and goes on; here the game stopped',
    'play.menu': 'Menu: the game starts when you leave the menu', 'play.paused': 'Paused (the game menu is open)',
    'end.win': 'You win!', 'end.lose': 'Game over', 'end.again': 'Play again', 'end.keep': 'Keep playing', 'end.stop': 'Stop', 'end.time': 'time',
  },
  pl: {
    'play.none': 'Nie ma czym grać: żaden model w scenie nie ma zachowania.',
    'play.on': 'Gra: {name}. {keys} · Esc: stop',
    'play.off': 'Stop: powrót do edycji.',
    'play.speed': 'prędkość', 'play.throttle': 'maszyny', 'play.vs': 'pion', 'play.build': 'zbudowano', 'play.landed': 'wylądował',
    'play.alt': 'wysokość', 'play.crashed': 'ROZBITY', 'play.stall': 'przeciągnięcie', 'play.aground': 'na mieliźnie', 'play.load': 'ładunek',
    'game.start': 'Kliknij, żeby grać', 'game.paused': 'Stop — kliknij, żeby grać znowu', 'game.loading': 'Buduję scenę…',
    'game.noScene': 'Brak sceny: otwórz ją ze strony startowej, z edytora (▶ Graj jako gra) albo z pliku sceny (.json).',
    'game.open': 'Otwórz plik sceny', 'game.editor': 'Otwórz w edytorze', 'game.bad': 'To nie jest plik sceny: {error}',
    'game.noNext': 'Następna scena „{scene}” nie jest gotową sceną',
    'play.next': 'Reguły prowadzą do następnej sceny „{scene}” — na stronie gry otwiera się i gra trwa; tu gra się zatrzymała',
    'play.menu': 'Menu: gra ruszy, gdy wyjdziesz z menu', 'play.paused': 'Pauza (otwarte menu gry)',
    'end.win': 'Wygrana!', 'end.lose': 'Koniec gry', 'end.again': 'Zagraj jeszcze raz', 'end.keep': 'Graj dalej', 'end.stop': 'Stop', 'end.time': 'czas',
  },
};
function pickLang() {
  if (window.LabMenu && window.LabMenu.LANG) return window.LabMenu.LANG === 'pl' ? 'pl' : 'en';
  let q = ''; try { q = (new URLSearchParams(location.search).get('lang') || '').toLowerCase(); } catch { /* bez adresu */ }
  if (TEXT[q]) return q;
  let saved = ''; try { saved = localStorage.getItem('gamelab.lang') || ''; } catch { /* zablokowane */ }
  if (TEXT[saved]) return saved;
  return /^pl\b/i.test(navigator.language || '') ? 'pl' : 'en';
}
export const lang = pickLang();
export function t(key, vars) {
  let s = (TEXT[lang] && TEXT[lang][key]) ?? TEXT.en[key] ?? key;
  if (vars) s = s.replace(/\{(\w+)\}/g, (m, k) => (vars[k] != null ? vars[k] : m));
  return s;
}
