# Paradox · 50

Open **Campaigns → Paradox** (Polish **Kampanie → Paradoks**). This original campaign is independent of Expert. It works offline without classic imports. Each puzzle has a fixed layout, two opening clues in both languages and a verified solution for the hint system. Skipping and saved progress follow the same rules as Expert. A private Windows library with free selection unlocks all entries without granting wins.

## Reading a switch

Look along the direction of the main beam, from the large input lens to the straight outlet. The gold port on the right absorbs a second beam called the key. Colours present in both beams turn left by 90°. The remaining components of the main beam continue straight. With a white main beam and a yellow key, yellow leaves to the left and blue continues. With a red main beam and a blue key, red continues and nothing turns. A key alone produces no light.

Multiple rays at an input combine additively. The other faces absorb incoming light. Turning the instrument rotates all four ports together in 45° steps. The switch ends entanglement. Hover over the instrument to inspect the live split. Keys are recalculated during tracing, so changing one can reroute other switches. An oscillating circuit cannot win.

## Chapters

| Stages | What to investigate |
| --- | --- |
| 01–05 | Recover the cost of the control beam, including diagonal paths. |
| 06–10 | Select individual components with complements, prisms and Dopplers. |
| 11–15 | Serve several junctions from a shared source. |
| 16–20 | Turn one switch’s output into the next switch’s input. |
| 21–25 | Keep forbidden paths dark while feeding the coloured receivers. |
| 26–30 | Change an entangled pair before routing the resulting colours. |
| 31–35 | Work backwards from a portal exit that preserves heading. |
| 36–40 | Decide whether to combine colours before or after a gate. |
| 41–45 | Reconcile interacting paths, including a stable feedback loop. |
| 46–50 | Combine the earlier constraints across multiple branches. |

## Development

- The authored boards and opening clues are in `src/paradox.js`. Tray numbers are internal IDs. The listed reference poses never prefill a new board.
- `src/optics.js` resolves the key. The inverse paths in `src/bend-routes.js` are search candidates. Only a verified forward trace can authorize an exact hint.
- Edit the model in `tools/blender/assets/orbital-instruments.py`. The two game exports are `assets/models/optical-bench/spectralSwitch.glb` and `assets/models/precision/spectralSwitch.glb`.
- Run `node --test tests/paradox.test.js` for the port truth table, stability, independent progress, puzzle witnesses and bilingual hint replay. Set `PARADOX_SUBSETS=1` for an additional exhaustive check of omissions at the reference poses. Passing this check does not exclude alternative placements or rotations.
- `e2e/paradox.spec.js` tests the campaign selector, both languages, opening clue, rotation and draft restoration at desktop and laptop sizes.
