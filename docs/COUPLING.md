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
