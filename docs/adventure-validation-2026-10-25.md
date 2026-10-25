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

## Browser verification blocker

The live production game's current UI and features were inspected through a dedicated Chrome tab at the start of the task. During implementation, that browser connection became unavailable. Subsequent inventory returned **no browsers**; creating an in-app browser fallback also reported unavailable. A final bounded inventory check remained empty.

**Pending action:** interact with the new local preview at desktop and phone sizes, capture screenshots, and exercise the rendered collect/restart/pause/reload/favorite flows. **Reason:** no connected browser surface. This action was not denied, and no partially executed browser test is being represented as passing. Automated tests and a reachable HTTP preview are available; rendered visual QA and physical-device/controller feel remain unverified. No Home Assistant tabs were changed.

## Implementation notes

New state uses only `wh-adventure-v1`; existing save keys are preserved. Save reads are sanitized, React subscribes through `useSyncExternalStore`, and no server/database/API key/service was added. The original Meshy cart and both source uploads were verified; details are in `adventure-extras-2026-10-25.md`.

The first sandboxed build compiled but skipped prerendering because loopback access was unavailable. The build was rerun outside the sandbox, where prerendering succeeded and emitted game HTML. The initial Vite development preview was superseded by the verified static preview; port 4175 is not the review URL.
