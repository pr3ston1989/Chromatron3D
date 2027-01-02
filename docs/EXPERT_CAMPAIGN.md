# Expert campaign

The **Expert · 50** tab opens fifty hand-routed puzzles in `src/master-trials.js`.
Each includes an independently checked route, two opening clues and a later
clue that depends on the light reaching specific receivers. The third hint
button guides one move at a time using a verified solution.

The campaign is append-only. Its storage key is the fingerprint of the original
five trials (`zpwa0t`), so completing or skipping trial 5 also unlocks trial 6
for returning players. Keep the existing order and initial pieces unchanged.
Imported packs continue to use their full fingerprint.

### Trials 6–50

| # | Polish / English | Setting | Receivers | Tools in checked route |
|---|---|---|---:|---:|
| 6 | Jedna przesłona / One aperture | Polar Laboratory | 10 | 9 |
| 7 | Port tranzytowy / Transit hub | Prism Observatory | 10 | 10 |
| 8 | Negatyw / Negative | Heliostat Garden | 11 | 8 |
| 9 | Róża wiatrów / Compass rose | Crystal Grotto | 11 | 9 |
| 10 | Podwójny splot / Double helix | Abyssal Optics | 12 | 11 |
| 11 | Biały most / White bridge | Lens Sanctuary | 13 | 10 |
| 12 | Dwa echa / Twin echoes | Forge | 17 | 11 |
| 13 | Powrót czerwieni / Red returns | Polar Laboratory | 16 | 12 |
| 14 | Cztery przeloty / Four passes | Heliostat Garden | 18 | 10 |
| 15 | Rozeta widmowa / Spectral rosette | Crystal Grotto | 18 | 11 |
| 16 | Skok w ciszy / Silent crossing | Abyssal Optics | 18 | 11 |
| 17 | Drugi wytop / Second smelt | Spectral Forge | 16 | 10 |
| 18 | Bliźniacze orbity / Twin orbits | Prism Observatory | 17 | 10 |
| 19 | Cień gnomonu / Gnomon’s shadow | Heliostat Garden | 16 | 10 |
| 20 | Pod lodem / Under the ice | Polar Laboratory | 17 | 10 |
| 21 | Lustrzany kanon / Mirror canon | Lens Sanctuary | 16 | 10 |
| 22 | Suchy dok / Dry dock | Orbital Shipyard | 16 | 10 |
| 23 | Trzy pieczęcie / Three seals | Crystal Grotto | 18 | 12 |
| 24 | Przeciwprąd / Countercurrent | Abyssal Optics | 18 | 11 |
| 25 | Drugi obieg / Second circuit | Forge | 17 | 12 |
| 26 | Zerwana więź / Broken bond | Heliostat Garden | 17 | 11 |
| 27 | Katedra światła / Cathedral of light | Lens Sanctuary | 17 | 12 |
| 28 | Czwarta oś / Fourth axis | Prism Observatory | 20 | 13 |
| 29 | Linia opóźnienia / Delay line | Polar Laboratory | 20 | 13 |
| 30 | Martwe pola / Blind spots | Orbital Shipyard | 21 | 13 |
| 31 | Przypływ / Flood tide | Abyssal Optics | 20 | 12 |
| 32 | Ósmy promień / Eighth ray | Crystal Grotto | 22 | 13 |
| 33 | Trzy pryzmaty / Three prisms | Heliostat Garden | 21 | 13 |
| 34 | Cztery śluzy / Four locks | Orbital Shipyard | 24 | 13 |
| 35 | Splątane pary / Tangled pairs | Lens Sanctuary | 24 | 13 |
| 36 | Wspólny ton / Common tone | Forge | 21 | 13 |
| 37 | Dwa serca / Two hearts | Crystal Grotto | 24 | 12 |
| 38 | Trzy klucze / Three keys | Polar Laboratory | 24 | 13 |
| 39 | Echo fali / Wave echo | Abyssal Optics | 24 | 13 |
| 40 | Powrót widma / Spectrum return | Prism Observatory | 24 | 13 |
| 41 | Ciemny port / Dark port | Orbital Shipyard | 24 | 13 |
| 42 | Kontrapunkt / Counterpoint | Lens Sanctuary | 24 | 13 |
| 43 | Cztery sita / Four sieves | Heliostat Garden | 26 | 14 |
| 44 | Drugi brzeg / Far shore | Abyssal Optics | 26 | 14 |
| 45 | Wiatrak / Pinwheel | Prism Observatory | 26 | 13 |
| 46 | Kontrafala / Counterwave | Crystal Grotto | 26 | 13 |
| 47 | Wspólny wylot / Shared outlet | Orbital Shipyard | 26 | 13 |
| 48 | Piece widma / Spectral kilns | Forge | 26 | 14 |
| 49 | Podwójne halo / Twin halos | Polar Laboratory | 26 | 14 |
| 50 | Echo gwiazdy / Stellar echo | Lens Sanctuary | 26 | 14 |

<details>
<summary>Design notes with spoilers</summary>

