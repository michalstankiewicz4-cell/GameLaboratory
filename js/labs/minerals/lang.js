// Język laboratorium minerałów: T(pl, en) — tekst w bieżącym języku (przycisk języka na pasku menu; ?lang=en / ?lang=pl),
// translateDom() — statyczne teksty strony z atrybutów data-en, data-title-en, data-aria-en (strona pisana po polsku,
// <html data-own-pl>).
export const LANG = (typeof window !== 'undefined' && window.LabMenu && window.LabMenu.LANG) || 'pl';
export const EN = LANG !== 'pl';
export const T = (pl, en) => (EN ? en : pl);
export function translateDom(root = document) {
  if (!EN) return;
  document.documentElement.lang = 'en';
  for (const e of root.querySelectorAll('[data-en]')) e.textContent = e.dataset.en;
  for (const e of root.querySelectorAll('[data-title-en]')) e.title = e.dataset.titleEn;
  for (const e of root.querySelectorAll('[data-aria-en]')) e.setAttribute('aria-label', e.dataset.ariaEn);
  const t = document.querySelector('title[data-en]'); if (t) document.title = t.dataset.en;
}
