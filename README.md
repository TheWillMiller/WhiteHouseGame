# White House · Free Roam

Play: https://thewillmiller.com/trumpgame/

Source: https://github.com/TheWillMiller/WhiteHouseGame

An unofficial browser game inspired by the supplied low-poly reference images. Play as Donald Trump, freely explore the modeled grounds, visit the furnished interior destinations on five floor maps, and talk to 14 NPCs. The grounds include the north and south lawns, gardens, pool, putting green, colonnades, and an illustrative East Wing ballroom construction site.

The graphics pass adds beveled character models, sculpted facial features, layered hair, suit details, physically lit procedural materials, cloth flags, atmospheric sky, and closer character framing. Furnishings include carved desk panels, dimensional carpet emblems, pleated curtains, lamps, fireplace details, and raised wall molding. Facade trim, shutters, tree branches, flowers, lanterns, and construction equipment receive additional detail. Material tiles are generated locally; no image service or paid asset download is needed at runtime.

## Run

Local putting prototype: **Play > Visit putting practice**, then interact at the green. Three starts, mouse/keyboard/touch aiming, power, strokes, pause, replay and exit are available. See [controls, attribution and validation](docs/putting-prototype-2026-10-30.md). This prototype has not been deployed.

Use Node 22.13 or newer. Run `npm install`, then `npm run dev`. `npm run build` creates the static export in `dist/client`. The site does not require a server database, API key, or external game assets. Audio is synthesized locally and begins muted.

WASD / arrows move; Shift runs; Space jumps; drag looks around; Q / R turn; E interacts; M opens the map. Touch controls are available on phones and tablets. Use the map to travel directly to any modeled destination. Progress counters are per session.

## Meshy player asset

The player uses `public/models/trump-detailed-v4.glb`: the original 60,000-triangle textured mesh with skin weights transferred from the supplied 28-joint Meshy rig. All eight animations are retained. WebP maps reduce the model download from 4.85 MB to 3.25 MB without simplifying geometry. The material is nonmetallic with restrained normal mapping; scene lighting includes softer fill.

Idle averages opposing walking poses into a centered standing stance with slight breathing. Strolling uses the continuous walk cycle at half speed, replacing the long look-around clip whose pauses caused sliding. Normal walking, running, sprinting and gestures retain the supplied skeleton animations. G plays the custom dance, Y YMCA, V victory and B backflip. Hold C to stroll, Shift to run or Shift + C to sprint. Moving cancels gestures.

`scripts/restore-player-detail.mjs` transfers skin weights from the animated model to the original optimized mesh, checks alignment, and writes the detailed version. `assets/models/detail-transfer.json` records the result. Original uploads remain untouched. `tests/player-model.test.mjs` checks real loader/mixer poses, skin weights and continuous foot motion during C movement.

## Architecture revision

The residence now has an open South Portico around a smaller curved wall, six fluted columns, a Truman Balcony, curved balustrades, a recessed attic and chimneys. The North Portico uses a triangular pediment. Limestone, lawn and tree treatment are revised to reduce the faceted, tiled prototype look.

The State Floor separates Entrance Hall and Cross Hall, with room-specific proportions and connecting doors based on the supplied Archisyllogy drawing. The West Wing repositions the major public rooms and briefing-room annex, adds the lobby and Upper Press Hallway, and reconnects the colonnade approach using the archived White House tour plan. There are 44 destinations. These are substantial corrections to the prototype, but not a complete measured reconstruction of all offices or floors; upper-floor layouts remain simplified. Architecture and collision checks verify all destinations and NPC approaches remain reachable.

## Custom-domain deployment

`npm run build:domain` exports the game for `/trumpgame` and stages its static assets in an ignored `.qa` folder. It generates `wrangler.trumpgame.jsonc`. With Cloudflare authentication configured, run `npm run deploy:domain` to rebuild and deploy the `white-house-game` static-assets Worker. The four routes cover `/trumpgame` and `/trumpgame/*` on both the apex and `www` hostnames. No server runtime, database, or paid API is required. Normal `npm run build` still produces the root-path export for Sites.

The domain build includes a narrowly scoped workaround for vinext beta.5's missing base path in loopback prerender requests. It fails if the game HTML is missing. Generated credentials, staging files, and local configuration are excluded from Git.

## Scope and sources