- **One aperture** sends three white beams through the same filter from different angles. Pairwise colour sums constrain the returning paths.
- **Transit hub** shares one exit across three portals. A fourth entrance needs a separate exit for the return trip.
- **Negative** combines red and green before inversion. Two opposing beams through the same complementor must also produce different sums above and below it.
- **Compass rose** interleaves axial and diagonal spokes. Rotating a shared bender to fix one ray changes another.
- **Double helix** extracts the shared channel of two entangled mixtures. This powers a second pair whose two returns each complete two white receivers.
- **White bridge** runs a prism in reverse to assemble white light, then splits the combined beam.
- **Twin echoes** links two starbursts through a Doppler shift. Selective filters keep returning channels out of the wrong loop.
- **Red returns** recovers the common red channel from yellow and magenta. Both arms of an entangled pair must survive the return trip.
- **Four passes** revisits a central four-way bender from all four sides. Three loops change the colour and direction before each return.
- **Spectral rosette** sends opposed blue rays through one Doppler. Green from the top right completes the white receiver between two prisms.
- **Silent crossing** uses a portal to skip a zero-channel receiver. Its position determines which crystal the other arm of an entangled pair reaches at the moment of a colour shift.
- **Second smelt** feeds a two-channel result from an AND gate into a primary gate. The return loop completes two white crossings with different pairs of colours.
- **Twin orbits** feeds two inputs into one splitter. Opposite shifts create yellow and cyan paths which cross each other twice.
- **Gnomon’s shadow** filters all four arms of a white starburst. One of the green arms becomes magenta while the other crosses red twice.
- **Under the ice** shares an exit between perpendicular rays. The diagonal must reach a third cell on the portal line without illuminating either dark receiver.
- **Mirror canon** uses three timed colour shifts across two linked rays. The last Doppler changes the colour on a distant straight run.
- **Dry dock** uses the complements of red and blue to recover a third green ray from the intersection of cyan and yellow.
- **Three seals** reuses each secondary colour twice. Pairing the six inputs at three gates extracts red, green and blue.
- **Countercurrent** sends two beams in opposite directions through a shared portal and Doppler. Two dark sensors constrain the return route.
- **Second circuit** returns two beams to one prism on different diagonals. The lower bender also helps build white at the magenta input.
- **Broken bond** breaks the link between the two Doppler shifts so only one beam changes on the second pass.
- **Cathedral of light** uses two pairs of filtered spokes. The complements of their red and blue outputs supply a final green gate.
- **Fourth axis** needs four passes through the same multi-filter. The fourth axis returns cyan intact to the opposite corner.
- **Delay line** uses portal separation to place the colour change on the remote path between adjacent receivers. A second Doppler sets up a shared bend.
- **Blind spots** shields two dark targets with the backs of working mirrors. Two prisms send green towards opposite ends of a shared track through a Doppler.
- **Flood tide** starts the ordinary gate on yellow. Blue from its own circuit returns to a splitter and feeds both gates. The first now emits white, the second keeps red.
- **Eighth ray** feeds both upper diagonals of the burst back through a shared Doppler. Opposite shifts activate the four axial rays with cyan.
- **Three prisms** separates white, recombines the components in a second prism and splits them again. A Doppler converts two opposing rays to blue.
- **Four locks** uses four portals for six spans of a square. Each portal transmits light along both sides and one diagonal, keeping the six central crystals dark.
- **Tangled pairs** splits the first pair into two further entanglements. The outer arms return through two complementors and a shared bend.
- **Common tone** feeds two shifted copies of yellow to the same gate. A shared complementor recirculates the spare light to the sources.
- **Two hearts** couples two fixed starbursts. Filtered green returns horizontally through portals, enabling a second route that feeds cyan down from above.
- **Three keys** sends each secondary colour into two gates. Their three primary outputs cross at white while two of them share the yellow line.
- **Wave echo** staggers the first two Dopplers. One portal span sets the phase of a remote change before the two beams trade places on one diagonal.
- **Spectrum return** feeds cyan back through the first prism. White reappears below and the second prism shares its blue channel with the return path.
- **Dark port** stops white by complementing it but passes colour through the same cell vertically. Cyan later crosses the multi-filter horizontally.
- **Counterpoint** turns four red rays into two mixed pairs. The green and blue outputs of the primary gates run in opposite directions between two shared bends.

</details>

Run `node --test tests/master-trials.test.js` to check the routes, mechanics,
subsets and bilingual guides. For a slower search run
`node scripts/audit-master-trials.mjs`. It tests routes with up to two tools
from scratch, plus shorter subsets of each reference route with up to one
tool repositioned. Include trial numbers to narrow the search, e.g.
`node scripts/audit-master-trials.mjs 6 7 8 9 10`. Exit portals are also
tested beyond obstacles on the axes of lit entrances. The search does not
prove uniqueness, global minimality or difficulty for human players.

The search for trials 15–17 covered 3,535,516 layouts including repeated paths.
Run `node scripts/audit-master-trials.mjs 15 16 17` to reproduce it. The game
keeps the existing progress key. A player who passed trial 14 can start 15.

The same audit on trials 18–22 checked 3,010,314 layouts including repeated paths.
Run `node scripts/audit-master-trials.mjs 18 19 20 21 22` to reproduce it.
Passing or skipping trial 17 in a previous version unlocks trial 18.

For trials 23–27 the audit examined 12,585,089 layouts including repeated paths.
Run `node scripts/audit-master-trials.mjs 23 24 25 26 27` to repeat the search.
Existing saves with trial 22 completed or skipped unlock trial 23.

For trials 28–32 the audit examined 26,536,204 layouts including repeated paths.
Use `node scripts/audit-master-trials.mjs 28 29 30 31 32` to check the same search space.
The portal timing and feedback tests also check individual segments in the reference solutions.

For trials 33–37 the audit examined 23,072,220 layouts including repeated paths.
Use `node scripts/audit-master-trials.mjs 33 34 35 36 37` to rerun it.
Completing or skipping trial 32 in an existing save unlocks trial 33.

For trials 38–42 the audit examined 27,087,493 layouts including repeated paths.
Use `node scripts/audit-master-trials.mjs 38 39 40 41 42` to rerun it.
Completing or skipping trial 37 in an existing save unlocks trial 38.
The Wave echo regression test checks that a single opposite shift cannot
replace the two initial Dopplers.

### The final eight trials

An existing save with trial 42 completed or skipped opens trial 43. The
archived generator is independent of this campaign. To search for shortcuts
in the new chapter, run `node scripts/audit-master-trials.mjs 43 44 45 46 47 48 49 50`.
The audit ran 85,350,900 checks on trials 43–50, including repeated paths.
It found no shortcuts under those rules. This does not prove a global minimum
or uniqueness.

<details>
<summary>Optical principles for trials 43–50 (spoilers)</summary>

- **Four sieves** splits four feeds between four primary gates. Opposite
  outputs share a diagonal, with only the centre receiving all three colours.
- **Far shore** offsets one entangled ray with a portal. A shift in the lower
  arm changes the upper one after it has already turned.
- **Pinwheel** uses both faces of the pattern. Each corner redirects the
  centre's diagonal into a side and a second incoming beam out of the square.
- **Counterwave** lets opposing blue rays share a splitter between two prisms.
- **Shared outlet** uses one movable exit for three axes, then uses the
  fixed portals again on the return paths.
- **Spectral kilns** builds white in two Doppler loops and uses two gates
  to extract different pairs of channels without lighting the dark centre.
- **Twin halos** extracts green twice from intersecting starbursts. The
  outer benders also route individual channels from the side filters.
- **Stellar echo** returns filtered rays through portals to illuminate the
  same starburst diagonally. Its second phase lights all four axial paths.

</details>

### Challenge environments in 0.2.75

Expert, Paradox and Coupling use eight Blender dioramas. Each
has a daylight and a dusk view. The camera, key light, mist, workbench
finish and drifting particles are defined in `src/heritage-courts.js`.
The material pass in `src/court-materials.js` uses each scene’s baked
height and colour field to soften reflections near the shoreline. The
animated materials use the same reduced-motion clock as the board.

The four bearing walls around each challenge board are instances of one
Blender model. Their foot aligns with the quay at world Y = −3.70 m. Each
clocked light strip belongs to the lower wall, below the laser collectors.
Run `blender -b --factory-startup --python-exit-code 1 -P tools/blender/assets/court-foundations.py`
to rebuild `assets/models/scenery/court-foundations.{blend,glb}`. The GLB
holds all eight walls, each using three shared finishes and 1,376 to 3,388
triangles per side. Counts in the table cover the base landscape separately.

| Region | Landmarks | Base landscape triangles | Full optics kit |
| --- | --- | ---: | ---: |
| japan | Lanterns, swept eaves, hillside cherries and torii | 94,068 | 24,224 |
| greece | Olive trees, split limestone, terraced homes and domes | 89,629 | 29,128 |
| rome | Aqueducts, fountains, hillside arcades and cypresses | 89,971 | 25,990 |
| nordic | Snowy firs, timber lodges and a rigged, embroidered sail | 77,316 | 23,520 |
| cyber | Neon docks, planted roofs and an elevated railway | 70,030 | 19,920 |
| steam | Turning flywheels, condensers and reed beds | 69,276 | 34,046 |
| springs | Lotus tortoises, giant mushrooms, a windmill and cascades | 92,060 | 26,492 |
| ink | Outside stairs, conservatories and a cel-shaded skyline | 75,668 | 27,916 |

