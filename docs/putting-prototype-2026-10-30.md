# Putting practice

The existing South Lawn green is now playable. Choose **Play > Visit putting practice**, then the nearby **Play putting practice** interaction (or E). There are three starting positions, aim and power controls, a rolling ball, speed-sensitive cup capture, stroke/par feedback, pause, reset/replay and exit. Exit restores the walking position and camera. Existing saves are untouched; putting scores last only for the current attempt.

The green, flag, world appearance, race, flight and adventure remain in place. The existing cup is slightly enlarged to match the visible ball. A fringe stops an escaping ball without an extra penalty. This is flat-green practice, without slopes, a full course, accounts or a backend.

## Try it locally

The public game includes putting practice. For local development, open the URL printed by the development server. The earlier testing notes below describe the October prototype.

From this checkout, `npm run build` creates `dist/client`. If the dedicated preview is not already running, use `node scripts/preview-putting.mjs`. Normal development still uses `npm run dev`.

- Desktop: drag/click the green or use left/right (A/D) to aim; up/down (W/S) changes power. Space putts, P pauses, R resets, Escape exits. Native sliders and buttons support Tab and keyboard activation.
- Touch: drag/tap the green to aim, adjust the power slider, then tap Putt. Touch release/cancellation never launches a shot. Controls work in portrait and landscape.
- Putt is locked while rolling, paused or holed. Reset/replay and changing the starting position start a fresh attempt.
- Menus, tab hiding and focus loss suspend the ball without catch-up on return. Putting's own Pause remains paused until Resume.

## Reuse and attribution

Inspected [ArgentQuest Protocol at e09e86adae12f0db758ea288523ddad4c10d0be2](https://github.com/argentquest/protocol/tree/e09e86adae12f0db758ea288523ddad4c10d0be2), including its MIT LICENSE and `FixedStepLoop.js`, `KineticMovementSystem.js`, `ShotGoalSystem.js`, and `kineticMovement.test.js`.

`lib/putting.ts` narrowly adapts its fixed-step accumulator, normalized bounded launch, constant-drag mean-speed integration, and shot rating. The Three.js scene integration and swept, speed-gated cup detection are local additions. No full app/backend or new dependency is imported. Copyright (c) 2026 Eric Silver, ArgentQuest and the complete MIT permission notice ship in [public/licenses/argentquest-protocol.txt](../public/licenses/argentquest-protocol.txt).

## Validation

- `node tests/world.test.cjs`: world geometry, 68 destinations, 14 NPC conversations, connectivity, movement, pause and camera checks. Also compiles test modules used below.
- `node tests/putting.test.mjs`: equal end positions at 15/30/60/120/144 FPS; capped long frames; all three starts holeable; slow swept cup capture versus fast pass/off-axis miss; fringe stop; repeated-shot guards; reset/replay/re-entry; pause, hidden tabs and blur; touch cancellation and stale-pointer cleanup; walking/camera restoration; travel, flight and photo transitions; projected ball/cup clear controls at five viewport sizes.
- All 28 existing test suites passed. The first full 29-suite run encountered a putting camera assertion while its compiled fixture was stale; recompiling with `world.test.cjs` and rerunning the final putting suite passed. Existing controller and final-pass suites were also rerun successfully.
- TypeScript: `node node_modules/typescript/bin/tsc --noEmit`.
- Production build: `npm run build`.
- Repository lint: 85 pre-existing findings; normalized filename/rule/message comparison shows no new findings. Full lint remains nonzero for that baseline.
- Rendered Chrome checks use an isolated headless profile and the Performance graphics preset. Desktop 1024x768 and touch-emulated 390x844/844x390: actual ball roll, one-stroke cup completion, pause/resume, fast pass/fringe, repeated clicks counting once, replay/reset, alternate start, exit/re-entry and walking UI restoration, touch aim/cancel/shot, and no horizontal overflow or JavaScript page errors. Screenshots were visually inspected; camera framing was corrected when the initial desktop controls obscured a starting position.

The bounded browser check is `tests/putting.browser.mjs`. It uses existing Playwright and Chrome installations; it does not install a browser. Set `PLAYWRIGHT_MODULE` to an installed Playwright module directory, `CHROME_PATH` to its existing executable, and optionally `PUTTING_PREVIEW_URL` (defaults to the review URL), then run `node tests/putting.browser.mjs` from the repository root. It records JSON and screenshots in ignored `.qa/` with per-step timeouts and a 300-second limit.

[Desktop screenshot](evidence/putting-desktop.png) · [Phone screenshot](evidence/putting-phone.png)

Physical phone performance, Safari and hardware controller putting have not been tested. Putting supports keyboard/mouse/touch; controller world input is suppressed during putting, while existing controller menus remain available. This local prototype has not been pushed or deployed, and no credentials, permissions or kiosk settings were changed.