This is a public-plan adaptation, not a current measured blueprint. Major room relationships use the NPS brochure and the publicly archived West Wing tour plan. Rooms, scale, openings, furnishings, and upper floors are simplified or imagined for game navigation. The construction scene represents an illustrative stage, not live site progress. There are no claims to exact private layouts, security infrastructure, or full reproduction of every real White House room. All NPC conversations are fictional. The cast includes selected current and former second-administration figures; Karoline Leavitt is explicitly identified as a former press secretary.

- NPS rooms and grounds: https://www.nps.gov/whho/planyourvisit/park-brochure.htm
- Archived West Wing floor plan: https://obamawhitehouse.archives.gov/sites/default/files/docs/west-wing-tour-booklet.pdf
- Second floor history: https://www.whitehousehistory.org/white-house-tour/the-second-floor
- Ballroom proposal: https://www.ncpc.gov/projects/8733/
- Cabinet roster checked September 10, 2026: https://www.whitehouse.gov/administration/cabinet/
- Leavitt tenure: https://www.whitehouse.gov/releases/2026/08/never-surrender-karoline-leavitts-historic-tenure-as-white-house-press-secretary/

## Verification

`node tests/world.test.cjs` assembles every zone, validates finite mesh geometry, checks collision-free travel positions, flood-fills the walkable world to confirm every destination is connected, checks every NPC and entrance can be approached, and validates dialogue branches. `npx tsc --noEmit` checks TypeScript. The production build is checked before deployment.

No browser interaction or screenshot QA was requested. Optional WebMCP read/travel tools are feature-detected; a supported native WebMCP verification context was unavailable, so native registration has not been verified. The regular game controls do not depend on WebMCP.

## September performance and scenery pass

Camera obstruction now uses nearby collision footprints instead of raycasting the detailed render meshes five times every frame. In the same offline Node test positions, the previous camera median was 234 ms; the revised median was 0.03 ms (95th percentile 1.15 ms). These are CPU timings, not browser or mobile frame-rate measurements. `node scripts/benchmark-camera.mjs` reruns the current benchmark after `node tests/world.test.cjs`.

Rendering starts at at most 1x device scale on touch screens and 1.5x elsewhere, then adjusts with sustained frame times. Shadow maps use 1024 pixels and refresh at 15 Hz. Hidden tabs skip simulation/rendering. Trees have independently culled instance clusters and distant crowns use 48 leaf cards, rising to 96 nearby. HUD position updates are limited to five per second and gameplay panels no longer blur the scene beneath them.

The residence v2 retains the same 89,708 triangles while its color, normal, and surface maps use 2048/1024/512 pixels. Download size falls from 8,954,500 to 3,404,384 bytes; estimated uncompressed texture storage with mipmaps falls from about 128 MiB to 28 MiB. West Wing window reveals, masonry bands, roof balusters and garden entry columns, stone garden borders and urns, subtler grass, rounded upholstery and revised staff proportions carry the residence detail through the rest of the scene. The wings remain authored approximations. Staff were subsequently replaced with the textured Rocketbox models described below.

`node tests/render-budget.test.mjs` checks camera proxy clearance and adaptive resolution. Asset decoding, navigation, player animation and Oval Office geometry checks remain available in `tests/`.

Near foliage uses the original generated alpha texture in `public/textures/elm-foliage-v1.webp` (112,238 bytes); full-resolution source and generation prompt are retained under `assets/textures/`. One shared texture serves every tree.

## Mobile and staff revision

The phone HUD keeps location and a small map at the top, movement controls at the bottom, and one contextual conversation button above them. Player identity and progress are removed from the phone play surface; progress remains in the expanded map. Floating NPC names are hidden on phones and touch devices, and their width is capped on desktop.

Fourteen characters now use twelve textured, rigged adult assets from Microsoft's MIT-licensed Rocketbox library. These are generic representations, not accurate likenesses of officials. The source revision and complete license ship in `public/models/staff/credits.txt` and are linked from the field guide. `scripts/prepare-staff.mjs` converts the original FBX/TGA sources into compressed GLBs, normalizes scale and imports a quaternion-only breathing idle to preserve avatar proportions. Diffuse maps are at most 1024 pixels. There are no extra runtime lights in the character files.