The two landscape scripts share the folded leaves, garden beds and
headlands in `tools/blender/assets/court_gardens.py`. Each base landscape
stays within 96,000 triangles, including the distant shores. Only the
plant surfaces use the foliage shader and its reduced-motion clock.

`tools/blender/assets/court_coasts.py` builds the inhabited shores and
two continuous watersheds. Each region has its own valley spacing, height,
crest material and seed. Model the gullies and talus in the same angular
frame so the cliffs stay connected when the camera rotates. The shader in
`src/court-light.js` scatters light according to altitude and distance.
The low passes fill with mist before the upper slopes.

The Spring Isles use `tools/blender/assets/court_islands.py` in both the
base and the district export. Moving heads, lifts, prisms and clouds use
the pivots in `src/court-workshops.js`. Keep the head bearings aligned
with the necks when moving the animals. The spectral colours live in the
mesh. The floating trail is scenery and does not change any light paths.

The Nordic and Greek villages are part of the base landscape. Their
timber jetties and stone walkways belong to the second mesh, so rebuild
both when moving a village. The shared Strata material adds fine bedding
and mineral veins only on natural rock. The shader uses the same survey
as the quay without adding a separate texture or a lighting pass.

The second mesh, `assets/models/scenery/district-<region>.glb`, adds a
maximum of 32,000 triangles to the active shore. It shares the foundation
origin with the base mesh. Both meshes enter the same lighting pass and
reflection bake. Each region uses its own approach to the workshops.

| Region | Near the board | Across the channel |
| --- | --- | --- |
| Japan | Water mill, bamboo rails and tea houses | Arched bridges and tiled watch keeps |
| Greece | Solar astrolabe, mosaic thresholds and beacon stairs | Colonnades |
| Rome | Gilded eagle, pennants and water channels | Two tiers of arched aqueducts and watchtowers |
| Nordic | Working crane, shields and a stepped landing with mooring posts | Paired boathouses below snow ridges |
| Cyber | Koi projection, platform shelters and vents | Elevated links between antenna towers |
| Steam | Power press, valve chests and feeder pipes | Trussed pipe crossings |
| Springs | Ferris wheel, enamel pipes and tortoise gardens | Floating platforms, rainbow stars, clouds and cascades |
| Ink | Newspaper office, revolving globe and kiosks | Suspension bridges with stepped towers |

`court-districts.py` imports `court_workshops.py`. The latter exports the
moving finishes under `Moving <pivot> <finish>`. These parts are omitted
from the static reflection and shadow bake. The corresponding pivots and
lighting in `src/court-workshops.js` use the foundation coordinate frame.
The foreground mill and crane face the open channel. The fantasy courts
reserve their eastern apron for a single dedicated landmark.
`src/court-weather.js` uses instanced wings, bodies and light particles.
The scenery clock also pauses these effects in reduced motion mode.

The daytime bake also writes a shared 512 × 512 terrain field. Red encodes
height, green stores horizon occlusion and blue stores local land coverage.
`src/court-ground.js` samples it in world space to shade contact edges and
shallows. Both time variants use the same texture. Keep the daytime ID in
the bake command when editing ground geometry.

`src/court-light.js` adds low mist over the channels and aerial perspective
along the line of sight. At 2048 shadow texels and above, a five-point
blocker estimate controls a 16-tap disk on the landscape. The 1536 preset
keeps standard PCF. Match the 46 m width and 67.5 m depth of the shadow
frustum in `src/main.js` when changing the light. The playing surface and
optics keep their own shaders. Reflection probes measure shelter at the
actual top surface and leave out moving trains, flywheels and mill sails.

`src/challenge-route.js` alternates historical and fantasy locations in groups
of four. The light changes on the next visit. Each location appears six or
seven times per pack. Visual routing does not enter the progress fingerprint.

Each file under `assets/models/workshops/court-*.{blend,glb}` contains four
complete meshes (mirror, emitter, receiver and wall) and 19 fitted housings.
The latter share the game's working glass, jaws or mechanism. The kit column
counts the Blender set once. Only used devices are drawn, with a 1.05
horizontal scale for instruments and a 0.78 m beam axis. The receiver lens,
incident meter and lock have separate materials. The custom mirror aperture
defines the shape of the real-time reflection. Inventory icons are local
transparent WebPs rendered with Three.js from the same GLBs. Set
`CHROMATRON_CHROME_PATH` when using a local Chrome instead of Playwright's
bundled Chromium.

The separate `assets/models/scenery/court-life.glb` contains 13 movable
parts (14,176 triangles across the whole library). Only the local actors
are attached to the scene. The wave uniforms follow the two Greek hulls.
Wind deforms the Japanese carp and the flags at the Roman market. Two
eagles glide over the Nordic shore. The four fantasy settings have air
taxis, a propeller-driven airship, balloons and helicopters. The moving
parts are authored in `court-life.blend`. The time and path mapping is in
`src/court-life.js`. Reduced motion resets all poses to time zero. If the
actor file is unavailable the court remains playable.

The eight courts also have local light fixtures. Hanging lanterns mark the
Japanese bridges. Armillary spheres stand on the Greek terrace and water
wheels turn beside the Roman aqueducts. The Nordic braziers flicker above
the quay. The other four courts use neon prisms, piston pumps, flower
pinwheels and rooftop searchlights. Each fixture has a fixed support and
a moving part in `assets/models/scenery/court-beacons.blend`. The GLB has
10,040 triangles across all 16 parts. `src/court-beacons.js` instances
only the local pair at four sites, driven by the existing scenery clock.
Four light positions feed the local shading in `src/court-light.js`.
The light pools and highlights follow the fixtures without additional
shadow maps. The same shader adds wood grain and sky glints on metal.

Each workshop in `assets/models/workshops/court-<region>.blend` has 23
instruments. The metal casing stores cavity and albedo in vertex colour.
Its first UV pair supplies roughness and metalness per face. The exported
GLB and `courtMetal` shader must agree on this convention. The active
glass, signal ports and the silvered mirror plane use separate materials.
Run the portrait step after a change to the casing or its finish.

The opaque sea renders after the shore and before the far sky. A strict
depth comparison keeps the original tie-break at the waterline. This
leaves the water samples and reflection resolution intact.

Rebuild from the repository root with Blender 5.3 and Node.js.

