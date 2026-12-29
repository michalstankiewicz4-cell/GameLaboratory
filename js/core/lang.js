// Język silnika i gry: pasek menu (window.LabMenu.LANG — edytor, laboratoria), a bez niego (strona gry play.html) adres
// ?lang=, wybór z przycisku języka zapisany w tej przeglądarce (gamelab.lang) albo język przeglądarki; inaczej angielski.
const LANGS = ['en', 'pl'];
function pickLang() {
  if (window.LabMenu && window.LabMenu.LANG) return window.LabMenu.LANG === 'pl' ? 'pl' : 'en';
  let q = ''; try { q = (new URLSearchParams(location.search).get('lang') || '').toLowerCase(); } catch { /* bez adresu */ }
  if (LANGS.includes(q)) return q;
  let saved = ''; try { saved = localStorage.getItem('gamelab.lang') || ''; } catch { /* zablokowane */ }
  if (LANGS.includes(saved)) return saved;
  return /^pl\b/i.test(navigator.language || '') ? 'pl' : 'en';
}
export const lang = pickLang();