Staff download only when their area is entered, share downloads and GPU assets, and retain separate skeletons. Nearby idle animations update at 20 Hz; staff beyond 65 game units are hidden. The existing camera proxies, adaptive resolution and reduced shadow update frequency remain. Textured foliage stays on distant trees, reducing card counts rather than switching to polygonal canopy blobs.

Run `node tests/world.test.cjs` before `node tests/staff-model.test.mjs`. The staff check decodes every shipped model, samples actual mixer poses, checks proportions and grounded feet, verifies texture limits, and checks shared loading with independent skeletons. This is offline geometry/animation validation, not a mobile FPS measurement.

## Directional walking jitter

Three r186 collects visible meshes before incrementing its frame counter for shadow rendering. With intermittent shadows, the shadow pass can mark a skeleton as updated for the following frame, leaving a stale GPU bone palette while the camera follows the current player position. `lib/skinning.ts` refreshes each character palette in `onBeforeRender`, after world matrices are current and before uniforms are uploaded. Shadow cadence and resolution stay unchanged.

The player regression uses the installed renderer's actual `WebGLObjects` cache and shader-equivalent bone-matrix skinning. It reproduces a 0.0904 game-unit lag before the fix and less than 0.000001 afterward across five directions and variable frame intervals. This verifies pose synchronization offline; it is not a device FPS measurement.

## West Wing floor-plan correction

The supplied first-floor plan is preserved in `assets/references/west-wing-first-floor-user-reference.jpg`. `lib/west-layout.ts` follows its room relationships: northwest adviser offices and north lobby entrance; Vice President and Chief of Staff on the west; south reception, adviser offices, dining and study; Roosevelt Room beside the Oval approach; Cabinet Room north of the Oval; and the eastern briefing-room/press-office connection alongside the West Colonnade, ending in the Palm Room.

The Palm Room is now the residence transition in both directions. Players can walk through the briefing/press-office area or along the parallel colonnade. The study has a working door into the Oval Office. The map, cast positions, exterior press strip, floor footprint and collision bounds use the revised arrangement. Numbered offices correspond to the supplied diagram. The room relationships follow that reference; furniture, straightened room outlines and navigation widths remain game adaptations rather than measured current dimensions.

Navigation verification covers all 63 destinations, the complete press connection and the new study doorway. The unchanged Oval seating and behind-desk routes retain their clearance checks.


## Walkthrough camera and room finishes

