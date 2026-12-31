# CHROMATRON / REBORN

An open-source 3D browser remake of Sean Barrett’s *Chromatron*, built with **Three.js + Vite**. Arrange mirrors, splitters and filters to guide coloured laser beams into matching receivers.

## License

The remake’s own source code is available under the [MIT License](LICENSE). Game assets such as 3D models, artwork and audio are outside the scope of this code license. Third-party components retain their respective licenses. The original *Chromatron* games and their level data remain the property of their respective rights holders.

## The original Chromatron

Sean Barrett of Silver Spaceship Software created the four *Chromatron* games for Windows and Mac OS X. Each has 50 laser puzzles. All four games are available free from the author. [Official Chromatron site and downloads](https://silverspaceship.com/chromatron/).

This independent remake includes eight tutorials, [50 Expert trials](docs/EXPERT_CAMPAIGN.md), [50 Paradox puzzles](docs/PARADOX.md) and [50 Coupling puzzles](docs/COUPLING.md). Choose **Campaigns → Paradox · 50** to play with the spectral switch. Its gold port absorbs a control beam. Shared colours in the main beam turn left, and the rest continue straight. In **Coupling · 50**, turning either of two mirrors marked with the same letter rotates its partner in reverse. All three campaigns work offline with separate progress, saved layouts and bilingual hints. Solve a puzzle or use the free skip in the hint panel to unlock the next one.

To play the 200 classic puzzles in 3D, supply your own copies of the original Windows games. The remake reads their level data locally. [How to load the original campaigns](docs/CLASSIC_COMPATIBILITY.md).

**Archive I** adds 12 bonus puzzles from the first Windows game. In the desktop app or browser open **Campaign → Import originals** and select your copy of `chromatron.exe`. If you already imported part I before 0.2.23, select that file once more. Your existing 50-level progress stays separate. Each bonus has its own English and Polish clues. In Archive 07 and 08 open Hints (**H**) to save or restore a checkpoint independently of autosave.

### Challenge landscapes

The game has **16 environments**. Tutorials, Archive and the four local
classic campaigns keep their eight original locations. Expert, Paradox
and Coupling each visit eight additional regions, by day and at dusk.
The first four Expert puzzles visit Shogun’s Garden, the Aegean Acropolis,
the Aqueduct Forum and Jarl’s Landing. Puzzles 5–8 take you to the trains
of Neon Junction, the clockwork Steamworks, the lotus tortoises of Spring Isles
and the halftone skyline of Ink City. Each region has its own instruments
and matching tray portraits. Follow the piers from the Nordic boathouses
to the snowy village or look for the stepped paths between whitewashed
homes above the Aegean colonnade. Ultra softens cast
shadows away from their contact points in these eight landscapes.
Lanterns and windows cast coloured light on nearby walls. Run
`node tools/bake-court-radiance.mjs` after rebuilding the stationary
landscapes. It bakes 24 layers of skylight and indirect light per region,
shared by the daytime and dusk variants. The moving miniatures in
`court-life.glb` use the first UV channel for roughness and metalness.
Rebuild them with `blender -b --factory-startup -P tools/blender/assets/court-life.py`.
Roof ridges, joints and shingles follow each slope. Details fade with distance.
The two shoreline particle batches use the scene clock to carry cherry petals,
olive leaves, spray, snow, neon rain, sparks, rainbow glints or ink marks.
The four fixtures in each region share a single glow batch. The same draw
now carries local details, including embers, water spray and steam timed
to the piston. They follow the mechanical pivots and pause with the scene.
Rebuild the 16 Blender parts with
`blender -b --factory-startup --python-exit-code 1 -P tools/blender/assets/court-beacons.py`.
The export bakes cavity into vertex colour and stores per-face roughness
and metalness in the two channels of TEXCOORD_0.
Each new campaign region also loads one `assets/models/scenery/canopy-<region>.glb`.
The matching Blender scenes contain the shrine hangings, Greek drapery,
Roman awnings, longship carving, aquarium arch, flywheel, bunting and orbital
pen. Rebuild all eight with
`blender -b --factory-startup --python-exit-code 1 -P tools/blender/assets/court-canopies.py`
or append `-- nordic greece` for selected regions. Each uses one mesh with
at most 4,800 triangles. TEXCOORD_1 stores lamp strength and motion
(fixed, flexible, crank or orbit). The scenery clock drives both, including
reduced motion. Rock shelves use slope and the existing relief samples to
blend local deposits into the shore without another texture lookup.
[Rebuild the scenes and optics](docs/EXPERT_CAMPAIGN.md#challenge-environments-in-0275).

Only the current environment participates in the scene graph. The game
keeps previously loaded scenery available for a return visit. During play,
moving an instrument, putting it away and undoing a move preserve the other
models and the wall batches. Parked instruments release their reflection
targets and leave the picking list until you place them again.
Pointer tests first check cached bounds, then the actual triangles. During
movement they follow the live geometry. Mirrors reuse the scene transforms
from the current frame. Each mirror shades its projected insert with a
three-texel guard band. It skips nested reflections outside that window
and keeps the original camera projection, resolution and MSAA settings.
The loading step also prepares the PCF depth program for single-sided
glass before the first prism or splitter casts a shadow.
The desktop loading caption also exercises the frosted tray readout style.
For local moves the directional shadow pass clears and writes the union
of the old and new instrument bounds in light space. New rigs, models and
resolution changes refresh the whole map. The map dimensions, PCF sampling
and output resolution stay the same.
The deck refreshes its reflection list when an
instrument enters or leaves the board.
Matching opaque fittings on fixed devices share instanced draws. The original
meshes remain available for picking. The beam renderer keeps its colour and
layer buffers through rotations, then releases them on level change.

## Windows 10 / 11 x64 desktop

Run **Chromatron-Reborn-Setup-x64.exe**, pick Polish or English and choose an installation folder. The last page offers a desktop shortcut. The installer is unsigned and Windows may show a warning. The app includes Electron, fonts and the WebGL game. It needs a WebGL 2 graphics driver. No Node installation, separate browser, local server or Internet connection is required to play. Desktop progress and local imports are separate from browser saves.

**Windows settings.** Use ← and → on a tab to switch pages. Press ↓ or ↑ to enter at the first or last control. On either page, move with ↑ and ↓ or jump with Home and End. On volume sliders, Home and End set the minimum and maximum. Use ← and → to change a value.

**Video & effects.** **Auto-detect quality** resets manual video options and switches to Auto. Use **Undo auto-detect** in the same place to restore the previous preset and effects, even after a restart. Changing any graphics option manually clears this undo point. Switching window mode leaves it intact.

**Personal offline copy.** After building the Windows app, place your four original Windows games in the local `original/` directory and run `node scripts/create-private-copy.mjs`. Copy the entire resulting `original/Chromatron-Reborn-<version>/` folder to your other PC. Start `Chromatron Reborn.exe` there. The app reads `Library/chromatron-private.json` beside the executable and validates all 212 puzzles locally. This private library enables free selection for those campaigns, Expert, Paradox and Coupling without adding wins. Sound defaults to on for a new private profile. Settings, drafts and progress remain per PC. Keep the data private. Neither the shared ZIP nor the installer contains it.

The Windows app starts in full screen on first launch. **Alt+Enter**, **F11** and the Settings button switch the same window. The app remembers your display mode, size and position on exit and fits the window to the available monitor on startup. The title menu shows your current 3D board. Use **↑ / ↓** to navigate, **Enter** to choose, **← / →** to adjust settings and **Esc** to go back. Quit Game asks for confirmation. You can adjust the five mixer levels even with sound switched off.

**Settings → Video & effects** controls the display mode, 3D resolution, frame limit, model detail, shadows, reflections, anti-aliasing, bloom and post-processing. Choose a preset or override individual effects. The labels show the values inherited from the active preset. Changes apply when you close Settings. Resolution follows the window aspect ratio up to the UHD pixel budget. The desktop resolution and interface scale stay independent of the 3D buffer.

**Auto-detect quality** clears video overrides, starts at Balanced and measures sustained frame rate during play. It can select Performance or Cinematic. The game applies that choice when loading a board so shader compilation cannot interrupt an ongoing move. Manual changes take precedence. Menus and still frames do not count. A tier that runs too slowly stays disabled until you restart or change video settings. Ultra remains a manual choice.

On desktop, **Settings → Game & audio → Reduce 3D motion** keeps a still image while you think. The board updates on input, previews, model loads and camera changes. The system preference for reduced motion takes precedence. You can use this with any graphics quality.

Leave Graphics on **Auto** for laptops. **Ultra** is opt-in. It loads a separate set of 21 Blender meshes, supports up to three live 512 px mirror reflections, 3072 px directional shadows where enabled and supersampling up to a total of 3840 × 2160 pixels. Actual frame rate depends on the GPU. The desktop interface scales with available window space after Windows display scaling. **Shift + arrow** moves a selected movable instrument one square in the corresponding view direction.

**Cinematic** and **Ultra** also reflect the instruments in the playing surface.
The floor reuses a single 512 or 768 px image projected from the current viewpoint.
It updates as the camera or instruments move. **Auto**, **Balanced** and **Performance**
skip this pass. The floor treatment is independent of the playable mirrors.

The prism has an open triangular crown and refracts the view towards its three
polished faces. The light entering those faces comes from the current beam
paths. A coloured receiver keeps a dark centre until its incoming light matches
the requested colour exactly. A white four-point glint then appears. A receiver
that calls for darkness shows a hollow ring when correct. A narrow band
on an obsidian crystal shows the colour that is leaking into it.
Hold **X** to check colour
labels or select a receiver to inspect its incoming channels. On a lit crystal,
**+G** means green is missing and **−B** means there is too much blue.
An octagon marks an incident beam that stopped at a device. **Shift+X**
or **Shift+click RGB** moves the board cursor through these cells in row
order. Hold **Z** to examine the current stop. The coloured rim follows
the stopped beam and becomes neutral if several colours stop there.
Filtering out only part of the spectrum leaves the beam in play.
**Shift+I** or **Shift+click** on the info button cycles through unresolved
receivers, visiting incorrect mixtures before unlit crystals. **I** closes the card.
On desktop, click the instrument name in the beam readout to locate the last
device feeding that receiver. Click again to return to the crystal. Hold **Z**
for a closer look. With focus in the card, **↑ / ↓** switch incoming beams
and **← / →** switch receivers. The selected beam stands out through up to
24 consecutive sections, preserving the colour of each edge. A portal
resumes at its matching entrance without drawing a beam across the gap.
Eight windows around each portal show the live directions. In the receiver
card, a split amber ring marks the entrance and a blue ring marks the exit.
Click the pair of coordinates to cross over. Hold **Z** to keep both ends
of the jump in view while inspecting the selected segment.

When the paired beam crosses a Doppler, the inspected beam can change colour
on an empty tile. A split diamond marks the actual transition. Its two halves
show the incoming and outgoing colours. The card reports the tile, and its
tooltip lists all changes on the selected leg. Hints distinguish the linked
case from light passing through a Doppler on the same path.
When the live trace identifies a paired input, click **Show linked Doppler**
on the card to highlight that input alongside the selected beam. **Z** frames
both. Click again to cycle other linked inputs and return to the original
beam. Changing the selected segment or branch resets the comparison.

A small ×2 or ×3 on the upstream arrow announces a junction. Step into
it and use the colour selector or **↑ / ↓** to inspect its individual
inputs. **Page Down** returns to the combined output. The live tracer
reports only inputs connected to the chosen output, including both
diagonals at an active gate. It stops before repeating an output.
When a path has multiple sections, **Page Up** steps towards the emitter
and **Page Down** returns towards the receiver. The small arrows beside the
section count do the same. The readout shows the source and colour of the
selected section. Click the highlighted source name to return to the crystal.
Reviewing a path does not play a move.

Use **[** and **]** on a laptop or desktop to select the previous or next movable
instrument already on the board. The order follows the grid by row, even when
you orbit the camera. Zoom follows the selected instrument into view. Use
**Shift + arrow** to nudge it, **Ctrl + Z** to undo and **Ctrl + Y** to redo.
Selecting an instrument leaves the puzzle unchanged. The shortcuts stay out
of the way while carrying an instrument or choosing a destination.

Hold **Z** on the board for a temporary 1.85× close-up at the pointer or
keyboard cursor. With a receiver card open, **Z** frames both endpoints
of the selected leg, up to 1.85×. Keep holding it while switching legs or
junction inputs to follow the beam.
You can still select, turn and drag instruments. Release **Z**
to restore the previous framing. If you release it during a drag, the close-up
lasts until you drop the part. **Home** still resets the camera.

During inspection, the selected ray has a bright travelling core and a
soft flare at each lens. Its axial distance continues across empty cells.
Cinematic and Ultra use the scene depth to soften distant scenery and
scatter the local sky colour. The deck, including the projected footprint
of the beam plane, stays sharp in overhead and tilted views. The two
lighter presets skip this pass.

The mirror, bender and splitter have three, four and six glass indicators
respectively. Each shows the light travelling along its own axis. At the
perimeter, eight collector housings take the colour of the closest strike
on their section of rail. Cinematic and Ultra also project that colour onto
the supporting structure below each housing.

Both Blender model sets share the optical axes of the two logic gates, the
dual reflector, complementor, starburst, multi-filter, twister and quad bender.
In Cinematic and Ultra, each biome's four side mechanisms also drive a local
light effect, from the forge's sparks to bubbles outside the deep-sea chambers.
Reduce 3D motion freezes these effects together with the mechanisms.

To build locally on Windows with Node 22.12+ and npm, run the following in the repository root.

```powershell
npm ci
npm ci --prefix desktop
npm --prefix desktop run package
node desktop/smoke.mjs
```

The first build needs Internet access for dependencies and packaging tools. Find the installer and the unpacked application under `release/`. The desktop build bypasses the local campaign plugin to keep private originals out of the installer. To rebuild the optional high-detail models run `blender -b --factory-startup --python-exit-code 1 -P tools/blender/assets/orbital-instruments.py -- ultra`.

## Windows 10 / 11 — launch the browser version from source

1. Install **Node.js LTS** from https://nodejs.org/ (Node.js 22.12+ recommended).
2. From this GitHub repository choose **Code → Download ZIP**, then unzip the whole project.
3. Double-click **`Uruchom-gre-Windows.bat`** in the folder containing `package.json`.
4. On the first run, the launcher downloads npm dependencies (Internet needed); after that it starts Vite and opens the game in your browser at http://localhost:5173.
5. Stop the server with **Ctrl+C** in the command window.

If the launcher warns that port 5173 is busy, close any previously running copy first. Windows SmartScreen may prompt you about downloaded batch files; you can read the launcher in a text editor before running it. Nothing is installed system-wide apart from Node.js.

## Run locally

Requires Node.js 20.19+ or 22.12+.

```sh
npm install
npm run dev
```

Open the local URL printed by Vite. For a production bundle: `npm run build`. No additional ChatGPT plugin is required.

Vite starts its dependency scan at `index.html`. The development server ignores changes in local builds, private game folders, screenshot archives and Playwright reports. Restart it after replacing private campaign files. To check a cold start, run `npm run test:e2e -- e2e/video-settings.spec.js` with `DEBUG=pw:webserver,vite:deps` and an unused `CHROMATRON_TEST_PORT`. Check the first HTTP 200 and the scanned entry list in the log.

The game opens on the title screen. **Play** starts the selected campaign, and
**Continue** restores the latest board and any saved placements. Use the
**Campaigns** screen to switch worlds or revisit puzzles. A bookmark with
`?play=1` opens the current board directly.

Campaign boards and the Kepler benchmark share the same gameplay header and
equipment rail. Campaign navigation sits in the header. Select a receiver or
open its information button to inspect the required and incoming colours.
On a laptop, select the instrument name above the rotation controls to
expand or collapse its description without moving the buttons.
When placing a piece, the same controls show the destination, whether it
is occupied and the beam forecast. Hover over a portal or aim a movable
one with the pointer or arrow keys to see its possible exits. The first
portal on each straight or diagonal heading is reachable even through walls.
Mint arrows show the direction of light in the current or previewed layout.
Violet dashes show other possible connections. A movable portal needs no
rotation, so the wheel zooms the view while it is selected.
On a wall, the eight shutters around the central stop mark show which
side absorbs each colour, including in the overhead view.
The information button checks unmet goals first, then matched receivers.
Use the two chevrons to browse in either direction, or press Left or Right
while a control inside the card has focus. A gold ring marks an unmet goal
and a mint ring confirms a match, including a correctly dark crystal.
Cyan brackets mark the source. Gold arrows trace the beam to the
receiver. If several beams arrive, use the numbered arrow to cycle through
them. A beam adding an unwanted channel appears first. This view describes
the current layout and costs no hint credits.

The launch screen, menu, in-game header and favicon share `public/chromatron.svg`.
The Windows build rasterizes this same file for the app icon and shortcuts.

The browser and Windows client share local Latin and extended Latin fonts
in `public/fonts`. The accompanying OFL licenses cover the fonts. Refresh
those files with `node desktop/sync-fonts.mjs` after updating Fontsource
in the desktop dependencies.

## Music and effects

Enable **Sound** in Settings. Five sliders are remembered locally.

* **Music** plays *Orrery* in the menu and cycles through three original
  pieces per biome. Each set plays without repeats. More matched receivers
  bring out the bass and detail and influence which piece comes next.
  Level changes within the same biome keep the music playing. Switching
  worlds crossfades the tracks.
* **Ambience** controls both the background and moving objects. Passes,
  docking, cracking ice and foundry machinery follow the scene clock.
  Reduced motion silences these events.
* **Lasers** controls the low beam hum and the brief responses to changes in
  light paths. Previews stay silent. A move triggers at most two path sounds.
* **Actions** covers handling, undo, redo, hints, resets and victory.
  Opening menus, switching campaigns and entering a level have quiet cues.
  Opening a hint, revealing each of its three stages and pinning guidance
  have separate cues. The first win that completes an entire campaign adds
  an extra flourish. Reviewing the result does not replay the celebration.
* **Instruments** adds the sound of the selected optic and the room reflection.
  A rising chime signals a newly matched receiver and a falling pulse signals
  a lost match. Turn this channel up and mute Actions for a quieter workspace.

The original recordings in `public/audio` were made with Sound. Localized
effects follow the camera. The game loads sample banks and tracks on demand
after a user gesture and works offline in the desktop edition. Short biome
themes remain available as a fallback if a full track cannot be loaded.
Hiding the tab pauses playback.

## Controls

On a portrait touch phone the board opens directly overhead. Tap **Enlarge tiles**
for a working view with roughly 48 CSS pixels per cell. Drag empty space to pan,
pinch with two fingers or tap the miniature map to jump to a distant instrument.
**Full board** restores the overview. Tap an available
instrument and then its destination. Tap an instrument already on the board to
rotate it, return it to stock or choose **Move** and tap another tile. The **3D
view** button switches back to the orbital camera.

- **Click** a movable optic on the board to select it. Clicking the same optic again does not rotate it.
- **Click a tray optic**, then click an empty tile to place it. After placement it remains selected for rotation, but no longer follows empty-board clicks.
- **Number keys** on desktop pick the matching tray card and focus the board.
  Move the preview with the arrow keys and turn it with **Q / E**. The model
  appears on free tiles and clears occupied tiles. Press **Enter** to place it.
  Each of the first ten
  types keeps its shortcut (1–9, then 0) even if an earlier card runs out.
- **Q / E** or the visible **↶ / ↷ buttons** rotate the selected optic 45° in opposite directions.
- **Pick an angle** on desktop by clicking the degree readout. Hover over any of
  the eight angles or use arrow keys to see the beam path for a placed optic.
  Click or press **Enter** to turn in one undoable move. **Escape** closes the
  picker and keeps the instrument selected. You can also set a tray angle before placement.
- **Preview a turn** by hovering over a rotation button or moving keyboard focus to it.
  On touchscreens hold the arrow to inspect the path and release to cancel.
  A short tap rotates the instrument.
  The return-to-tray button also previews the effect of removing the selected instrument.
- **G** or the keyboard icon focuses the board. **Arrows** move the tile cursor, **Enter** selects or places an optic, and **Space** starts moving a selected optic.
- **Drag a placed optic** to move it; drag empty board space to orbit. **Mouse wheel** rotates the selected optic; **Shift + wheel** zooms (or just wheel when none selected). **Right-click** turns the pointed movable optic 45° clockwise, on the board or in the tray. With a tray optic ready to place, right-click a free tile to rotate its preview. **Escape** cancels selection.
- **Desktop camera**. Zoom in over a tile to keep it under the pointer. Hold the middle button to pan while zoomed in. Use **+** (or **=**) and **−** to zoom from the keyboard. At close range the camera follows the arrow-key cursor near the edges in either view. Press **I** to inspect the receiver at the cursor or the first receiver in the diagnostic list, **←** and **→** to cycle and **I** or **Esc** to close. Zooming out recenters the board. **Home** restores the starting frame of the current view without changing the puzzle. Browser shortcuts such as Ctrl + + retain their normal function.
- **Placement on desktop**. Follow the four illuminated marks on the rim to line up a row and column. The instrument panel shows the tile coordinates and warns about occupied cells. When a move changes the number of matched receivers, you can read the predicted result before releasing the mouse. The same marks follow the keyboard cursor.
- On a touch screen, spread or pinch two fingers over the board to zoom. For tap placement, the optic is committed when you lift your finger.
- With a placed optic selected, choose **Move** and then an empty tile to reposition it with two taps. The move can be undone.
- **V** toggles the advanced beam analyzer: exact required/received colors, absorbed rays and RGB channel labels.
- **Hold X** on desktop to read the required channels directly on each crystal.
  **RG** means red plus green, **Ø** means no light, and a tick marks an exact
  match in the current layout. Click the receiver counter to keep these labels
  visible until the next level. Click it again to hide them.
- **C** opens a straight overhead view fitted between the controls. Press **C** again to return to the previous angle and zoom. Shift+wheel or a two-finger pinch still zooms in either view.
- Open the gear menu for the **RGB spectrum** inspector, beam analyzer and graphics controls.
- **Ctrl+Z** undo, **Ctrl+Y / Ctrl+Shift+Z** redo, **Escape** closes the active dialog or deselects an optic. With the board idle, **Escape** opens the game menu.
- **Reset** restores the starting layout. Use **Undo** to recover the layout before reset during the current session. The draft follows the restored layout.
- **H** opens progressive hints. Pin either of the first two clues to follow the current beam while playing. **Show on the board** previews the verified move. **Select** picks the indicated instrument and prepares it for a move without changing the puzzle. The tray highlights the matching filter color and the rotation controls show the shortest turn. You still place, rotate or return the instrument yourself.
- The cursor, hints, receiver card and spectrum analyzer share the same coordinates. The top-left cell in overhead view is **(0, 0)** and the center is **(7, 7)**.
- A free skip is available even before opening the first clue whenever there is a next puzzle. Skipping grants no solve badge or credits.
- **PL / EN** in the gear menu changes the interface and level guidance. The language preference saves automatically.
- Click a movable optic in the inventory to select it. For classic-style levels, place it on an empty tile, or use **Backspace/Delete** to return to the tray.
- Select a receiver or press **I** to inspect it. Use **↑ / ↓** to isolate one incoming path at a time. The bright moving strip shows the incoming colours even if light travels the other way along the same cells. A move preview temporarily restores the rest of the board.
- **M** opens the campaign atlas. Use the arrow keys to browse the map and **Enter** to play the focused puzzle. Progress saves locally.
- Imported puzzle packs use the same eight environments as the tutorials, beginning at the orbital station and repeating after eight puzzles. Their order stays the same on reload.
- After solving a puzzle, close the results to inspect your layout. **Result** in the bottom console reopens the summary.

## Campaigns

Run **Uruchom-gre-Windows.bat** with your four Windows EXEs in `original/`.
Chromatron I opens on first launch. The level map contains all four original
50-stage campaigns, Archive I, Expert, Paradox, Coupling and eight optional tutorials. Selecting a campaign saves
your choice for the next visit. Retail data stays on the local computer.

The engine accepts validated JSON via `window.chromatron.loadLevels(levels)` for development. See [roadmap](docs/ROADMAP.md).

## Quality assurance

Run `npm run check` to execute simulation/localization/scene-lifecycle tests and build the production bundle.
All eight tutorial solutions run in CI. Local retail tests verify solutions to the 200 original puzzles and 12 bonus puzzles.
Temporary 3D geometries and non-shared materials are now disposed after moves, reducing long-play GPU memory growth.
GitHub Actions runs the unit suite and Vite build on every push. A passing build is not yet a substitute for manual in-browser usability and GPU visual testing.

## Prepared hints

Opening a clue compares the placed instruments with saved routes. A pinned
clue follows the chosen route across turns, moves and undo. Reopen the card
to choose again. The game traces the live lasers and previews the suggested
action. It never searches for a solution while you play.

Run `node scripts/measure-hint-times.mjs` to measure an individual exact
hint on partial boards, then its pinned update after a placement. It reports
latency percentiles in milliseconds. These timings exclude display work
and the beam trace already computed by the game.

Expert, Paradox and Coupling have 150 reference routes and 418 additional
verified variants across 123 stages. Rebuild the public variants offline
with `node scripts/bake-hint-routes.mjs`, then run
`node --test tests/hint-book.test.js`. The table contains only changes
to the authored challenges. Local classics and Archive use their own
verified solutions. An imported puzzle without a valid solution offers
general hints and keeps the paid exact move disabled.

On a laptop or desktop, pin the third clue to see the action, its cell and
the forecast when receiver matches will change. **Why?** expands the
explanation. **Select** picks the instrument for mouse control. **Locate**
(**J**) selects it and points the keyboard cursor at the suggested tile.
Use **Enter** to place or move, or **Q** and **E** to adjust the angle.
Locating a tile does not place or turn anything, use a credit or add an
undo step.

**Your route** identifies a stored alternative that matches more of your
current layout than the reference. Other solutions are valid even if they
are absent from the book. Prices and progress are unchanged.

### Reading the receiver

The upper crystal shows the requested spectrum. Paired windows in its four
feet show the light it receives now. A four-point reflection confirms a
match, while a receiver that calls for darkness shows a hollow ring. The
information card gives the same comparison in text. On Cinematic and Ultra,
each environment has a separate shadow colour for surrounding terrain. The
play surface and beam field stay clear of that lighting pass.

### Offline search experiments

The following tools explore alternative finishes during development.
They are separate from the in-game guide.
Run `node scripts/audit-continuations.mjs` to test Expert with the reference
moves hidden from the worker. Add `--local` to include the four local games
and Archive I from the owner's `original/` directory. The audit checks the
reference once before removing two or three moves in a reproducible order.
Add `--four` to also withhold four instruments. The search can extend a
promising route in short steps, keeping different receiver spectra in play.
This pass uses at most 40 reverse walks and 15% of the existing simulation
budget. It never unpins an instrument and never returns a partial route.

With two to four instruments left, a second pass starts where light actually
arrives. It considers open ports and one blocking angle, tries different
receiver colours and gives neutral first moves a chance to feed a second
gate. It keeps at most 16 live traces per frontier. Every candidate counts
against the existing worker limits.

With three to five missing pieces, the worker can revisit up to ten promising
arrangements at each of the first three depths, including partially connected
gates. It retraces them on demand, leaving at least a fifth of the remaining
checks and edges for correcting a draft, subject to rounding. Only a full
winning trace can supply an exact hint. A failed search is inconclusive.

The audit skips positions that still win. For each finish, it verifies the complete
layout, checks the first two clues for text, and plays the third-stage hints
to completion while comparing the Polish and English actions.

Use `--json` to save a baseline via stdout. Run again with
`--compare path/to/baseline.json` to flag missing cases, lost solutions
and routes that can no longer preserve the entire draft. Reports include
only case numbers, outcomes and counts. Keep local reports out of Git.
This sample measures recovery from partial positions. Full solutions and
arbitrary player variants need separate checks.

Use `node scripts/audit-continuations.mjs --four --variants` to try a fresh
request after moving off the reference route. For each preserved ending the
audit places one optic on a square unused by the guide, then requests hints
with the normal guide available. The remaining count refers to that alternate
finish. These samples depend on the routes found, so use `--compare` only
with fixed endings. Use `--local` for the same check on private campaigns.

## Classic 200-level compatibility and hint credits

The localhost development and preview servers read the original files at
startup of the game page. No file picker is needed. Restart the server after
replacing the files. On a static host, **Mapa poziomów → Wczytaj oryginały**
can add privately owned games to that browser. [Compatibility and verification](docs/CLASSIC_COMPATIBILITY.md).

All 22 instruments have Blender models. The speaker button enables the
original synthesized score and interaction cues. To rebuild the instruments,
run Blender in background mode with `--python scripts/blender_optical_bench.py`.

A fair, completely offline hint wallet has been added:

- Start with **3 credits**, win **5 credits once** per genuinely solved level
  (no earning points by repeatedly resetting/replaying).
- **First hint free**, second costs **2**, third costs **3** credits.
- The four supported 50-puzzle campaigns include a hand-written opening
  observation in Polish and English. In Polish, each original opening also
  has a technique to try and a way to recognize the expected light path.
- The Polish technique leaves the tile for the player to find. The last
  clue gives a verified tile and rotation. Each supported solution has two
  additional Polish coaching notes in `src/classic-lessons.js` for the
  middle and closing phases. They are keyed to both level and solution.
- An open guide compares the current beam with the route chosen by
  `src/hint-book.js` and updates the next instruction. It can preview the
  suggested move without changing the board. Reopen hints to compare
  against the other prepared variants available for that puzzle.
- Run `node --test tests/classic-retail.test.js` with the four local files
  to walk the routes and check both languages, preview, incident beams
  and targets. These cases are skipped without the private files.
- Custom puzzles without a verified route can show beam diagnostics.
  Exact moves stay unavailable and cost no credits.

Textures and edges are improved with deterministic offline **PBR micro-maps**
for brushed and polished metal. The composer now includes **FXAA** in
Performance mode and **SMAA** in Balanced, Cinematic and Ultra, ahead of tone mapping.
No texture downloads or user-paid purchases are required.

The bottom console brings equipment, move history, hints and camera controls into
one strip. Equipment portraits come from the Blender instruments on the board.
Swipe the equipment strip to see more instruments, or drag a portrait to place it.
The **Campaign** button opens an illustrated level map. Each classic campaign
shows its two worlds as separate routes through 25 puzzles.

All quality settings, standalone imports and campaign puzzles use the same
eight authored environments. The game waits for the selected scene's first
frame before revealing the canvas. A failed scene load offers a retry.
The menu and sector covers are captured in-game.

With the four Windows executables in `original/`, run
`node tools/full-regression.mjs` to replay all 200 boards in Chromium and
export the Polish clues to `data/hints.pl.json` locally. The report and demo
screenshots go to `test-results/full-regression/`. These outputs stay local.

## Better rendering without sacrificing laptop FPS

- **GPU laser batching:** each wavelength is assembled into shared shader
  ribbons and instanced inner/outer tubes. A long route no longer makes a
  separate draw call for every tiny section of every beam layer.
- **Grounded optical hardware:** one instanced soft-contact-shadow layer
  grounds all pieces visually without expensive per-object shadow maps.
- **Adaptive optical light budgets:** the Performance, Balanced, Cinematic and Ultra
  presets now scale real dynamic point lights as well as pixel ratio, bloom
  and genuine planar mirror reflections.
- **First placement and rotation** use a fixed number of light slots for each preset.
  Dark slots contribute no light. Loading prepares tray materials, mirror inserts,
  placement guides and receiver effects with the same lighting as the board.
  The regression test in `e2e/cold-optics.spec.js` checks the first draw after each
  move for new program links and synchronous driver queries.
- **Contact lighting:** Cinematic and Ultra use the scene depth at half resolution
  for soft contact shadows and local colour bleed (16 and 28 samples respectively).
  Performance and Balanced skip this pass and release its extra buffers.
- **Move preview:** hover or drag an instrument onto a free cell, or move the keyboard
  cursor while carrying it. Arrows mark projected light, including reversals and
  split beams. A fading line marks a path that would disappear. A mint plus marks
  a newly satisfied receiver and an amber minus marks a lost connection.
  The verified third hint uses the same calculation. The active counter still
  describes the committed layout until the move is played.
  The preview never places a piece, spends credits or changes the undo history.
- **Campaigns:** eight tutorials, 50 Expert trials, 50 Paradox puzzles, 50 Coupling puzzles and four optional local imports of 50 puzzles each, plus 12 Archive puzzles from the first import.

## Board focus and smoother camera

On desktop or laptop, use the **▣ board-focus button** or press **B**.
The puzzle information and equipment panel tuck into slim side tabs. Open either
tab with a click when needed; selecting an optic from the tray automatically
closes the tools drawer so the board is unobstructed. You can still rotate the
selected optic with **Q/E or the wheel**. Press B again to restore both panels.

When the drawers are closed the 3D board automatically grows slightly, with
a height-aware zoom limit so short laptop viewports retain the whole puzzle.
Shift+wheel zooming now uses damped motion rather than abrupt camera jumps;
reduced-motion preference disables the interpolation.

## Compact laptop and fullscreen mode

The UI now adapts to common smaller Windows laptop viewport sizes, including
1366×768, 1280×720, and the reduced CSS viewport produced by 125% display
scaling. Side panels keep their buttons in independently scrollable regions
instead of overflowing the browser. The laser board remains in view.

Use the **⛶ icon in the upper-right corner** or press **F** for fullscreen.
Use **F** again or **Esc** to exit. Fullscreen is optional: important controls
are designed to remain accessible in a normal browser window. Dedicated
Chromium UI screenshots cover compact laptops, scaled desktops, and fullscreen.

## Smoother selection and mouse-wheel rotation

- Selection uses four restrained **corner brackets** around the occupied cell, not a glow ring hiding the actual optical hardware. An on-screen angle indicator shows the selected optic's current orientation, in 45° steps.
- The program no longer rebuilds every mesh and planar mirror when selecting a piece. It updates the reticle and, when needed, moves the limited reflection render targets to whichever mirror is being inspected.
- **Mouse wheel** rotates selected optics; **Shift + wheel** zooms. Trackpad sub-detents accumulate to one step, while ordinary ~100px wheel detents remain exactly one 45° step (no unintentional extra fourth-step rotation).
- Physical mirror models smoothly continue from their current angular pose when several steps arrive together or direction reverses. The deterministic optical solver still resolves instantly.
- Lens flares use one instanced draw with a shared texture. Impacts, source
  glints and crystal highlights keep their own intensity and preview mask.
  Photons, sparks and crystal caustics reuse per-board buffers across turns.
  Larger routes grow their own storage and level changes release it.
- Mirror swaps in a workshop transfer the render target between identical
  silver inserts at the same resolution. Beam lamps and selection arrows
  retain their cameras and meshes during turns. The level owns these pools.
- `tests/wheel-rotation.test.js`, `tests/selection-reticle.test.js` and Chromium browser tests protect these behaviors.

## Precision 3D asset production

The project now has reusable code-generated 3D hardware:

- `src/mirror-asset.js`: machined mirror and bender frames, metal fasteners, rear carbon shield and optical direction indicator. The actual scene reflection remains separate in `src/mirror-reflections.js`.
- `src/optical-assets.js`: directional laser cooling jackets, optical collar, wavelength lens and eight-vane resonator. Parts stay aligned with the solver's eight directions.
- `docs/ASSET_BIBLE.md`: source-of-truth technical art specification, material requirements and future glTF/GLB delivery pipeline.

These are **real mesh assets generated at runtime**, not just image concepts. They work in the browser now and can later be replaced or backed with artist-produced GLB models without rewriting puzzle physics. Quality settings continue to limit expensive live reflections. The new code has unit coverage for geometry composition and orientation.

## Visual and interaction overhaul

The prototype now uses multi-layer additive shader beams with soft volumetric-style ribbons, collision flares, colored point lighting and an adjustable bloom pass. Mirror geometry is aligned with the one-sided classic optical rule: bright reflective face vs dark absorbing back. Barriers have armoured geometry and hazard marks. The interaction model explicitly separates choosing a tray optic, placing it, selecting a placed piece, dragging, and rotating — preventing accidental mirror relocation. Quality is still under active art-direction review.

## True mirrors and performance profiles

A limited number of optical reflectors now render **real planar reflections of the scene** on the silvered front face via Three.js `Reflector`; the dark back remains opaque. The reflective view is a separate GPU render target, not a photo texture. Each selected mirror is prioritized.

Use **GRAFIKA / GRAPHICS** at the bottom of the game screen:
- **AUTO** (default): balanced reflections and bloom initially, with a sustained low-FPS fallback
- **PŁYNNOŚĆ / PERFORMANCE**: no realtime mirror reflection; reduced resolution and postprocessing
- **ZRÓWNOWAŻONA / BALANCED**: one realtime reflective mirror at reduced render-target resolution
- **FILMOWA / CINEMATIC**: up to two reflective mirrors, sharper targets, higher pixel ratio

Live frame rate is displayed next to the selector. These choices affect *rendering only*, never the puzzle simulation. Placement and turning now have short ease-out 3D animations (suppressed for reduced-motion users).

More realistic appearance remains a balance of model geometry, PBR reflection, environment lighting and beam VFX. These are web-friendly render techniques, not GPU-accelerated path tracing. See [graphics notes](docs/GRAPHICS.md).

## Technical foundation

Three.js, WebGL, 15 × 15 board, 8-direction beam tracing, additive RGB bitmasks and reactive 3D beams. Original source and visuals are independent; no original level packs or artwork are included. License selection is reserved for the repository owner.

## Modernization design

See [modernization plan](docs/MODERNIZATION.md) for the spectral inspector, colorblind/accessible rendering, chapter map, visual polish, replay mode, quality presets and eventual Windows build.

Modele 22 przyrządów można obejrzeć i edytować w [katalogu Blendera](art/Instruments.blend). Zasobnik pokazuje miniatury tych samych modeli. Przeciągnij przyrząd na pole lub wybierz go kliknięciem i wskaż pole na planszy. Stałe elementy znajdziesz w rozwijanej sekcji zasobnika.

Gdy przyrządy zajmują więcej miejsca, zasobnik pokazuje strzałki przewijania. Na ekranie dotykowym przesuń palcem w bok, aby przejrzeć przyrządy, lub zacznij przeciąganie w górę, aby podnieść wybrany przyrząd.

Podczas ustawiania przyrządu podświetlają się rząd i kolumna wskazanego pola. Turkusowe narożniki oznaczają wolne miejsce. Na zajętym polu widać czerwone narożniki i krzyżyk u podstawy urządzenia. Możesz też wybrać przyrząd, nacisnąć **G**, wskazać pole strzałkami i zatwierdzić ruch klawiszem **Enter**.

Widok z góry (**C**) pokazuje symbole przyrządów. Lustro oznacza ukośna kreska, a rozdzielacz rozwidlenie. Symbole można wyłączyć w ustawieniach z menu gry.

Przytrzymaj **X** lub kliknij **RGB**, aby sprawdzić wymagane barwy. Na oświetlonym krysztale **+G** oznacza brak zielonej składowej, a **−B** nadmiar niebieskiej. **Shift+I** lub kliknięcie ikony „i” z wciśniętym klawiszem **Shift** przechodzi kolejno przez rezonatory ze złą barwą i te bez światła. Pomija poprawnie zasilone kryształy. Klawisz **I** zamyka podgląd.

Na laptopie i PC kliknij nazwę przyrządu w informacji o wiązce. Na planszy zobaczysz, skąd światło dociera do kryształu. Przytrzymaj **Z**, żeby obejrzeć ten przyrząd z bliska. Kliknij ponownie, żeby wrócić do rezonatora. Gdy panel ma fokus, strzałki **↑ / ↓** zmieniają wiązkę, a **← / →** zmieniają rezonator. Podgląd nie zmienia ustawienia przyrządów.

W polskiej wersji gry pełne kampanie klasyczne mają spolszczone tytuły i instrukcje. Dotyczy to również kampanii zapisanych wcześniej na urządzeniu. Nie trzeba importować ich ponownie. Zmiana języka na angielski przywraca oryginalne teksty.

W wersji Windows w ustawieniach **Obraz i efekty** sprawdzisz, z którego układu korzysta WebGL 2, jeśli sterownik udostępnia tę informację. Na komputerze z kilkoma kartami gra prosi o wydajniejszą. O wyborze decydują system i sterownik. Automatyczne dopasowanie sięga jakości filmowej. Tryb **Ultra** włącz ręcznie.

Na gęstych planszach gra ogranicza poświatę i podkreśla krawędzie wiązek. W jakości filmowej i Ultra dodatkowo zmniejsza połysk pól w pobliżu skrzyżowań. Kolory i przebieg wiązek pozostają takie same. W widoku z góry kierunek emitera wskazuje strzałka na obudowie.

W Laboratorium polarnym biała wiązka ma miękką, ciemniejszą krawędź i słabsze odbicie na lodzie. Dotyczy to również bieli powstałej z połączenia składowych RGB. Efekt działa we wszystkich ustawieniach jakości. Ruch roślin i wodorostów korzysta z tego samego ustawienia ograniczania ruchu co pozostałe animacje otoczenia.