```sh
blender -b --factory-startup --python-exit-code 1 -P tools/blender/assets/heritage-courts.py
blender -b --factory-startup --python-exit-code 1 -P tools/blender/assets/fantasy-courts.py
blender -b --factory-startup --python-exit-code 1 -P tools/blender/assets/court-instruments.py
blender -b --factory-startup --python-exit-code 1 -P tools/blender/assets/court-life.py
blender -b --factory-startup --python-exit-code 1 -P tools/blender/assets/court-beacons.py
blender -b --factory-startup --python-exit-code 1 -P tools/blender/assets/court-canopies.py
blender -b --factory-startup --python-exit-code 1 -P tools/blender/assets/court-districts.py
node tools/render-court-portraits.mjs
node tools/bake-scenic-probes.mjs japan greece rome nordic japan-dusk greece-dusk rome-dusk nordic-dusk
node tools/bake-scenic-probes.mjs cyber steam springs ink cyber-dusk steam-dusk springs-dusk ink-dusk
```

Files in `assets/models/scenery/court-*.{blend,glb}` share the same 12 m
vertical offset. A rebuild of one region takes an optional argument such
as `-- japan` and needs both lighting probes. Keep the 15×15 field clear.
The previews in `public/art/sectors/{master,paradox,coupling}-N.webp` show
initial puzzle states, numbered from one. All 150 were captured from the
game’s Ultra canvas with reduced motion and scaled to 768×432.

### Landmark sources for the original eight environments

Run `blender -b -P tools/blender/assets/corner-corbels.py` for the eight corner models
in `assets/models/scenery/*-corbel.{blend,glb}`. The saddle, fittings and lighting
share five material passes across four instances. Each mesh fits a 2,600 triangle
budget. The heel starts 3.50 m below the playing surface. The loader in
`src/station-gallery.js` seats each bracket on a chamfer, and `src/gallery-light.js`
uses the biome clock for local lighting and motion.

Rebuild the eight support galleries with `blender -b -P tools/blender/assets/pier-galleries.py`.
Each GLB supplies one side of the deck, repeated on four sides with a shared
mesh. The models use 4,888 to 6,712 triangles per side. When moving a lamp,
update the corresponding position and light profile in `src/gallery-light.js`.
The shaders approximate light reflected onto nearby terrain and docks using
the closest lamp on a folded quadrant of the deck.

Rebuild both amethyst beds, the pressure dome and the casting line with
`blender -b -P tools/blender/assets/biome-landmarks.py -- grotto-crystal-fan grotto-crystal-seam abyss-observatory forge-casting-line --preview`.
The gallery instrument has its own script at `tools/blender/assets/grotto-survey.py`.
Editable scenes and runtime GLBs share `assets/models/scenery/`. The five
models cost 3,930, 3,188, 5,460, 5,086 and 2,712 triangles respectively.
The dome sweep, crystal reflections and induction coils use the existing
scene clock, which stays at zero when motion is reduced.

These assets remain in the tutorial and classic environments.
Run these commands from the repository root with Blender 5.3.

```sh
blender -b -P tools/blender/assets/kepler-dock.py
blender -b -P tools/blender/assets/station-edge-machinery.py -- --dish-only
blender -b -P tools/blender/assets/biome-landmarks.py -- heliostat-optical-collector frost-optical-lab sanctuary-collimator --preview
blender -b -P tools/blender/assets/sanctuary-highlands.py
blender -b -P tools/blender/assets/shipyard-refit.py -- --refit-only
```

The dock is in `assets/models/benchmark/kepler-service-dock` (25,048 triangles).
The other six assets are in `assets/models/scenery/` (2,828, 4,012, 5,104,
4,084, 41,392 and 28,480 triangles in command order). Each includes a Blender
source and a GLB. The moving parts retain the rigs and pivots used in the game.

## Archived generated campaign

Withdrawn from the playable atlas after player feedback about repetitive puzzles. The generator and regression fixtures are retained for reference.

### Archived chapters

| # | Chapter (PL / EN) | Focus | Levels |
|---|---|---|---|
| 1 | REFLEKSY / REFLECTIONS | routed mirror chains, tight walls, one baffled launch | 1–10 |
| 2 | ZGIĘCIA / BENDS | benders, mixed mirror/bender optics, twin emitters | 11–20 |
| 3 | ROZDZIELENIA / SPLITS | splitters feeding two targets, constrained arms | 21–30 |
| 4 | WIDMO / SPECTRUM | Doppler shifts, filters and prism dispersion | 31–40 |
| 5 | SPLĄTANIE / ENTANGLEMENT | tanglers, teleporters, additive white/magenta/cyan targets | 41–50 |

Every level moves 3–5 optics from the tray. Boards are 15×15 and carry
between 13 and 30 fixed walls/conduits; later chapters combine more colours
and more simultaneous beams.

### Difficulty review of the archived levels

All 50 start unsolved, and removing any single placed instrument from the
provided route breaks that route. The first chapter requires 3–4 instruments
and one receiver per puzzle. Chapter three requires 4–5 instruments and two
receivers on every board. Chapters four and five vary from one to three
receivers and introduce colour conversion, decomposition and entanglement.
These are five teaching tiers based on mechanics. Individual puzzle times and
relative human difficulty within a tier have not been measured.

### Archive regression checks

Every fixture contains a solution. CI checks the archived routes in the gameplay engine.

- `validateLevels()` accepts all 50 (unique cells, legal types, 0–14 grid).
- `verifyPuzzleSolution()` reports `valid`, `won`, no truncation, no
  unsupported interactions, and the exact target colour.
- The untouched board does **not** already win.
- Every movable optic is used; a solution cannot silently omit one.
- Three bilingual hint tiers (PL/EN) exist for every level. The first two are
  authored; the third names the first move of the verified route, and the live
  hint assistant advances it from the player's current board state.
- No level has a winning layout that omits one optic within a bounded search
  (300,000 solver checks per level, plus wall-hardening during generation).

The bounded search is a strong regression gate, not a mathematical proof of
unique solutions. It is intentionally re-run in the generator, not on every
unit test, because it is expensive.

### Historical generation pipeline

The archived generator builds levels from routes.

```
scripts/generate-expert-levels.mjs   roster + bilingual titles/hints
scripts/design/core.mjs              seeded RNG, solver, shortcut search, hardening
scripts/design/families.mjs          route-first family builders (turn/twin/splitter/prism/tangler/teleporter/additive)
src/optics.js                        the renderer-independent engine used for every check
```

Regenerate the whole pack with:

```bash
npm run generate:expert
# equivalently: node scripts/generate-expert-levels.mjs
```

It writes `src/expert-levels.js` (`EXPERT_CHAPTERS`, `EXPERT_LEVELS`) and takes
roughly 8–12 minutes on a laptop; each level gets up to 40 seeded attempts.
Useful flags:

```bash
node scripts/generate-expert-levels.mjs --limit=3 --out=/tmp/sample.js
```

Seeds derive from the roster number, so repeated runs are deterministic as
long as the family builders and roster stay unchanged. If you edit a roster
entry, re-run the full generator and then `npm test`; a level is never
accepted because "it looks right" — only because its route, solver and
shortcut gates pass.

### Notes on the archived designs

- **Route-first.** A laser is placed, a turn/event route is walked, the target
  is dropped at the route's exit, and only then are movable optics assigned.
  That is why every emitted solution is provably playable.
