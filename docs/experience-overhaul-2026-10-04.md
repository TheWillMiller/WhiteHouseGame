# Experience overhaul — October 4, 2026

## Play and usability

- Bounded 60 Hz movement steps retain jump, steering, and walking responsiveness on slower frames. Challenge clocks receive elapsed time separately. Returning from a suspended browser tab resets the clock origin.
- Cart contacts now use elapsed time; recovery holds the player for three real seconds while rivals continue. Driving backward does not improve checkpoint progress. Rivals share the player's capped simulation time during a long stall.
- Relaxed, Classic, and Expert settings change rival speed, flight pace, and target windows. Personal records are saved separately per mode and difficulty.
- The shooting range adds untimed practice, keyboard aiming, and bullseye bonuses. Flight guidance points toward the next gate, including gates behind or outside the view.
- Three guided visits, persistent discovery counts, a shorter help guide, photo mode with PNG export, golden-hour lighting, graphics presets, camera distance/sensitivity/inversion, thumbstick auto-run preference, and camera recentering.
- Map drawing and click-to-teleport now share the complete estate bounds. Opening a menu preserves tour progress.
- Situation Room debriefs recognize a stabilized shift when at least 75% of incidents are contained, while distinguishing it from a perfect response. Best scores are saved per scenario.

## World and character

- Connected doorway intervals remove duplicate overlapping jambs and headers. Salon and library tables and bedroom side tables now block passage appropriately. Bookcases face into rooms.
- Recent photographic references informed colonnade paving and gold decorations, the Oval entrance sign, ceiling bowls, Rose Garden boxwood masses, press-room LED carriers, Blue Room frieze, and ground-floor groin vaults. Oval drapery has contrasting edging; its coffee-table flowers remain visible when the imported furniture loads.
- The estate lawn uses ambientCG Grass004 CC0 photographs at the source's 1.4 m scale, with shared 1K WebP albedo/normal maps totaling 443,530 bytes. Pool cut sections use continuous world coordinates, avoiding mismatched texture scale.
- Trump v4 preserves all 60,000 triangles, 28 joints, and eight animation clips. Optimized maps reduce its GLB from 4,851,120 to 3,248,344 bytes (33.0%). This is texture/material refinement, not a new sculpt or a claim of photorealism.
- Player and architecture establish the initial scene; cart and staff loading can finish afterward. Quality controls let slower devices disable shadows and reduce resolution. Paused scenes redraw less often.

## Evidence used

Official public photographs, photographed September 24, 2026 and published September/October 2026:

- [Colonnade paving](https://www.whitehouse.gov/wp-content/uploads/2026/10/P20260924DT-3433.jpg)
- [Portraits, plaques, and gilt detail](https://www.whitehouse.gov/wp-content/uploads/2026/10/P20260924MR-1498.jpg)
- [Oval entrance, ceiling fixtures, and Rose Garden](https://www.whitehouse.gov/wp-content/uploads/2026/10/F20260924AH-2241.jpg)
- [Oval Office furnishings and drapery](https://www.whitehouse.gov/wp-content/uploads/2026/10/P20260924JB-1005.jpg)
- [Press-room lighting](https://www.whitehouse.gov/wp-content/uploads/2026/09/V20260903EH-2078.jpg)
- [Blue Room](https://www.whitehouse.gov/wp-content/uploads/2026/10/P20260924DT-1118.jpg)
- [Ground-floor vaults](https://www.whitehouse.gov/wp-content/uploads/2026/10/P20260924DT-1860.jpg)
- [Grass source](https://ambientcg.com/view?id=Grass004), [CC0 license](https://docs.ambientcg.com/license/)

The public [August 24 Rose Garden video page](https://www.whitehouse.gov/videos/president-trump-participates-in-a-rose-garden-event-aug-24-2026/) was located, but the video stream was not inspectable; no claim is made that its footage was reviewed. Older virtual tours were treated as historical references, not evidence of current finishes. The game remains a public-reference interpretation with approximate layouts, not a measured survey of restricted rooms.

## Validation

TypeScript, world connectivity, character loader/animations/skinning, low-frame-rate and suspended-tab regression tests, complete cart/flight courses, shooting mechanics, floor separation, map projection, seated cameras, doorways, and Situation Room scenarios are exercised by the repository tests. Browser verification covers the real rendered scene and option controls; test output explicitly distinguishes renderer-stubbed checks from visual or hardware testing. No physical phone or controller benchmark is implied.
