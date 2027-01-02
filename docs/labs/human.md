# Human lab (labs/human.html)

Split from the life lab (2026-11-01, the user's call: humans and their animation get a lab of their own).
The humans are built on LifeKit (`js/models/life/lifekit.js`, described in `docs/labs/life.md`: how a body is built). In the **Life** group with the life lab and the creature editor (a switch on the bar, 2026-11-28).

## Files

| File | What it is |
|---|---|
| `labs/human.html` + `js/labs/human/human.js` | The lab: the humans, MOVEMENT (gait, speed, in place / around), LAYERS, BODY, FACE (expressions, LIVELY, TALK); the Camera window: CLOSE-UP and VIEW (skeleton, wireframe, scale bar); the model's numbers in the standard Performance window. |
| `js/models/human/walk.js` | Moving on land: a biped's gaits (stand, walk, run, T-pose). Swimming, flying and space come as `move/<medium>.js`. |
| `js/models/human/face.js` | A humanoid head with a face that moves (`LifeKit.face`): openings for the eyes and the mouth, teeth, a tongue, 14 expressions as morph targets. Used by the human; meant for androids and other humanoids too. |
| `js/models/human/face-life.js` | What any face does by itself: blinks, glances, moods, talk — shared by `face.js` and `real-face.js`. |
| `js/models/human/human.js` | The humans: "Human I" (a bust's head and neck) and "Human II" (a made low-poly head); our own round sculpt isn't listed. One file per creature. |
| `js/models/human/real.js` | "Human III": the realistic man (below). Its data is files (`assets/human/`), fetched when he is chosen. |
| `js/models/human/data/bust-head.js` | Human I's head and neck: "Lowpoly face model" by void (sketchfab.com/void22), CC BY 4.0, changed — 187 points, 360 triangles. |
| `js/models/human/data/human-head.js` | Human II's head: "Low-poly Human Head" by Chermiful (sketchfab.com/Chermiful), CC BY 4.0, changed — 8.6k points, 17.1k triangles, quantised. The credit is in the file and in the lab's blurb. |

Load order on the page: THREE → `lifekit.js` → `js/models/human/walk.js` → `face.js` → `data/` → `human.js` → `real.js`.

The sections below come from the life lab's notes (their "labs x.y.z" versions are the life lab's, before the split).

## Moving on land (move/walk.js)

A creature using it gives a `rig` (pelvis, spine, chest, neck, head, and
arms and legs as `[left, right]`) and `dims` (thigh, shin, ankle height,
heel and ball lengths, pelvis and hip heights).

- The legs swing on a sine, opposite each other; the knee bends in the
  swing (and gives a little as the heel lands); the foot stays level in
  the stance, rolls off the toes, lifts them in the swing.
- **The pelvis height comes from the legs**: the lower foot always
  touches the ground (plus a short flight when running).
- **The cycle's length comes from the stance foot's travel**, so at the
  chosen speed the feet don't slide on the ground — check it IN PLACE
  against the moving grid.
- The pelvis turns with the forward leg, the chest against it, the arms
  swing against their legs, the head stays steady; idle breathes and
  shifts its weight.

### Blending and layers (labs 1.11.0)

From the three.js additive-animation example (its model and clips not
taken — ours are computed): every gait now gives a **pose** — plain
numbers (Euler angles per bone, the legs as hip / knee / foot pitch, the
pelvis's sway and flight) — and only `apply` touches the bones.

- **The base**: stand, T-pose, or moving; their weights fade toward the
  chosen one (~0.35 s). Moving mixes walk and run by the speed
  (`locoParams`: from 2.0 to 3.4 m/s the numbers slide from one to the
  other); the speed itself eases at 4 m/s².
- **Layers** (`LAYERS`, `state.layers = { name: weight }`): added to the
  base pose before the pelvis height is worked out — sneak (hips and knees
  bent, a lean, arms ready: the pelvis drops by itself), sad (the chest,
  the neck and the head down, a damped arm swing), angry (elbows out, the
  head forward), nod, shake, wave (the right arm up, the forearm waving),
  look (around), zombie (stooped, the head lolling, both arms held out in
  front, one leg dragged), attack (lunging, the arms raking down in turn; the
  raised arms are added after the swing is damped), aim (a long gun held at
  the ready: right hand at the grip by the chest, left hand under the barrel). The face takes the moods too (`face.update` reads
  `state.layers`).
- The lab's **time** slider scales the clock (slow motion).

## The human (creatures/human.js)

Real proportions (about 7.5 heads), 19 bones, ~25k triangles.
Parameters: height 1.50–2.05 m, build (slim → heavy), frame (hips →
shoulders), skin tone, hair (short, buzz cut, ponytail, none), hair and
eye colour, outfit (a flight suit with a belt, a collar and boots — or
the bare mannequin: smooth, no anatomy beyond the shape), the suit's
colour, and a seed for the face.

The head is a sphere sculpted by a function (`head` in `human.js`): a
superellipsoid (squarer from the front, round in profile), a narrowing
jaw, a flatter face, and features as small bumps and dents — the nose,
the brow, the eye sockets, the lips, the chin, the cheekbones; vertex
colours for the lips, the brows, a blush. The eyes sit in the sockets
with an upper and a lower lid (parts of a slightly bigger sphere). The
hair is the same shape a little bigger, sinking under the skin below a
hairline.

Lore: there are no living humans in the game's world — the model is for
the Wiki, holograms, statues, remains, a base for androids and
biomechanical forms. The user decides its role.

## The face (parts/face.js, labs 1.10.0)

After four rounds of sculpting a sphere by bumps (labs 1.9.0) the face
still looked like a mannequin's. The user pointed at the three.js face
morph-target example; its model wasn't taken (no licence with it, and a
scanned head would clash with bodies built from blocks) — its ideas were:
**expressions as morph targets, under the face-capture set's names**, and
**a mesh dense where the face is, with real openings**.

- **The grid**: longitude denser at the front (φ = π(0.42s + 0.58s³)),
  latitude denser around the face; ~16k vertices, ~32k triangles at
  detail 1 (≈1.5–2 mm apart on the face).
- **The shape** is still a function of the direction (`point`): the skull
  (`base`), the features that don't move (`featuresZ`), then the eyes and
  the mouth from a **layout** (eye centres, the almond's half-width and
  heights, the mouth line, its half-width and gap).
- **The openings**: triangles whose middle (at rest) lies inside an
  almond or the lip slit are left out; the nearest row of vertices on each
  side is **pulled onto the edge curve**, so the lid line and the lips are
  smooth, not stepped. The almond's thin corners stay closed (no white
  chips where it's thinner than the grid).
- **The lids** lie on the eyeball's sphere (+1.4 mm), fading into the face
  at the zone's edge; the eyeball sits 1.8 mm behind the face's surface.
  The lips bulge, roll in at the slit, and are coloured by vertex colours.
- **Inside the mouth**: the upper teeth (an arch), the lower teeth and the
  tongue (turning with the jaw — their own `jawOpen` target), a dark mouth
  behind them so the slit never shows through.
- **Expressions** (`EXPRESSIONS`): the same function computed again with
  one at full strength, stored as the difference (`morphTargetsRelative`),
  normals too. The jaw turns the face under the mouth line about a hinge in
  front of the ears, fading out past the corners and toward the ears.
  Written when r128 blended only the 4 strongest at a time (with normals) —
  enough for a face (blink both + jaw + smile); Three.js keeps every target in a
  texture and blends them all.
- **The controller** (`face.set`, `update`): the lab's slider values plus
  the lively motion — a blink every 2–6 s, a glance every 1–3 s (the
  eyeballs turn), breathing through the mouth when running, TALK.
- The creature's `animate` calls `face.update` (lifekit.js), so any
  creature with a face gets it.

### The low-poly style (labs 1.12.0)

The user brought a low-poly head as a reference ("Lowpoly face model" by
void, Sketchfab, CC-BY 4.0 — looked at, not used: its file stayed out of
the repo; credit it if it's ever used). Ours is made from our own head:

- `util.weld` merges the grid's duplicate points (the seam, the poles);
  `util.decimate` does half-edge collapses ordered by the quadric error
  (Garland–Heckbert): a vertex merges into a neighbour **and takes its
  position**, so every vertex kept is an original one — colours, UVs and
  all 14 expressions carry over by index. Open edges (the eyes, the
  mouth, the hairline, the midline of a half) hold through heavy
  boundary planes; collapses that flip or crush a face or pinch the
  surface are refused. Flat areas go first, so the triangles left run
  along the features.
- `symDecimate` (face.js): the right half is decimated and mirrored —
  the mirrored vertex is the original one at (−x, y, z), so one-sided
  expressions still move their own side.
- The materials get `flatShading` (`materials({ flat })`), the limbs 7
  sides, the fingers 5, the eyes and ears a few facets. ~760 triangles in
  the head, ~5.4k in the whole human.

The hair is now a shell on the head's own grid (both styles): the row
nearest the hairline is pulled onto it, the shell meets the skin at the
edge and rises to its thickness above — a clean hairline instead of a
ragged one.

### Two low-poly humans (labs 1.13–1.15)

Since 1.15 the lab lists two humans, the same body (the user's call,
2026-10-06: "the round one goes, the two low-poly ones stay"):

- **Human I** — the head and the neck after a low-poly bust,
  **"Lowpoly face model" by void** (sketchfab.com/void22), CC BY 4.0,
  changed (`data/bust-head.js`; BODY → Head: its own triangles 1:1, or
  fitted to our grid) — see "Human I" below.
- **Human II** — **"Low-poly Human Head" by Chermiful**
  (sketchfab.com/Chermiful), CC BY 4.0, changed (`data/human-head.js`).

Our own round sculpt (the build with no variant) is no longer listed; its
code stays — the bust's "fitted" head runs on its grid. Each credit is in
its data file, in the lab's blurb and here.

#### Human II

- **The data**: 8.6k points, 17.1k triangles, welded, stored quantised
  (Int16 points, Uint16 triangles, base64) — 200 KB. Scaled so its crown
  and chin meet ours (k = 0.218 m / its 0.766), face forward, upright.
- **1:1**: its own triangles are the head (`LifeKit.face.build({ mesh })`,
  no subdivision), each keeping its own normal (`facetsOf`), so at rest it
  looks exactly as made.
- **Changes to it** (`headData`): the opening under the jaw closed with a
  fan; the lips split — the row where they meet (y 0.500 ± 0.006 its
  units) gets copies for the triangles below, so the jaw parts them;
  triangles bridging the lips inside the mouth and its inner pocket are
  left out (our dark mouth, teeth and tongue are behind). The mouth line
  is straight for it (`curve: 0` — ours curves down at the corners, which
  sent the lower copies to the upper side).
- **Its eyes**: our eyeballs sit in its own openings (centres ±0.131,
  0.767; front at z 0.262 its units); its openings stay as made — the lids
  are **shells** on the eyeball (`lids`), the upper one turning down to
  blink (`eyeBlink*`, `eyeWide*` drive its angle); no lids in its skin.
- **Its hair**: its own triangles above a hairline (not the ears), lifted
  along their normals (1.5–6 mm).
- **Its neck**: ours, running up into its opening under the jaw.
- The face's other expressions (jaw, smile, frown, pucker, brows, cheeks)
  move its points through the same function as our grid's (`pointFrom`).

### Human I: a head after a bust (labs 1.13–1.14)

The bust's surface shaped our grid first (1.13, "fitted"), then its own
triangles became the head (1.14, "1:1", the default): `bustFit` samples
a field of radii from the head's centre (rays against its triangles,
smoothed for the smooth style); `bustNeck` slices its neck into our neck's
sections; `bustHeadTris` keeps its triangles above where the neck widens
into the shoulders; 1:1 cuts each into 121 on its own plane (`s: 11`) so
our lids and lips can move in its skin, each keeping its parent's normal.
Its eyes and mouth are ours, cut into its surface (it has none open);
the smile's and the jaw's pull is wider on it (`SOFT`), fading in under
the mouth line so its few long lip triangles don't crease.

## Człowiek III (1.6.0)

Realistyczny dorosły mężczyzna w slipach, osoba wymyślona (właściciel, 2027-01-02). `js/models/human/real.js`, w LifeKit pod `humanReal`; jedyny
parametr to wzrost.

- **Skąd**: siatka bazowa, kształty, kości i wagi MakeHuman (CC0), ułożone suwakami na wymyśloną twarz i budowę, zagęszczone raz (powierzchnia
  graniczna). Skóra (barwa, relief, szorstkość) liczona z położenia punktu na ciele: pory, zmarszczki, piegi, żyły, mieszki zarostu. Ten sam człowiek powstał
  najpierw w Blenderze; skrypty, które robią te pliki, są poza repozytorium.
- **Dane** (`assets/human/`, ok. 6 MB): `body.json` — kości, odwrotności wiązania, wymiary nóg, oczy, spis tablic; `body.bin` — położenia (16 bitów),
  normalne (8 bitów), UV, kości i wagi; tekstury 2048 px (`-color`, `-normal`) i 1024 px (`-orm`: R — cień w fałdach, G — szorstkość).
- **Wczytywanie**: definicja w LifeKit może mieć `load(step)`; studio woła ją przy pierwszym wyborze, a do końca wczytywania stoi poprzednia postać.
  W kodzie: `await loadReal()`, potem `LifeKit.build('humanReal', { height })`.
- **Pozy**: skóra zapisana jest w pozie spoczynkowej MakeHuman (ręce skosem), a kości mają zero w staniu z rękami wzdłuż ciała, jak u innych ludzi, więc
  `walk.js` rusza nim bez zmian. Różnica póz siedzi w odwrotnościach wiązania. Skóra odkształca się raz, ze swojej najlepszej pozy.
- **Kości** (59): te same 19 co u innych, obojczyki, po trzy na palec dłoni, palce stóp i osiem **połówkowych** (`halfUpperArmL`…): w barku, łokciu, biodrze
  i kolanie obrót w połowie drogi między rodzicem a dzieckiem. Wagi między rodzicem a dzieckiem przechodzą przez nie, więc zgięcie nie traci objętości.
  Ustawia je `settle()` po każdej pozie, razem z palcami stóp, które leżą na ziemi, gdy pięta się unosi.
- **Skóra**: MeshPhysicalMaterial z `translucent()` (uszy pod światło) i `skinLight()` (`js/render/skin/skin-light.js`: czerwień sięga za linię cienia dalej niż
  błękit). W szparze ust i nozdrzach nie ma połysku.
- **Slipy**: osobna bryła z wagami z ciała pod nią; wzór dzianiny, guma, lamówki i ścieg liczone z miejsca na materiale (`js/render/materials/cotton-knit.js`).
- **Włosy** (1.7.0; `hair.json`, `hair.bin`, 2,3 MB; `js/render/hair/strands.js`): głowa 46 tys. pasm po 8 punktów, zarost 17 tys., owłosienie ciała 17 tys.,
  brwi 2,5 tys., rzęsy 530. Pasmo to łamana w pozie spoczynkowej: nasada (16 bitów), dwie kości z wagą i przyrosty punktów po jednym bajcie (krok zestawu
  w `step`). W shaderze idzie za kośćmi swojej nasady (`boneTexture` — macierze kości jako tekstura, liczona w `settle()`), a wstążka zwraca się do kamery.
  - Pasmo cieńsze niż piksel dostaje szerokość piksela i krycie takie, jakie naprawdę ma, więc nie migocze. Włosy na głowie rysują się dwa razy: kryjąco
    (z daleka mniej pasm) i półprzezroczyście z miękkimi końcami; reszta tylko półprzezroczyście. Owłosienie ciała znika dalej niż 6 m, rzęsy — 4 m.
  - Połysk: dwa odbicia Kajiya–Kay (białe od powierzchni, zabarwione z wnętrza włosa) liczone dla każdej lampy (`js/render/per-light.js`).
  - Bujanie (`hairSwing`): masa na sprężynie ok. 6 Hz pchana przyspieszeniem czubka głowy, najwyżej 8 mm; rośnie z kwadratem odległości od nasady, więc
    krótkie boki stoją. Sztywność przyjęta dla krótkiej fryzury, nie z pomiaru.
  - Cień rzuca niewidoczna powłoka głowy odsunięta o grubość fryzury (`lift` w `hair.json`), nie same pasma.
- **Mimika** (1.8.0; `face.json`, `face.bin`, 0,4 MB; `js/models/human/real-face.js`): kształty min MakeHuman (CC0) pod nazwami z `face.js`, rozdzielone na strony,
  zagęszczone tak samo jak siatka i zapisane tylko tam, gdzie skóra się rusza. To morfy bryły głowy i jej wnętrza (usta, oczodoły — osobna część `inner`).
  - Mrugnięcie ma drugi kształt w połowie drogi (`eyeBlinkMid…`, siła 4k(1 − k)), bo powieka idzie po gałce, a nie na wprost. Wzrok w dół opuszcza powieki, w górę je unosi.
  - Zęby (28, szerokości z anatomii), dziąsła i język są zrobione od zera. Górne siedzą na kości głowy, dolne z językiem na szczęce, która obraca się o kąt dopasowany
    do celu „jawOpen”. Przy zamkniętych ustach są ciemne, bo nie każda lampa rzuca cień.
  - Brwi, rzęsy i zarost: każde pasmo zna najbliższy wierzchołek skóry i w shaderze dostaje jego przesunięcie i obrót; rzęsy obracają się wokół środka oka.
- **Życie twarzy** (mruganie, spojrzenia, nastrój, mówienie) jest wspólne dla wszystkich ludzi: `js/models/human/face-life.js`. Twarz Człowieka III jest też częścią `face`
  modelu, więc działa na niej skrypt ruchu ust.
- **W scenie i w grze** (1.9.0): prefabrykat `humans/humanReal`. Ma `needs: 'human'`, więc edytor, gra i świat najpierw wczytują jego pliki
  (`js/scene/needs.js`). Stoi i oddycha, mruga i patrzy; chodzenia ludzi jako zachowania sceny jeszcze nie ma.
  - **Wersja daleka** (`far.json`, `far.bin`, `far-color.webp`, 0,3 MB; `build(…, { detail })` poniżej 0,75): jedna bryła na tych samych kościach, 9 tys.
    trójkątów, z włosami, twarzą i slipami w teksturze, bez mimiki. Świat przełącza na nią od 12 m razy szczegółowość modeli gracza.
  - **Koszt z bliska** (okno wysokie na 640 px): 860 tys. trójkątów z metra, 670 tys. z 4 m, 400 tys. z 8 m. Większość to pasma włosów: pełne dobiera klatka do wielkości
    piksela, miękkie końcówki rzedną od 2 m i znikają na 10 m. Przy niższej szczegółowości modeli włosy są rzadsze.
  - Wskazywanie i obrys bierze niewidoczna kapsuła `pick`, a nie pasma. Cień pasma ustawiają sobie same (`userData.ownShadow`).
- **Doktor modeli**: `human/real`, `human/real-tpose`, `human/real-far` — poza zamrożona w zwykłe siatki, bez pasm włosów (`tools/doctor/sources/humans.js`).

## Oczy (1.5.0)

Materiał gałki ocznej `js/render/skin/eye.js` (`makeEye({ iris, pupil, seed })`, `pupilOf(materiał, mm)`, `pupilFor(luksy)`):
tęczówka leży w głębi za rogówką — promień patrzenia załamuje się na rogówce (1,336) i trafia w płaszczyznę tęczówki, więc
z boku źrenica przesuwa się jak w prawdziwym oku. Włókna, kołnierzyk, ciemny rąbek, białko z żyłkami ku brzegom; odbija mokra
rogówka (clearcoat). Wymiary: gałka 24 mm, tęczówka 12 mm, źrenica 2–8 mm (suwak **Źrenica**, domyślnie 4 mm). Ten sam materiał
w obu stylach. `pupilFor` — średnica źrenicy z oświetlenia (Moon i Spencer 1944); samoczynnej reakcji na światło jeszcze nie ma.
