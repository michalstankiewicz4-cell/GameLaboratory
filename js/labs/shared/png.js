// Płótno jako plik PNG — wspólne dla laboratoriów. Przeglądarka może nie zakodować obrazu (za duży, brak pamięci):
// toBlob daje wtedy null — tu błąd z opisem, nie wyjątek w środku wywołania zwrotnego.
//   pngBlob(canvas) → Promise<Blob>
//   savePNG(canvas, nazwa, say?) → Promise<bool> — pobranie pliku; niepowodzenie: say(opis) i wpis w dzienniku. Nazwę podaje
//     się w chwili kliknięcia (kodowanie trwa, a ustawienia mogą się w tym czasie zmienić)
export const pngBlob = (canvas) => new Promise((ok, no) => {
  canvas.toBlob((b) => (b ? ok(b) : no(new Error('the browser could not encode the picture (too big, or out of memory)'))), 'image/png');
});
export async function savePNG(canvas, name, say = null) {
  try {
    const b = await pngBlob(canvas), a = document.createElement('a');
    a.href = URL.createObjectURL(b); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); return true;
  } catch (e) {
    const t = `Not saved: ${name} — ${e.message}`; if (say) say(t); if (window.LabLog) window.LabLog.add('error', t); return false;
  }
}