The orbit camera now uses [camera-controls 3.1.2](https://github.com/yomotsu/camera-controls), with an immediate player anchor, damped rotation/distance, and near-plane collision against nearby low-cost proxies. A center ray additionally catches narrow furniture between its four corner rays. Door lintels have height-aware camera proxies. Indoor camera height is capped below cornices; an obstruction hides the avatar before the lens enters it. F or the eye button selects eye-level walkthrough mode; mouse wheel adjusts third-person distance. Indoor jumps are capped below the ceiling.

All rectangular room floors use continuous planes with world-scaled materials (oak, stone or press-room carpet), replacing long stretched strips and open seams. Wall skins, baseboards, panel moldings and cornices face into each room; adjacent room colors no longer occupy the same visible plane. Moldings stop at door openings. Draped windows are restricted to known outer north/south elevations and checked against doorways. Room/entrance billboard banners are removed; the location HUD and interaction prompt provide those labels. Small offices receive lamps, shelving where clearance permits, and visitor seating where space permits. Rectangular rugs have rectangular borders. Ceilings cover the floor footprints with a higher elliptical opening for the Oval Office.

Validation: `node tests/world.test.cjs`, then `node tests/room-walkthrough.test.mjs`, `node tests/oval-office.test.mjs`, `node tests/west-layout.test.mjs`, and `node tests/render-budget.test.mjs`. The room audit covers 54 rooms and 11,856 camera positions at desktop/portrait aspects, checking obstruction, ceiling height, floor scale and removal of billboard signs. All 63 travel destinations and 14 NPC interactions remain reachable. These are offline geometry and behavior checks, not browser visual QA or mobile GPU measurements.

This pass improves the existing adaptation; it does not establish measured architectural accuracy. The residence upper floors remain explicitly simplified/imagined. Current room-specific furniture, lighting and finishes still need comparison with appropriate public references before describing the project as a faithful historical walkthrough.


## West grounds aerial reference

The user's south-up aerial reference places the Rose Garden between the residence and the West Wing, immediately south of the press-room/colonnade connection. `lib/grounds-layout.ts` is now the shared source for the relocated garden, exterior geometry, map marker and garden transitions. The lawn is uninterrupted, with perimeter beds and paths; the old oversized garden south of both buildings is removed. The West Wing north approach gains a curved drive and crossing walks. Approximate game dimensions are retained, and this reference is not treated as evidence of the current planting or paving configuration.

`node tests/grounds-layout.test.mjs` (after `node tests/world.test.cjs`) checks these relative positions, the garden/colonnade and north-entrance walking routes, reciprocal garden transitions, and upward-facing path geometry.


## Gallery access, corridor elevations and doorway repairs

The travel map now has a persistent **Visit the portrait gallery** shortcut. The full 47-picture Presidential Walk of Fame remains in the West Colonnade; eight recent entries also appear on the smaller exterior colonnade representation, with a physical entrance sign. Both use the same existing portrait atlas. Exterior and interior scales remain different game adaptations, not a seamless measured replica.

The official archived West Wing tour informed cream corridor elevations, chair rails/cornices, patterned tan circulation carpet, blue lobby seating, wood side tables, lamps and historical photographic displays. Corridor-facing sides of office walls are now finished wherever they actually border circulation space. Shallow room signs sit outside door openings. Four dated official White House photos share a 1024-by-640 atlas; sources and interpretation are documented in `public/art/west-wing-history-credits.txt`. These are historical photographs, not a reconstruction of today's changing photo displays. No new per-picture textures or point lights were added.

The north West Wing and garden/press entrances now have hollow facade shells with actual openings. Lower windows and masonry bands stop at the north door; duplicate unrotated exterior Oval windows were removed. The west walkway roof/columns were raised to clear the fanlights. Shared press/colonnade doors are created once. In the Oval, a decorative door was removed from the working study opening, the Adams portrait was moved clear, and panel trim checks its entire width against openings.

Validation: `node tests/world.test.cjs`, `node tests/entrances-gallery.test.mjs`, `node tests/room-walkthrough.test.mjs`, the Oval/West-layout/grounds/render-budget suites, and TypeScript. New mesh-ray tests check both exterior door openings and the two Oval doors, plus gallery counts and duplicate-door prevention. This is geometry/behavior validation, not visual browser review or a measured mobile frame rate.


## Outdoor human scale, walkable residence steps and follow camera

The shipped residence measures 50.22 game units across and 21.48 high, close to the White House Historical Association's 51.2 m length and 21.3 m height. The former 3-unit outdoor avatar was therefore oversized. Trump and outdoor staff now use a 1.9/3 root scale; walking speed, animation stride rate, eye height, follow distance and close-camera hiding are adjusted together. Indoor coordinates retain their existing authored proportions; this is not a claim that every room has measured dimensions.

`scripts/prepare-residence-terrain.mjs` decodes the shipped GLB, applies node transforms and rasterizes upward-facing low surfaces into two 10 cm height fields. The resulting run-length encoded source is about 30 KB before compression and needs no runtime mesh raycasts for walking. The center south ground-level passage stays open. North/south stair treads, landings and raised side surfaces support the player, reject rises above 30 cm, and support jumping/landing at the current elevation. Oversized flat stair-blocking rectangles were removed; camera proxies include baked step heights. Landing markers lead to the State Floor through existing verified travel spawns.

The third-person camera still uses camera-controls for damped orbit and obstruction handling. `ThirdPersonOrbit` separates a held movement gesture from automatic camera yaw so recentering cannot steer a held side/back direction into a circle. Dragging or Q/R takes priority; after 1.2 seconds without look input, a moving player's camera eases behind travel direction. Standing free look remains fixed. The outside view uses 60-degree FOV and a closer 4.8-unit follow distance, while vertical step motion is smoothed independently of the horizontal anchor. Indoor pitch is bounded by the actual ceiling and floor rather than a narrow look-angle clamp.

Validation: world connectivity, `tests/traversal-camera.test.mjs` (four real-geometry stair routes, elevated jump/landing, scale and orbit behavior), the existing camera/Oval/grounds/room suites and TypeScript. Tests run against geometry and controller code without WebGL; they do not measure real-device FPS or establish a visually verified GTA-equivalent camera.
