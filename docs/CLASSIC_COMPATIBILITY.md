# Chromatron I–IV on the 3D board

Run the browser launcher from source with the four retail EXEs in `original/`. The localhost server automatically opens the original library. In the installed Windows app, portable app or static deployment use **Campaign → Import originals**. Each application has its own local storage.
The importer reads the packed NRV2B streams, level tables and playable order
in a local Web Worker. It also accepts previously unpacked files and level
JSON. Each part appears separately in the atlas. The browser keeps the
decoded stages locally so players can switch campaigns and resume after reload.
Clearing site data removes that library and its progress. The source EXEs,
original artwork, stage names and layouts are excluded from the distribution.

## Verification on the four supplied Windows releases

| Game | Playable slots loaded | Initial boards unsolved | Verified winning placements |
|---|---:|---:|---:|
| I | 50 | 50 | 50 |
| II | 50 | 50 | 50 |
| III | 50 | 50 | 50 |
| IV | 50 | 50 | 50 |
| Archive I | 12 | 12 | 12 |

Run `node --test tests/classic-retail.test.js` with the four locally owned
files in `original/`. The public CI skips these private-file cases and runs
synthetic decoder and optical regression fixtures. Playable order comes from
each release's own 50-slot table. Published slots can point beyond record 50.
The four official campaigns keep their own ordering and progress.

## Archive I

The supported first Windows game has a 63-entry pointer table, including an empty slot and 12 records outside the playable order. Import `chromatron.exe` once more if your library predates 0.2.23. The old cache of 50 stages cannot supply the extra records. The importer validates all twelve boards and winning routes before exposing a separate Archive tab. Missing or unrecognised extras leave the main campaign intact.

The distribution includes original English and Polish coaching, board and route fingerprints, and environment choices. The boards and reference moves come from the player's file. A fresh simulation must confirm a win before the guide can discard a redundant step. This changes neither the initial board nor the available instruments.

On Archive 07 and 08 the HUD counts correctly lit red, green and blue receivers separately. When a diversion would break a connection the guide can stage up to five downstream bends first. The local test follows every guided placement from each starting board and checks each previously satisfied receiver on both long routes. It also checks five off-route drafts per puzzle. This does not prove that every possible draft can retain every connection.

**Hints → Save checkpoint** stores a separate local return point on each of the two long puzzles. Restoring it is undoable and costs no credits. The normal autosave remains independent.

The original records store placements. In part I, slot 16, one stored mirror
does not win in its recorded position. The worker tries single-piece repairs
and keeps the first arrangement that lights all receivers. Exact hints for
all four packs use solutions rechecked by gameplay physics. Ordinary imports
retain their source game for version-dependent prism and splitter rules.
The eight tutorials retain their authored colour rules.

## Optical coverage

The 22 kinds include fixed and mobile portals, both benders, a two-sided mirror,
multi-filter, twister, complementor, starburst, two logic gates and a transparent
occupied square. Paired tangler rays can revisit a cell while their partner
changes colour. Complementors aggregate incoming colours per direction.
The engine repeats gate passes and disables a complementor when its own
feedback contradicts its earlier input.

The independent local remake's simulator notes provide expected initial and
winning outcomes, the first game's anomalous record and specialty-device cases.
Winning placements demonstrate solvability in this engine. Full beam-by-beam
equivalence for arbitrary player moves and pathological feedback loops remains
unverified. The tracer has work limits and withholds victory on truncation.

Original game design and level data belong to Sean Barrett / Silver Spaceship
Software. The player supplies the files. No original layouts are included here.
