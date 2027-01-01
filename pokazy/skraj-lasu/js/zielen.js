// Przejście przez gęstą zieleń: gdy gracz jest w środku krzewu i liście zasłaniają kadr, las zmienia się cały.
// Bez żadnej animacji (właściciel, 2027-01-01): zasłania sam krzew.
export function makeThicket(forest, onChange) {
  const s = { wait: 8, hold: 0, changed: 0, covered: false };
  s.update = (dt, pl) => {
    s.wait -= dt; s.covered = (s.hold -= dt) > 0; if (s.wait > 0 || pl.speed < 0.3) return; let hit = false;
    forest.around(pl.x, pl.z, 1, t => { if (t.gate && t.kind === 'hazel' && Math.hypot(t.x - pl.x, t.z - pl.z) < 0.6) hit = true; });
    if (hit) { s.wait = 14; s.hold = 0.25; s.covered = true; s.changed++; onChange(); }
  };
  return s;
}
