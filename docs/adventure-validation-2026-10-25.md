# Adventure extras: review and validation

## Review the result

Local static preview: **http://127.0.0.1:4176/**. It serves the generated `dist/client` build on loopback only. HTTP 200 and game HTML were verified. The preview has also been queued in this task's Codex browser panel.

Open **Play → Souvenir trail & explorer passport** for the hunt, badge passport and saved visit. Open **Map** for cross-floor search, discovery filters and favorites. The existing cart, racing, flight, shooting, tours, photo mode and Situation Room remain in place.

Source clone: `C:\Users\New User\Documents\Codex\2026-10-25\task-2\white-house-game`, branch `codex/adventure-extras`. The original checkout at `C:\Users\New User\Documents\Codex\white-house-roam` was left unchanged. No push, PR, merge or deployment was performed.

If the preview process ends, run `node ..\preview-server.mjs` from the clone after `npm run build`, or use the normal `npm run dev` workflow. The static preview helper is in the task directory, not part of the game's production source.

## Checks

- The new adventure suite passes all eight actual safe travel arrivals, wrong-floor/distance/oval boundaries, paused/inactive guards, full completion, repeated collection, per-clue serialization, replay, search/filter behavior and all six badge thresholds.
- The real save adapter passes stable SSR/client snapshots, preserving the previous bookmark on load, unchanged legacy journal/options/record values, replay retention, write failure/recovery, cross-tab refresh and corrupt JSON checks.
- The existing world suite passes 68 destinations, 14 NPC conversations, geometry, walkability, movement, jump/landing, pause, travel, cameras and interactions. Rendering is stubbed in these tests.
- **All 28 suites pass:** `node tests/world.test.cjs` followed by all 27 `tests/*.test.mjs` files. They include complete racing/flight/shooting scenarios, repeated interactions, pause/reset/travel, controller input, furniture/architecture, actual GLB loaders/animations, and camera checks at desktop/mobile aspects. The final persistence-adapter additions were then rerun with the adventure suite and also pass. These are offline tests; they do not establish browser visuals or hardware FPS.
- **Final TypeScript passes:** `node node_modules/typescript/bin/tsc --noEmit` exits zero.
- **Final production build passes:** `npm run build` exits zero, prerenders two routes with zero skipped, and emits `dist/client/index.html` (15,886 bytes). The existing large-chunk and plugin-timing warnings remain.
- **Full lint runs, but the repository baseline is not clean:** 85 findings on the untouched original checkout and 85 on the final feature branch. New adventure files have zero findings. Reports are retained in `.qa/lint-baseline.json`, `.qa/lint-current.json` and `.qa/lint-comparison.json`. Existing unrelated lint findings were not changed.
- `git diff --check` passes. The original checkout remains clean on main, two commits ahead of origin/main, at `c9f21973d4afea4c48ac3ecc66c2687d3ace4cfd`.
- Final static preview check: HTTP 200, 15,886-byte response containing the game heading. Test output is retained in `.qa/test-results.log`; final build output is in `.qa/build-final.log`.

## Rendered browser verification

The earlier disconnected-browser blocker is resolved. A fresh inventory found connected Chrome browser 2, and a dedicated local-preview tab completed rendered QA. No browser installation, alternate automation, desktop control or user reconnect is required. The Home Assistant tabs were not claimed or changed.

- **Desktop, 1920 x 1080:** the real WebGL estate, avatar and existing gold cart rendered. Opened the new passport, started the trail, checked disabled collection away from the target, and toggled hints. Travelled through the existing map and completed all eight clues, ending in the Oval Office with eight souvenirs and the Collector in chief badge.
- **Repeated actions:** double-clicking the first collection advanced exactly one clue. Double-clicking the last collection awarded the final souvenir once, then opened the completed passport. Favorite add/remove/add, search, filter changes, and repeated modal openings worked.
- **Pause, replay and persistence:** paused after the first souvenir, reloaded, returned to the saved portrait gallery, and resumed at clue two. The Oval Office favorite survived reload. Replayed after completion, verified the trail restarted at clue one while retaining all eight souvenirs and badges, paused again, and reloaded. The welcome card retained the Oval Office bookmark; returning there and reopening the passport confirmed all eight rewards and both earned badges persisted.
- **Phone viewport, 390 x 844 with touch emulation:** completed the Library and Blue Room clues; searched across floors and travelled through results. The guide collapses/expands, joystick and Jump/Run controls remain unobstructed, and the passport scrolls to all eight cabinet entries. Document width was 390 with scroll width 390; both tested dialogs had width and scroll width 365. There was no horizontal overflow. The undiscovered filter removed the visited Oval Office result, All restored it, and an unmatched query displayed the empty state and working reset action.
- **Diagnostics:** the final browser console query returned no errors or warnings. Earlier rendering emitted Three.js shader precision warnings. Some initial West Wing transitions exceeded the browser tool's three-second command deadline; state inspection confirmed travel completed. This run is functional verification, not a hardware performance benchmark.

Screenshots are retained in `.qa/desktop-passport-reloaded.jpg`, `.qa/desktop-passport-complete.jpg`, `.qa/desktop-trail.jpg`, `.qa/phone-trail.jpg`, `.qa/phone-map-search.jpg`, `.qa/phone-passport.jpg` and `.qa/phone-cabinet.jpg`. Representative review evidence is included below. The preview tab is retained as a deliverable and temporary phone emulation was reset.

![Desktop passport after completion and reload](evidence/adventure-desktop.jpg)

![Phone souvenir cabinet, all eight collected](evidence/adventure-phone.jpg)

**Limits:** no physical phone or physical controller testing was performed. The automated engine suite covers movement pause/reset and controller input; rendered trail pause/replay was checked, but held-key movement while opening menus was not established through the available browser input surface. There is no remaining implementation or rendered-QA blocker. No deployment was attempted.

## Implementation notes

New state uses only `wh-adventure-v1`; existing save keys are preserved. Save reads are sanitized, React subscribes through `useSyncExternalStore`, and no server/database/API key/service was added. The original Meshy cart and both source uploads were verified; details are in `adventure-extras-2026-10-25.md`.

The first sandboxed build compiled but skipped prerendering because loopback access was unavailable. The build was rerun outside the sandbox, where prerendering succeeded and emitted game HTML. The initial Vite development preview was superseded by the verified static preview; port 4175 is not the review URL.
