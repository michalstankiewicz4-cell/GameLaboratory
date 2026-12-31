// Pula wątków: makePool({ url, work }) → { size, stop(), run(zadania, poCzęści) → Promise<bool> (false — przerwane przez stop()
// albo zastąpione nowszym run()) }. url — moduł wątku (odpowiada { id, … } na { id, … }), work — ta sama funkcja na stronie, gdy wątków nie ma.
// stop() kończy trwające run() od razu; błąd zadania (także liczonego na stronie) odrzuca obietnicę, a nie zostawia jej bez końca.
export function makePool({ url, work }) {
  const n = Math.max(1, Math.min(8, (navigator.hardwareConcurrency || 4) - 1)), W = [], wait = new Map();
  let gen = 0, next = 1, halt = null;
  const local = (t, ok, bad) => { try { ok(work(t)); } catch (e) { bad(e); } };
  try {
    for (let i = 0; i < n; i++) {
      const w = new Worker(url, { type: 'module' }); W.push(w);
      w.onmessage = (m) => { const f = wait.get(m.data.id); wait.delete(m.data.id); if (f) f(m.data); };
      w.onerror = () => { w.dead = true; for (const [id, f] of wait) if (f.w === w) { wait.delete(id); f(null); } };
    }
  } catch { for (const w of W) w.terminate(); W.length = 0; }   // niepełny komplet — liczy strona
  const ask = (w, t) => new Promise((ok, bad) => {
    if (!w || w.dead) { setTimeout(() => local(t, ok, bad), 0); return; }
    const id = next++, f = (r) => { if (r) ok(r); else local(t, ok, bad); };
    f.w = w; wait.set(id, f);
    try { w.postMessage({ ...t, id }); } catch (e) { wait.delete(id); bad(e); }
  });
  const stop = () => { gen++; if (halt) { halt(false); halt = null; } };
  async function run(tasks, part) {
    stop(); const g = gen, off = new Promise((ok) => { halt = ok; }), mine = halt; let i = 0;
    const lane = async (w) => { while (i < tasks.length && g === gen) { const t = tasks[i++], r = await ask(w, t); if (g !== gen) return; part(r, t); } };
    const all = Promise.all((W.length ? W : [null]).map(lane)).then(() => g === gen);
    try { return await Promise.race([all, off]); }
    catch (e) { if (g === gen) gen++; throw e; }   // pozostałe tory kończą po bieżącym zadaniu
    finally { if (halt === mine) halt = null; }
  }
  return { size: W.length || 1, stop, run };
}