- **Families** enforce different optical events, so the pack cannot collapse
  into 50 mirror mazes. The roster fixes the chapter and mechanic mix, not a
  single template.
- **Hardening** blocks each discovered one-optic-omitting shortcut with a wall
  that is never on the authored path. If hardening cannot block a shortcut,
  the attempt is discarded.
- **Baffled launches.** Many levels place an absorbing wall beside the emitter
  so the first movable optic must sit directly in the beam. A handful of
  levels deliberately route freely instead; variety is part of the roster.

### Rebuilding an archived fixture

1. Add a roster entry in `scripts/generate-expert-levels.mjs` with `ch`, `n`,
   `pl`, `en`, `dp`, `de`, `build` and family options.
2. Give it a distinct title and a description that matches the actual
   mechanic and target colour.
3. Run the generator and `npm test`.
4. Check the generated fixture in `tests/expert-levels.test.js`.
   The archived fixtures have no tab in the game.

If a level cannot be generated, do not lower the gates to force it through.
Change the family options (fewer turns, different colour, more walls) or move
the idea to another family.

## Challenge scenery

The eight courts share a footing under the board and have individual ridgelines.
In Blender, run `blender -b -P tools/blender/assets/court-foundations.py` for the
footing kit. Rebuild the scenery after changing the coastal or district meshes
with `blender -b -P tools/blender/assets/court-ridgelines.py`. Append
`-- greece nordic` to rebuild only those regions. The script samples the
existing ground by ray casting and writes editable scenes and paired GLBs
under `assets/models/scenery/`. The game loads just the current region.
Each ridgeline uses at most two draws and 18,000 triangles. Tree motion and
window lighting share the court clock, including its reduced motion setting.
The upper trim in `tools/blender/assets/court_finials.py` follows the local
origins and rotations of the eight districts. It shares the static framework
and city window batches so the trim never sways with leaves or creates
an additional material for every building.

After exporting the GLBs, run `node tools/bake-scenic-probes.mjs --courts`
to refresh the eight terrain maps and sixteen water reflections. The offline
survey samples vertex colours and skips moving machinery. In each terrain map,
red stores elevation in steps of 0.125 m from a datum of −10 m, green stores
local shelter, blue stores land coverage and alpha stores the fraction of light
retained beneath trees and structures. Water reflection probes keep their
separate −27 m datum. Both passes reuse the textures already sampled in game.

The market, carp streamers, air taxis and helicopters retain their animation
rigs. `src/court-life.js` submits repeated parts together by geometry and
finish. Market stalls and poles keep static matrices while cloth and rotors
update once per animation time, including when a mirror sees the quay.

The second UV layer of the bearing walls stores hinge centres in metres.
Keep the first UV layer when exporting. Zero in the second coordinate marks
fixed trim. The solar rays, lamps, gauge needles and petals are animated in
`src/court-dials.js` using the existing clock and the same three wall draws.

The same Blender export includes one `Crown_<region>` mesh per shore.
Run `blender -b --factory-startup --python-exit-code 1 -P tools/blender/assets/court-foundations.py`
from the repository root to rebuild both the GLB and the inspection scene.
`court_corners.py` models the socket, load-bearing cheeks and lamp in metres.
UV0 holds the two surface coefficients. UV1 carries emission and the movable
tips of the Roman fire. The four corners share one instanced draw, including
the landing pads for the Greek orreries and Nordic fire baskets. If moving
these piers, check the sockets in `src/court-beacons.js` and run the ray
contact tests in `tests/court-beacons.test.js`.

Planar mirrors keep their full render targets. `src/mirror-reflections.js`
uses the padded sampling rectangle for a separate, conservative sphere
test before Three collects the virtual camera's draw list. Each nested
reflection starts with the original layer masks. Effects with disabled
frustum culling bypass this test. Check nested and interrupted renders at
160, 320 and 512 pixels with `node --test tests/mirror-window.test.js`.

## 0.2.95 · Architecture along the second bank

Each of the eight challenge environments now has one articulated `hall-<region>.glb`
alongside its editable Blender file in `assets/models/scenery/`. The bridge
and roof seats use the same metre grid as the court and district. For example,
the pressure gauges sit on the pipe bridge supports, and the station vaults
span the elevated track. The optical deck is 12 metres above the export origin.
Each landmark uses one vertex-coloured mesh. UV0 stores
roughness and metalness. UV1 stores emission and sky exposure.

To rebuild from the repository root, run these steps in order.

1. `blender -b --factory-startup --python-exit-code 1 -P tools/blender/assets/court-halls.py`
2. `node tools/bake-court-radiance.mjs`
3. `node tools/bake-scenic-probes.mjs japan japan-dusk greece greece-dusk rome rome-dusk nordic nordic-dusk cyber cyber-dusk steam steam-dusk springs springs-dusk ink ink-dusk`
4. `node --test tests/court-halls.test.js`

The colour, depth and ink passes use the same low camera projection in
`src/court-depth.js`. It lowers the viewer's outer bank as the camera approaches
the waterline. The optical platform and the opposite skyline stay in place.
For heavily overlapping static surfaces, the depth pass reuses the visible
mesh's geometry and the field cut in `src/court-materials.js`. Keep animated,
cutout, transparent and polygon-offset surfaces out of this pass. When
changing the list, compare fixed-clock frames with the `Quay depth` children
visible and hidden at the same camera pose, including the low orbit.

For the optional WebGL 2 comparison on a desktop GPU, set
`CHROMATRON_PROFILE_SHORE=1` and run
`npm run test:e2e -- e2e/court-depth.spec.js --workers=1`. The test renders
eight ordinary campaign levels at 1366 × 768 with the Ultra preset. It checks
the entire colour buffer in both poses and reports the upper median of
18 timed draws per variant, including a one-pixel GPU readback. The reported
times describe rendering on the local device and are never CI pass criteria.

### Entrances under the optical deck (0.2.96)

Each of the eight districts has a separate doorway at the end of its paths.
The four landings share one instanced mesh, between 1,208 and 2,436 triangles
per instance. The first UV pair carries roughness and metalness. The second
stores lit glass and local lamp falloff. In `src/court-entries.js` the same
scenery clock drives the glazing and a projected pool on the steps and paving.
The latter is an approximation, with no additional shadow cameras.

Run `blender -b --factory-startup --python-exit-code 1 -P tools/blender/assets/court-foundations.py`
from the repository root. This imports `court_entries.py` and rebuilds
`assets/models/scenery/court-foundations.blend` and its GLB. Then run
`node --test tests/court-entries.test.js tests/mirror-window.test.js`.

The extended depth pass covers rigid, opaque trim in six districts. Springs
and Ink keep the smaller set. Planar mirrors skip only the duplicate depth
meshes since the colour pass already writes depth inside the scissor.
Keep moving parts, decals, transparency and instanced doors out of that pass.
Use the full-buffer test above when changing this selection.

### Regional collector mechanisms (0.2.97)

