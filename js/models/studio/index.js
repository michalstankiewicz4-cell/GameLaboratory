// StudioKit — modele studia filmowego w kategoriach. Ta sama lista służy laboratorium wnętrz (lista modeli), edytorowi
// sceny (rodzina „Film studio”) i doktorowi modeli (tools/doctor/sources/studio.js): nowy model = wpis tutaj.
// STUDIO_CATS — kategorie; STUDIO_MODELS — { id, cat, name, namePl, size [m], view (odległość kamery w laboratorium), build() }
import { talkTable, studioChair } from './furniture.js';
import { wallScreen } from './screens.js';
import { softbox, fresnel, neon } from './lights.js';
import { sheet } from './sheet.js';
import { studioCamera, dollyCamera } from './cameras.js';

export { talkTable, studioChair, wallScreen, softbox, fresnel, neon, studioCamera, dollyCamera, sheet };
export const STUDIO_CATS = { furniture: { label: 'Furniture', labelPl: 'Meble' }, screens: { label: 'Screens and signs', labelPl: 'Ekrany i napisy' }, lights: { label: 'Lights', labelPl: 'Światła' }, props: { label: 'Props', labelPl: 'Rekwizyty' }, cameras: { label: 'Cameras', labelPl: 'Kamery' } };
export const STUDIO_MODELS = [
  { id: 'talk-table', cat: 'furniture', name: 'Talk table', namePl: 'Stół prowadzących', dist: 4, y: 0.4, build: () => talkTable() },
  { id: 'chair-rust', cat: 'furniture', name: 'Swivel chair (rust)', namePl: 'Fotel obrotowy (rdzawy)', dist: 2.2, y: 0.45, build: () => studioChair({ color: 'rust' }) },
  { id: 'chair-teal', cat: 'furniture', name: 'Swivel chair (teal)', namePl: 'Fotel obrotowy (morski)', dist: 2.2, y: 0.45, build: () => studioChair({ color: 'teal' }) },
  { id: 'wall-screen', cat: 'screens', name: 'Wall screen 100″', namePl: 'Ekran ścienny 100″', dist: 4, y: 1.3, lift: 1.3, build: () => wallScreen() },
  { id: 'neon', cat: 'screens', name: 'Neon sign', namePl: 'Neon', dist: 2.6, y: 1.2, lift: 1.1, build: () => neon() },
  { id: 'softbox', cat: 'lights', name: 'Softbox on a stand', namePl: 'Softbox na statywie', dist: 5, y: 1.3, build: () => softbox() },
  { id: 'fresnel', cat: 'lights', name: 'Fresnel spotlight', namePl: 'Reflektor Fresnela', dist: 2, y: 1.5, lift: 1.8, build: () => fresnel() },
  { id: 'sheet-michal', cat: 'props', name: 'Sheet with a drawing', namePl: 'Kartka z rysunkiem', dist: 0.7, y: 1.2, lift: 1.1, build: () => sheet({ drawing: 'michal' }) },
  { id: 'camera-tripod', cat: 'cameras', name: 'Studio camera on a tripod', namePl: 'Kamera na statywie', dist: 3.6, y: 0.85, build: () => studioCamera() },
  { id: 'camera-dolly', cat: 'cameras', name: 'Studio camera on a dolly', namePl: 'Kamera na wózku', dist: 4.6, y: 0.75, build: () => dollyCamera() },
];
export const studioModel = (id) => STUDIO_MODELS.find((m) => m.id === id) || null;
