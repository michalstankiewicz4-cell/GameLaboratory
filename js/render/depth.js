// Głębia obrazu w shaderze: DEPTH_NDC(d) — wartość z tekstury głębi (0…1) na współrzędną przed mnożeniem przez odwróconą
// macierz rzutu. WebGL ma tam −1…1, WebGPU 0…1 (tłumacz js/render/gpu/glsl/ podaje wtedy własne makro).
// Każdy shader, który odtwarza położenie z głębi, dokleja DEPTH_GLSL i nie pisze „d * 2.0 - 1.0” sam.
export const DEPTH_GLSL = `
#ifndef DEPTH_NDC
#define DEPTH_NDC(d) ((d) * 2.0 - 1.0)
#endif
`;
// uvMatrix(macierz, kamera) — z położenia po rzucie na współrzędne tekstury i głębię 0…1 (własne mapy cieni): WebGPU ma głębię
// już 0…1. Kamera zna swój układ po pierwszym rysowaniu (renderer ustawia camera.coordinateSystem).
export const uvMatrix = (m, camera) => (camera.coordinateSystem === 2001 ? m.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 1, 0, 0, 0, 0, 1) : m.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1));