The eight challenge districts share their rail dimensions with the original
decks. Each district selects its own outboard mechanism in `src/collector-trim.js`.
A fan, compass, laurel clasp, shield, accelerator, flywheel, flower and flash
fit on the same pair of bearings. Blender marks moving vertices in UV1.
`src/collector-drive.js` drives them from actual edge contacts. The idle
glow follows the district and dusk setting. Glazing carries the incoming
colour while the metal catches a softer reflection. The three batches still
contain 60 rail sections, four corners and eight mechanisms.

Rebuild with `blender -b --factory-startup --python-exit-code 1 -P tools/blender/assets/collector-kit.py`.
The script imports `collector_courts.py` and writes the editable Blender file
and GLB to `assets/models/scenery/`. Run `node --test tests/collector-field.test.js`
to check all poses, including pressure travel, clearance and buffer reuse.

The point light loop now rejects fragments beyond a finite light's range
before evaluating the lighting model. Infinite lights, point shadow samplers
and the cutoff boundary retain the Three.js path. The contact pass keeps
all depth samples and skips the HDR lookup only for a zero weight. For a GPU
comparison, freeze animation, switch both conditions off and on with the
same scene and compare the entire RGBA buffer. Use a single laptop power
profile. Measure mouse selection separately from static rendering.

### Wildlife and service flights (0.2.98)

The eight campaign environments and the eight challenge districts have
separate visitors. Dusk variants retain the local species or airframe.
The formation banks around the landscape or follows the orbital docking
lanes in world space. There is a quiet interval
between passes. The second pass reverses the circuit. No visitor participates
in optical ray tracing, picking or shadow casting.

Rebuild with `blender -b --factory-startup --python-exit-code 1 -P tools/blender/assets/visitors.py`.
The editable paint slots live in `assets/models/scenery/visitors.blend`.
The GLB bakes paint and cavity into vertex colours. Its second UV channel
stores the joint and lamp weights for `src/visitors.js`. The two wings,
tail, propellers, bearings and exhaust move in the vertex shader.
The renderer reuses a single instanced mesh for up to three travellers.
Performance mode and reduced motion park the entire formation.

Run `node --test tests/visitors.test.js` to validate all profiles and
clearance during camera movement. Check real frames at the standard orbit
and overhead, including the first five seconds of play. A visitor must
clear the optical volume in projection as well as physically. The safety
margin includes the wing sweep and the change in exhaust length.
### Grounded galleries and quays (0.2.99)

The 16 shoulder models in `assets/models/scenery/abutments.blend` install
in pairs on the four elevations. Rebuild the editable file and the GLB with
`blender -b --factory-startup --python-exit-code 1 -P tools/blender/assets/abutments.py`.
Each model has one primitive and at most 2,650 triangles. Blender bakes
cavity colour, machining coordinates, roughness, metal and lamp flags.

`src/abutments.js` seats the shoulders on gallery piers, docking racks or
the court parapet. The six terrestrial galleries share their terrain height
texture with the rock toes. Only the bottom 3.1 metres can stretch down.
The paths, lamps, stairs and playable volume stay clear. The eight copies
share one draw in the main view and add no shadow casters.

The soil, paving and dock finishes use the existing material samples.
Cinematic and Ultra use the existing depth resolve for contact shading.
Day and dusk in the eight challenge districts now have their own air colours,
independent of the optical bench. Run `node --test tests/abutments.test.js`
to check footprints against the terrain surveys, late texture loads, bench
colour stability and the 24 light settings.

### Moving pier details (0.2.103)

The same Blender command also builds `tools/blender/assets/pier_details.py`.
The third UV set holds the joint number and the local pin on each vertex.
For fans the node also carries the spindle height, depth, upward tilt and
turn rate. The blades and their normals turn together, with the lamp response
and fan speed following the fraction of matched receivers. No frame updates
are required for the instance buffers. Performance and reduced motion use a
rest pose and a steady lamp response. Each version uses one instanced
draw. The standard models retain the 2,650 triangle limit per shoulder.

Append `-- --ultra` to the Blender command for the detailed castings in
`assets/models/scenery/piers/`. Each has a separate GLB and the same joints
as its base. The Ultra models switch requests only the active location and
reuses its geometry on return. A late load cannot replace a different
location or a manually selected standard model. The castings range from
4,010 to 7,682 triangles per shoulder, eight copies per visible world.

At shallow camera angles the six watershed meshes and the background now
sample the same layer of mist from the viewing direction. Verify this seam
on the frost and forge boards by lowering the camera towards the horizon.

### Landmark composition in 0.2.104

The eight original regions each have a separate Blender scene and GLB in
`assets/models/scenery/vistas/`. Run Blender with `-b --factory-startup
--python-exit-code 1 -P tools/blender/assets/vistas.py` to rebuild them.
For a single model append, for example, `-- frost`. Positions are surveyed
in metres and exported directly into the game world. The optical table
is at height zero. The game loads one mesh for the active region, using
baked cavity colours, per-face roughness, metallic finish and running lights.

The challenge harbours use their existing coast and hall batches. Rebuild
the four historic coasts with `heritage-courts.py`, their four fantasy
counterparts with `fantasy-courts.py` and the separate upper storeys with
`court-halls.py`. These scripts also accept a list of region IDs after
`--`. Check the west approach to Coupling 1 and the south approach to
Paradox 5 at minimum pitch. The sightline should clear the boat ribs and
the tube bundle, revealing the entrance and both flanking bays. The new
south drive turns about (0, 10.284, 19.44) in the quay's Y-up frame.
The west boat slip has no chimney, eaves or bell tower.

### Working architecture and landscape light in 0.2.105

Run both Blender scripts from the sections above, then rebake the harbour
lighting with `node tools/bake-court-radiance.mjs` and the reflections with
`node tools/bake-scenic-probes.mjs --courts`. The latter also generates the
day and dusk contact fields. No player data is used during baking.

`tools/blender/assets/scenic_joints.py` records each part's pivot and
unit axis in the exported mesh frame. The first two UV sets still hold
the material finish. UV2 contains rate and excursion. Zero rate marks
fixed parts. For moving parts, positive excursions rock in radians, zero
rotates continuously and negative values slide in metres. Only the colour
draw moves the part and writes its depth. The cached sun shadow, static
depth prepass and offline surveys omit moving triangles. There are no new
per-part draw calls or frame-by-frame updates of model buffers.

In Ultra and Cinematic, the existing depth pass also grades sunlight
between the camera and the landscape. The projected playing surface is
excluded. Inspect the rotating turbine in Chromatron 2–32, the hoist in
Chromatron 4–9 and the pressure needles in Paradox 5. Turn on reduced
motion to check the rest pose. Run `node --test tests/scenic-joints.test.js
tests/vistas.test.js tests/court-halls.test.js` for the swept bounds.

At low pitch, `src/court-depth.js` now applies the near-bank offset along
the view direction. Its transition spans 9.8 metres. When adjusting the
camera, check the nearest cherry trees on Paradox 10, the boiler on
Paradox 5 and the slipway on Coupling 1 from a wide, shallow angle.

