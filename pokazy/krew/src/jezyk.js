const KLUCZ = 'gameLab.pokazy.krew.jezyk'; let z = null; try { z = localStorage.getItem(KLUCZ); } catch {}
export const JEZ = z === 'pl' || z === 'en' ? z : /^pl\b/i.test(navigator.language || '') ? 'pl' : 'en';
export const zmien = (j) => { try { localStorage.setItem(KLUCZ, j); } catch {} location.reload(); };
const T = {
  tyt: ['Krew w powiększeniu', 'Blood, magnified'], opis: ['Wnętrze żyłki o średnicy 40 µm, mniejszej niż grubość włosa', 'Inside a venule 40 µm across, thinner than a hair'], lad: ['Układam tysiąc krwinek', 'Arranging a thousand blood cells'],
  prad: ['Z prądem', 'With the flow'], sciana: ['Przy ścianie', 'At the wall'], bok: ['Przekrój', 'Cutaway'], widok: ['Widok', 'View'],
  rytm: ['Rytm serca', 'Heartbeat'], podpisy: ['Podpisy', 'Labels'], pauza: ['Pauza', 'Pause'], tempo: ['Tempo', 'Speed'], wolniej: ['zwolnione {} razy', 'slowed {} times'], jak: ['Jakość', 'Quality'], auto: ['auto', 'auto'], wys: ['wysoka', 'high'], nis: ['niska', 'low'],
  pow: ['powiększenie ok. {}×', 'about {}× magnification'], ud: ['{} uderzeń na minutę', '{} beats per minute'],
  cz: ['Krwinka czerwona', 'Red blood cell'], cz_: ['erytrocyt, 7,8 µm · niesie tlen', 'erythrocyte, 7.8 µm · carries oxygen'], n: ['Krwinka biała', 'White blood cell'], n_: ['neutrofil, 13 µm · toczy się po ścianie i szuka zakażenia', 'neutrophil, 13 µm · rolls along the wall looking for infection'], l_: ['limfocyt, 8 µm · rozpoznaje obce komórki', 'lymphocyte, 8 µm · recognises foreign cells'], pl: ['Trombocyt (płytka krwi)', 'Thrombocyte (platelet)'], pl_: ['ok. 2,5 µm · zatyka uszkodzone naczynie', 'about 2.5 µm · plugs a damaged vessel'],
  osocze: ['Osocze', 'Plasma'], os: ['Osocze', 'Plasma'], os_: ['płyn między krwinkami, ok. 55% krwi · zobacz jego białka w widoku „Osocze”', 'the fluid between the cells, about 55% of blood · see its proteins in the “Plasma” view'],
  opisO: ['Białka osocza, tysiąc razy mniejsze od krwinek. Krwinka czerwona miałaby tu ok. {} m szerokości', 'Plasma proteins, a thousand times smaller than blood cells. A red cell would be about {} m wide here'],
  powm: ['powiększenie ok. {} mln×', 'about {} million× magnification'], wolm: ['zwolnione 100 mln razy', 'slowed 100 million times'],
  alb: ['Albumina', 'Albumin'], alb_: ['ma kształt serca, ok. 8 nm; ok. 60% białek osocza · trzyma wodę w naczyniach, przenosi hormony, leki i kwasy tłuszczowe', 'heart-shaped, about 8 nm; about 60% of plasma protein · keeps water in the vessels, carries hormones, drugs and fatty acids'],
  igg: ['Globulina (przeciwciało)', 'Globulin (antibody)'], igg_: ['ma kształt litery Y, ok. 15 nm; globuliny to ok. 36% białek osocza · rozpoznaje zarazki', 'Y-shaped, about 15 nm; globulins are about 36% of plasma protein · recognises germs'],
  fib: ['Fibrynogen (czynnik I)', 'Fibrinogen (factor I)'], fib_: ['pręt jak litera I, ok. 46 nm; ok. 4% białek osocza · zmienia się w fibrynę, z której powstaje skrzep', 'a rod like the letter I, about 46 nm; about 4% of plasma protein · turns into fibrin, which builds a clot'],
  brak: ['Ta przeglądarka nie obsługuje WebGL 2, więc nie pokaże tej sceny.', 'This browser does not support WebGL 2, so it cannot show this scene.'], blad: ['Nie udało się uruchomić sceny: ', 'The scene could not start: '], przec: ['Przeciągnij, żeby się rozejrzeć. Kółko albo dwa palce zbliżają.', 'Drag to look around. Scroll or pinch to zoom.'],
};
export const t = (k, v) => { const s = T[k][JEZ === 'pl' ? 0 : 1]; return v === undefined ? s : s.replace('{}', v); };
