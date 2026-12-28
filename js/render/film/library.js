// FilmLibrary — galeria filmów w przeglądarce (IndexedDB „gamelab-films”): nagrania MP4 ze studia z okładką i opisem,
// czytane przez player (tools/player.html). Plik zostaje tylko w tej przeglądarce — do przeniesienia służy Pobierz.
// Opisy (z okładką) i pliki są w osobnych magazynach pod tym samym id: lista filmów nie czyta nagrań z dysku.
// saveFilm({ name, title, blob, poster, width, height, seconds, fps, video, audio }) → id; listFilms() → opisy bez plików;
// getFilm(id) → z plikiem; removeFilm(id)
const DB = 'gamelab-films', STORE = 'films', FILES = 'files';
function open() {
  return new Promise((ok, no) => {
    if (typeof indexedDB === 'undefined') { no(new Error('Ta przeglądarka nie ma IndexedDB')); return; }
    const r = indexedDB.open(DB, 2);
    r.onupgradeneeded = () => {
      const db = r.result, t = r.transaction;
      if (!db.objectStoreNames.contains(STORE)) db.createObjectStore(STORE, { keyPath: 'id', autoIncrement: true });
      if (db.objectStoreNames.contains(FILES)) return;
      const files = db.createObjectStore(FILES), cur = t.objectStore(STORE).openCursor();   // wersja 1: plik był w opisie
      cur.onsuccess = () => { const c = cur.result; if (!c) return; const { blob, ...rest } = c.value; if (blob) { files.put(blob, rest.id); c.update(rest); } c.continue(); };
    };
    r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error);
  });
}
// jedna transakcja na oba magazyny: fn(opisy, pliki) → żądanie z wynikiem; baza zamyka się zawsze, także po błędzie w fn
const tx = async (mode, fn) => {
  const db = await open();
  try {
    return await new Promise((ok, no) => {
      const t = db.transaction([STORE, FILES], mode), q = fn(t.objectStore(STORE), t.objectStore(FILES));
      t.oncomplete = () => ok(q && 'result' in q ? q.result : undefined); t.onerror = t.onabort = () => no(t.error);
    });
  } finally { db.close(); }
};
export const saveFilm = ({ blob, ...f }) => tx('readwrite', (st, files) => { const q = st.add({ ...f, created: Date.now(), size: blob ? blob.size : 0 }); if (blob) q.onsuccess = () => files.put(blob, q.result); return q; });
export const listFilms = async () => (await tx('readonly', (st) => st.getAll())).sort((a, b) => b.created - a.created);
export async function getFilm(id) { let file = null; const f = await tx('readonly', (st, files) => { file = files.get(id); return st.get(id); }); return f && { ...f, blob: file.result }; }
export const removeFilm = (id) => tx('readwrite', (st, files) => { files.delete(id); return st.delete(id); });