For the Ultra and Cinematic focus pass, check a turbine blade against
space in Chromatron 2–32 and the brass frames against the greenhouse in
Chromatron 1–39. The filter uses the projected height at each surface
and the distance from the optical field. A change of viewing angle can
bring a landmark into focus while the ridge stays soft. Samples across
a depth discontinuity are rejected in both directions. Use
`node --test tests/scene-relief.test.js` to check the camera scale.

### Light inside the landmark models (0.2.106)

Inspect Coupling 1 from the harbour for the lit side galleries of the
boat sheds. In Paradox 5 follow the index below the manometer. Opposite
banks use either a looped copper feed or two fluted exhaust cowls. In
Chromatron 4–9 the drum winds with the diving bell. At 0.5 m radius,
1.63 radians of drum motion match the 0.815 m excursion of the bell.

Run Blender in background mode with `-P tools/blender/assets/court-halls.py`
and then `-P tools/blender/assets/vistas.py`. Each export bakes a 1.8 m
local light field in `scenic_joints.py`. A lamp and its receiver must
share a rigid frame and a clear line of sight. The glTF attribute
`_spill` packs three square-root RGB bytes in one float per vertex.
`src/scenic-joints.js` decodes the bytes before interpolation. The
existing static probes provide broader illumination. Rebuild them
after changes to the courtyard models with
`node tools/bake-court-radiance.mjs` and
`node tools/bake-scenic-probes.mjs --courts`. Run
`node --test tests/scenic-joints.test.js` to validate the attribute,
movement and clearance. Check the linked WebGL programs locally with
`npm run test:e2e -- e2e/abutments.spec.js --workers=1`.

When turning the camera across the negative Z direction, inspect the
upper sky in Paradox 5. Cloud, smoke and aurora noise wraps at a full
turn. Run `npm run test:e2e -- e2e/sky-meridian.spec.js` to compare
the two sides of the seam in all six atmospheric shaders.

### Background flight, 0.2.107

Rebuild the sixteen visitor masters and the packed GLB with Blender in
background mode using `-P tools/blender/assets/visitors.py`. The masters
retain their editable paints. The runtime shares one instanced draw for
up to three escorts including the leader. Each mesh stays below 1,950
triangles. TEXCOORD_0 carries roughness and metalness, TEXCOORD_1 carries
the articulation index and lamp mask. Index 7 controls the feather fan.
The material reads the scene's key light for thin wing edges.

Tune excursions, height, bank and spacing in `src/visitors.js`. The nose
must track the tangent, including the return pass. Run `node --test
tests/visitors.test.js` for alignment, geometry, board exclusion and
projected framing. Verify visibility against actual scenery in Ultra as
well. The projection test does not know about occluding roofs or cliffs.
Run `npm run test:e2e -- e2e/visitors.spec.js --workers=1` for live
shader compilation, resizing, reduced motion and performance mode.

### Perimeter mechanisms, 0.2.108

The precision models option (enabled in Ultra) loads the sixteen heads
from `assets/models/scenery/collector-heads.glb` on first use. Rebuild
that file and its editable Blender masters using `blender -b --factory-startup
-P tools/blender/assets/collector-kit.py -- precision`. Omitting the final
argument builds the original lightweight rail kit. Per head the higher
setting uses 2,036–2,858 triangles. All eight instances share one draw.

Each intact bearing uses the same motion IDs as the base kit. The packed
UV0 contains the integer finish index plus half the fixed glazing bounce
in X, and cavity in Y. UV1 carries the mechanism and hinge. A spring load
and integrated wheel angle are updated per bay on the existing clock.
Check the unlit flywheel in Paradox 5 and the paired pressure gauges in
Chromatron 4–9. Verify the return to stationary geometry with reduced
motion and Performance. Run `node --test tests/collector-field.test.js`
and `npm run test:e2e -- e2e/abutments.spec.js --workers=1` locally.

### Outboard profiles and finish, 0.2.109

The precision export now includes a distinct return profile on each
collector and a short contact bake between fixed parts. The largest
head is the Observatory relay at 3,044 triangles. In the fragment shader,
compress metal highlights before adding the incident beam so the signal
is legible on a bright surface. Check the frost exchanger and the Greek
sunburst with the inspection lens. On Paradox 10, motion ID 9 folds the
ribs and paper around the same pin. Base meshes still use the vertical
stroke. The test samples the full folding range at the board edge.

### Keeping the close camera clear (0.2.110)

The desktop orbit uses a variable near plane on approach. Its limit is the
nearest camera-space depth of the deck, extended for all eight collectors,
the support rim and raised optics. Resolve this after applying pan. Normal
and overhead framing keep the original 0.1 m plane. This uses the same
projection for architecture, moving parts, outlines and depth without an
extra raycast or pass. For a regression check on Paradox 7, zoom toward
the near left district tower and hold Z over the lightning emblem. The
moving dishes must stay out of the close view. Home restores the full view.

Run `node tools/check-close-view.mjs` to test the animated GLB landmarks
at eight sampled poses, looking at three points on each collector. The
offline check includes both sides of each face and omits the low-angle
shader deformation. Pair it with captures of the actual Ultra scene.

## Comparing attempts on desktop

Press **K** or use the stacked boards beside Undo to compare the live
position with three saved attempts per puzzle. Each diagram uses the same
beam trace as the game. A white centre marks a matched target. Amber corners
mark cells where the saved tool or angle differs from the current board,
including empty cells left by a move. The number counts cells, not moves.

Layouts stay in the local profile across puzzle resets and app restarts.
Slot A also opens existing checkpoints in long Archive puzzles. Replacing
or deleting a slot requires confirmation. Loading an attempt is one
undoable edit (**Ctrl+Z**) and leaves hints and credits alone. Only movable
tools are stored. Comparing attempts does not run a solution search.

### Beam map (0.2.112)

Press **T**, click the beam icon on a receiver or open a thumbnail in **K**.
The map shows
the current puzzle and any valid saved layouts in the same orientation.
Use **R**, **G** or **B** to isolate a component of the existing trace.
**0** restores RGB. Opposing rays have separate arrows. A change of colour
does not imply another instrument, and portals have no connecting line.

Choose a crystal or use **Left** and **Right**. Its amber frame follows
the same cell across layouts. The two counters cycle through receivers
missing a channel or receiving extra light in the selected band. A tick
requires an exact match across all channels. The detail card always shows
the complete reading. A cyan frame marks the last instrument on one
incoming ray. If several rays arrive, click the instrument row to cycle.
**Show in game** opens the live crystal inspector without restoring a save.
The map uses no credits and never runs a search.

## My puzzles

On desktop, press **P** from the game, main menu or campaign map, or choose
**My puzzles** on the map. **Shift+P** pins or unpins the current puzzle
during play. Pins are local to the player profile and campaign. They do
not unlock puzzles or change progress. Available tutorials are counted
separately in the footer.

Search the unlocked puzzles by title, campaign, biome or instrument.
For example, `Paradox 10` selects one stage, `015` looks for stage 15
across packs and `2-15` selects Chromatron 2 stage 15 when available.
Search ignores case and Polish diacritics. Filters find pins, unfinished
attempts, saved layouts, skipped stages and completions.

