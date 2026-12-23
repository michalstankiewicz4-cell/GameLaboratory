// Boczna kolumna strony startowej na wąskim ekranie (do 900 px): wysuwana przyciskiem ☰, zamyka ją tło, Esc albo wybór.
const { t } = window.LabMenu, body = document.body, tog = document.getElementById('sideTog');

export function drawer(on) {
  body.classList.toggle('sideOpen', on);
  tog.setAttribute('aria-expanded', String(on));
  tog.title = on ? t('Close the menu', 'Zamknij menu') : t('Menu', 'Menu');
  tog.setAttribute('aria-label', tog.title);
}

drawer(false);
tog.addEventListener('click', () => drawer(!body.classList.contains('sideOpen')));
document.getElementById('sideBack').addEventListener('click', () => drawer(false));
addEventListener('keydown', (e) => {
  if (e.key !== 'Escape' || !body.classList.contains('sideOpen')) return;
  e.stopImmediatePropagation();   // Esc zamyka najpierw menu, dopiero potem wraca na orbitę
  drawer(false);
});
document.querySelector('.side').addEventListener('click', (e) => { if (e.target.closest('a, .viewSeg button, .sideCats button, .sideList button')) drawer(false); }, true);
