// Warstwy Three.js silnika (obiekt.layers): kamera i cienie rysują warstwę 0.
//   COLLIDE_LAYER (30) — bryły zderzeń modeli (userData.colliders): proste bryły, które sprawdza chodzenie
//     (js/behaviors/land/walk.js) zamiast szczegółowych siatek; niewidoczne w obrazie i w cieniach
//   31 — sklejone oryginały części (js/engine/merging.js, LAYER)
export const COLLIDE_LAYER = 30;
