// Element strony z klasą i tekstem (js/start/globe/) — bez HTML w napisach.
export function el(tag, cls, text) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text != null) e.textContent = text;
  return e;
}
/** krótsza nazwa na listę i pod model */
export const short = (name) => name.replace(/^Laboratorium\s/, 'Lab. ');
