// Czas podany ręcznie (…Api.advance) dzielony na podkroki: f(dt, ostatni) dla kolejnych odcinków nie dłuższych niż h,
// a ostatni ma tyle, ile zostało. Razem zawsze dokładnie `total` — krótkie wywołania powtarzane wiele razy dają ten sam
// zegar co jedno długie (dawniej ostatni krok był pełny albo liczba kroków zaokrąglona).
export function substeps(total, h, f) {
  let left = total;
  while (left > 1e-9) { const d = left - h > 1e-9 ? h : left; left = d === left ? 0 : left - d; f(d, left === 0); }
}
