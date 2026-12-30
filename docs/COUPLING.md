# Sprzężenie · Coupling

Open **Campaigns → Coupling · 50**. The first stage is available immediately.
The personal Windows library enables free selection for all 50 stages.

The two mirrors marked A are bolted to the board. Turn either end with the
right mouse button or select one and use Q/E, the wheel or the angle picker.
Its partner turns through the same angle in reverse. B and C operate independently.
Selecting a mount highlights both ends. Ordinary mirrors from the tray remain free.
Undo, redo, previews and saved layouts treat each turn as a single operation.

## Puzzle sequence

| Stages | Problem |
| --- | --- |
| 1–5 | Keep two paths alive with the same dial |
| 6–10 | Find the order of channel selection, inversion and frequency shifts |
| 11–15 | Tunnel one or two routes through barriers |
| 16–20 | Recombine prism branches on crossing paths |
| 21–25 | Reuse a beam before or after a split |
| 26–30 | Supply a key, sometimes from a copy of the input |
| 31–35 | Combine control signals at logic gates |
| 36–40 | Account for a second, remote colour shift in entangled light |
| 41–45 | Steer diagonals and manage competing starburst outputs |
| 46–50 | Combine multiple systems with up to three independent dials |

## Authoring and verification

The arrangements and receiver masks are in `src/coupling-circuits.js`.
Each board stores a solved circuit, fixed receiver requirements and separate
starting angles. Each pair preserves the sum of its rotations modulo eight.
`src/coupling-lessons.js` contains the Polish and English opening clues.
The assistant validates the whole path with the gameplay tracer before
showing an angle or destination. It follows the current draft, first looking
for a useful paired reflection, then planning with fixed mounts. A bounded
worker can test alternate dial settings or complete a rerouted path.
On budget exhaustion the verified authored route remains available.

Run `node --test tests/coupling.test.js` for omission checks, dial sweeps,
save validation, move previews and complete guided playthroughs in both
languages. Run `npm run test:e2e -- e2e/coupling.spec.js` for atlas sizing,
right-click rotation, undo, redo and campaign switching. These checks do
not exhaust every possible placement of loose instruments or measure how
long a human player will need to find a solution.

## Second edition (Windows 0.2.63)

The revised circuits are 5–7, 10–12, 14–15, 19–20, 22–24, 26, 31–33,
36–38, 41–42 and 44. Each has a new opening clue in both languages.
For example, 5 can swap the destinations of two paths, 11 shares a portal
exit, 15 sends opposing beams through one tunnel and 32 uses a gated
teleporter route to free the third pair. The 50 tool inventories differ
even when colour is ignored. Every reference route uses 5–10 loose tools
and two or three mirror pairs.

Progress and rewards keep their original pack ID. Revised boards start
with fresh layouts and use separate draft and checkpoint keys. The old
layouts stay available to the previous version. The other 27 boards reuse
their existing drafts.

Run `node scripts/audit-coupling.mjs` to check the reference paths,
sweep empty-board dials, remove two loose tools and try to replace both
with one, or move one tool while changing one dial. The search uses lit
paths and the runtime verifier. The first run exposed shortcuts on 14 and
24. After revision the audit ran 1,102,462 probes and found no shortcuts
of the tested kind. This is a local search. It cannot certify minimum
tool counts across arbitrary solutions or rate human difficulty.

For off-route play run `node --test tests/coupling-detours.test.js`.
The worker tries to keep placed tools and changed dials together, including
opposite corners of a rectangle. It validates each candidate against both
ends of every pair. The guide separates outgoing colours by direction and
warns about temporary losses. The regression fixtures include 18 partial
solutions with complete guided continuations in Polish and English.

## Following a detour (Windows 0.2.64)

In a pinned verified guide, **Locate** (**J**) focuses the suggested
mirror or destination. Check the preview and confirm a placement with
**Enter**. Either end of a pair still turns both mirrors. The forecast
counts changes at both ends. **Why?** shows the paths and the reason
for the move. You can still select and drag a piece by hand.

On Trading places (5), the guide also handles a mirror placed at the
right corner before its three-step rotation. The continuation tests
walk all eight arrival angles for each guided tray placement in
18 detours. An unrelated location, a different filter colour or a turn
past the intended angle can trigger a fresh search.
