# Adventure extras — October 25, 2026

Four optional additions to the existing White House game:

1. **Souvenir trail:** eight location riddles, optional hints, arrival-checked collection and a completion trophy. Start in Play → Souvenir trail & explorer passport. Walk, drive, or use the map. There is no timer. Pause hides the trail; continue resumes the current clue. Restart/replay retains souvenirs and badges.
2. **Explorer passport:** six earned badges built from the existing discovery journal, plus an eight-slot souvenir cabinet. Historical discovery progress counts toward badges immediately. The passport is available from Play and the travel map.
3. **Destination finder:** search names, descriptions and floor labels across the entire estate; filter the current floor/search to undiscovered places or favorites. Star buttons are separate from travel buttons. Favorite shortcuts span all floors.
4. **Continue your visit:** save the last recognized destination after moving or travelling. A return shortcut appears in the welcome card, Play and the passport. It calls the existing safe destination travel method instead of restoring arbitrary coordinates, driving state or active challenges. Loading the game does not move the player or overwrite the previous bookmark.

The optional trail waits while maps, conversations, photo mode or challenges are open. Starting a guided visit pauses the trail to keep two guide cards from competing for screen space. Starting/resuming a trail during ordinary exploration preserves the current location. The main toolbar, world, characters, movement, cart physics, arcade games and existing records are unchanged.

## Save compatibility

New data lives in `wh-adventure-v1`: favorite destination IDs, unique collected souvenir IDs, current trail step, trail active flag and last destination ID. Unknown IDs and invalid values are sanitized. Existing `wh-journal-v1`, `wh-options-v1`, `wh-records-v1` and Situation Room save formats remain unchanged. Storage failure keeps this session playable and reports a warning in the passport. Saves are local to the browser origin/device, as before.

## Source and asset verification

Source repository: https://github.com/TheWillMiller/WhiteHouseGame. The original local checkout is `C:\Users\New User\Documents\Codex\white-house-roam`, clean on main and two commits ahead of its origin/main at the start of this work. This implementation uses an independent local clone on `codex/adventure-extras`; original checkout and unpublished commits were preserved.

The gold cart was already implemented. `lib/golf-cart.ts` loads `public/models/presidential-golf-cart-v2.glb` (3,472,668 bytes). `scripts/prepare-presidential-cart.mjs` and `public/models/credits.txt` identify the supplied September 27 Meshy model, preserving its 9,965 triangles and separating wheel pivots. Both original uploads were verified in `C:\Users\New User\Documents\Codex\assets\golf-cart`:

- `Meshy_AI_Golden_Presidential_G_0927005603_texture.glb` (119,841,748 bytes)
- `Meshy_AI_Golden_Presidential_G_0927012820_texture.glb` (76,466,620 bytes)

No replacement or paid asset was added. No repository AGENTS.md or .agents/skills directory was present. Parent workspace AGENTS.md applies only to Facebook work. Relevant October 4 experience/final-pass notes, September arcade/cart notes, README and test instructions were inspected. No local memory_summary.md was found in the searched Codex workspace/config locations; the Personal Context connector reported unavailable.

## Validation

Run `node tests/world.test.cjs` before `node tests/adventure.test.mjs` and the existing `.test.mjs` suites. The adventure suite covers all eight actual safe travel arrivals, zone/distance/oval boundaries, paused/inactive guards, repeated collection, full completion, serialization after every clue, replay without losing souvenirs, malformed saves, global map search, filters and all badge thresholds.

Final command results and browser evidence are recorded in the task's validation report. No merge, push, PR publication or deployment is part of this change.
