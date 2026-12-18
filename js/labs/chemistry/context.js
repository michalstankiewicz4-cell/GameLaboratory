// Kontekst laboratorium chemicznego (js/labs/chemistry/): wspólny obiekt C, przez który części (furniture.js, pouring.js,
// windows.js, api.js…) widzą nawzajem swoje nazwy. Każda część udostępnia swoje przez share — pobranie czyta wartość
// w chwili użycia (także zmienną let), zapis (gdy podany) ją zmienia.
//   share(C, { a: () => a }, { a: (v) => { a = v; } })
export function share(C, get, set = {}) {
  for (const k of Object.keys(get)) Object.defineProperty(C, k, { get: get[k], set: set[k], enumerable: true, configurable: true });
}
