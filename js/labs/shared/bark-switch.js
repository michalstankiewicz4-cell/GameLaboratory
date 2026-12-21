// Przełącznik kory na pasku narzędzi laboratorium (biologia, genetyka, rośliny): dawna kora albo nowa — jedna kora
// z parametrami MatKit (js/render/materials/bark.js, ?bark=new w adresie). Do porównania na żywo, zanim właściciel
// zdecyduje (2026-12-21). Kliknięcie przeładowuje stronę z drugą korą (tekstury kory liczą się przy starcie).
export function barkSwitch(bar = document.querySelector('.bar')) {
  if (!bar) return null;
  const q = new URLSearchParams(location.search), on = q.get('bark') === 'new';
  const pl = () => (window.LabMenu && window.LabMenu.LANG) === 'pl';
  const b = document.createElement('button'); b.type = 'button'; b.id = 'barkSwitch';
  b.classList.toggle('on', on);
  const label = () => {
    b.textContent = pl() ? (on ? 'Kora: nowa' : 'Kora: dawna') : (on ? 'Bark: new' : 'Bark: old');
    b.title = pl() ? 'Przełącz korę: dawna ↔ nowa (jedna kora z parametrami); strona wczyta się od nowa' : 'Switch the bark: old ↔ new (one bark with parameters); the page reloads';
  };
  label();
  b.onclick = () => { if (on) q.delete('bark'); else q.set('bark', 'new'); const s = q.toString(); location.replace(location.pathname + (s ? '?' + s : '') + location.hash); };
  // zaraz za przełącznikiem laboratoriów (pierwsze kontrolki laboratorium — widać go też na wąskim pasku)
  const after = bar.querySelector('.envSwitch, #modes'); if (after) after.after(b); else bar.prepend(b);
  return b;
}