Use the arrows or Page Up and Page Down to preview a puzzle. Only the
highlighted diagram is traced. Browsing leaves the live board, undo history
and hint wallet untouched. **Enter** opens the selected puzzle. **Layouts**
opens its A/B/C comparison so the player can choose a save. **Esc** clears
a query first, then returns to the previous screen.

### Transfer progress to another PC

1. In a regular session press **P**, choose **Transfer progress** and **Save a copy**.
   Keep the JSON file separate from the game ZIP.
2. On the other PC install or unpack the game with the same campaigns.
   Open **P → Transfer progress → Choose file**. Check the columns for
   this PC, the file and the combined result. You can still cancel with Esc.
3. **Merge and restart** saves the combined progress and reloads the game.
   Undo history is cleared. A fresh profile resumes the source campaign.
   Existing local attempts take priority. Differing attempts and layouts
   go into spare A/B/C slots. If none are available, the preview reports
   how many will be skipped. Keep the original file in that case.

The file includes campaign and tutorial progress, pins, unfinished boards,
manual layouts and the hint wallet. Solved levels supersede skips. Each
reward and each hint tier counts once. No game files, level definitions,
custom imported layouts, audio, graphics settings or private free-select
flag are transferred. Campaign IDs and draft revisions must match.
The comparison is local. Debug sessions use temporary storage and hide
this command.

### Move history

Press **U** on the board or choose **Move history** under **K**. The two
diagrams compare the current position with a selected step in the same
attempt. The initial preview favours the most matched crystals, with ties
going to the nearest step. If the current position already has that score,
the preview shows the adjacent move. This is a count of exact matches,
not an estimate of how close the puzzle is to a solution.

* Click or drag along the bars, or use Left and Right. Home and End go to
  the two ends of the retained history. Page Up and Page Down step by ten.
* Select a crystal on either diagram or use Up and Down. Green marks show
  every step when that receiver matched, including a correct dark target.
  For a missed crystal, jump to its last match or its next match in redo.
  Incomplete traces never count as matches.
* **Esc** cancels the preview. **Enter** on the timeline applies the selected
  step. Intermediate steps remain available through Undo and Redo until a
  new edit replaces the redo branch. The game updates the 3D scene once.

History holds up to 100 moves in memory for this attempt. It clears on a
puzzle change or restart of the app. Save a layout under **K** to keep it
between sessions. Reviewing history never spends hint credits.

### Best attempt (Windows 0.2.116)

* **K** shows a gold star for the unfinished attempt that matched the most
  receivers exactly. The first layout wins ties. A board edit and at least
  one match are required. Rotating a tool in the tray alone does not count.
  The game uses the existing beam trace and skips incomplete results.
* **T** lets you compare the starred beam map with the live board and A/B/C.
  Previewing leaves the puzzle untouched. Loading the star makes one edit
  that **Ctrl+Z** can undo. It replaces the redo branch like any other edit.
* **P** includes starred puzzles under **With layouts**. The automatic slot
  survives a reset, completion and a restart without taking a manual slot.
  Earlier sessions cannot be reconstructed if their layouts are gone.
* Progress files now have an optional per-campaign `bests` list of compact
  movable layouts. Import replays the beams locally and accepts only strict
  improvements over this PC's records. Older files still work. As with other
  saves, only built-in campaign packs participate in transfer.

### Swap instruments (Windows 0.2.117)

* Drag a loose instrument over another one and hold **Shift**. Gold arrows
  mark the exchange. The projected light paths and crystal badges use both
  new positions. Release the mouse button first to commit. Release Shift
  first to cancel the swap. An ordinary drop on an occupied tile is blocked.
* You can also pick an instrument from the tray or choose **Move**, preview
  the destination and **Shift+click**. A replaced instrument keeps its angle
  in the tray. Mounted devices and coupled mirrors cannot change places.
* With **G** and a selected optic, use **Space** to start a move from the
  board. Choose the destination with the arrows and press **Shift+Enter**.
  The swap is one history step. **Ctrl+Z** undoes both changes together.
* If a swap breaks a loop and only the new trace is complete, the preview
  gives its score without claiming a difference from the incomplete trace.
  Previewing uses no hints and leaves the board and saves untouched.

### Personal solutions (0.2.118)

* The victory screen and **P → Solutions** open a read-only beam replay.
  Pause, scrub or jump to the end. Use R/G/B to filter measured rays and
  0 for all colours. The receiver panel shows the final reading. Reduced
  motion opens at the end and allows manual playback.
* Each puzzle revision keeps the last three distinct winning layouts,
  newest first. Moving two interchangeable pieces between the same cells
  doesn't create another record. Old completion flags contain no placements.
* Progress transfer validates the stored placements against the installed
  puzzles. Local solutions take priority when the three slots fill up.
  No level data, move history or 3D assets are included in these records.

### Optics lab and isolated paths (0.2.119)

* **Help → Optics lab** opens a 3D model from the current environment and
  an independent ray diagram. Drag the model to orbit or focus it and use
  arrow keys. **Q / E** change the actual optical angle. Set the input
  colours to see outgoing rays under the current puzzle's rules.
* **Exercises** contains seven short experiments. The result is checked
  from outgoing rays, so equivalent rotations and colours count. No hints
  are spent, no progress is granted and the live layout stays untouched.
* In the 3D receiver card, click a leg number or press **Y** to isolate it.
  **PgUp / PgDn** move along the ray. Press **Y** again for the entire path.

### Results and records (0.2.120)

* **P → Statistics** shows results from completed runs in your available
  packs and personal bests for the selected puzzle. These counters stay on
  this device and are independent of credits, unlocks and progress transfer.
* Each placement, rotation, return, exchange or history command counts once.
  Reset starts a fresh attempt. Time stops in menus and unfocused windows.
  Viewing unlocked hints counts as assistance. An imported attempt or a
  checkpoint without a matching run cannot set records.
* Completing a board sends a wave across its receivers in beam order.
  Reduced motion skips the wave and camera movement. In high quality the
  background also uses per-region highlight compression outside the grid.

### Sandbox and Windows controls (0.2.121)

* Open Help → Sandbox to experiment on a separate 15×15 optical diagram.
  Place both linked mirrors to create a pair. Arrow keys move the cursor,
  Enter places, R rotates and Delete removes. The sandbox saves locally.
  Its JSON files describe experiments and are separate from campaign saves.
* In the Windows edition, Settings → PC & controls adjusts wheel and
  right-click rotation independently. Interface scale is relative to the
  automatic fit and is capped to keep controls accessible on small screens.
* The PC panel reports the last 360 gameplay frame intervals at most,
  including the frame cap. Opening a menu pauses sampling. These timings
  include scheduling delays and do not measure GPU time or VRAM usage.
  Show game file locates the current installation. To update manually,
  extract the new private ZIP to a fresh folder and use the same Windows
  profile. On a different PC, use the progress transfer in the campaign menu.
