# Final playability pass — October 4, 2026

Twenty new improvements after commit `50b59d1`, completed before publication:

1. Race contact shoves use the entire rotated cart footprint and the same wall, terrain, pool, and NPC rules as driving.
2. Cart contacts and rival avoidance compare relative height, including airborne carts.
3. Pending race loads share one handled promise; stale failures cannot cancel a newer activity.
4. Practice range can switch to a fresh timed challenge after firing.
5. Controller aiming obeys sensitivity and vertical inversion.
6. Returning from free flight resumes after the last cleared gate with the correct heading.
7. Malformed personal-record saves cannot crash result screens.
8. Gamepad navigation reaches and changes Options selects, sliders, and checkboxes.
9. Photo mode freezes gameplay while allowing framing, with Escape/B exit and controller button navigation.
10. Photos hide interaction rings and name labels, restoring their visibility afterward.
11. Photo export reports progress, failure, and success; supported mobile browsers can share the PNG.
12. The map and HUD use the same validated persistent discovery journal.
13. Changing look preferences preserves the graphics level learned by Auto mode.
14. Adaptive resolution respects low-DPR devices' configured maximum.
15. Camera collision solves once per displayed frame, while movement retains its physics substeps.
16. The standing Oval Office camera includes furniture obstructions.
17. Pool loungers have collision footprints for walking, cart movement, and teleport checks.
18. A failed exterior download preserves its successfully loaded sibling instead of leaking it.
19. Partial lawn-map failures release the successfully loaded texture.
20. The keyboard map shortcut opens the current floor.

Validation: world connectivity, TypeScript, real React controlled-input checks, photo failure cleanup, race-loading rejection, airborne/body collision tests, 15fps integration, completed arcade courses, indoor cameras, and production build. Renderer-stubbed tests do not establish hardware frame rates; the browser review and deployment verification are recorded separately in the task.

The previous experience overhaul is included in the same public release. Its research and asset attribution remain in `experience-overhaul-2026-10-04.md` and the existing reference records.
