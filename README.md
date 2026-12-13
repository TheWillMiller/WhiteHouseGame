# White House · Free Roam

[Play the public game](https://thewillmiller.com/trumpgame/) · [Gamepad guide](docs/controller-support.md) · [Development notes](docs/previous-development-notes.md)

![Donald Trump on the South Lawn in White House Free Roam](public/art/free-roam.webp)

Start on the South Lawn as Donald Trump. Walk up to the South Portico, take the gold golf cart around the grounds, or open the map and jump straight to the Oval Office. The game runs in a browser with WebGL 2.

**Version 42 · December 13, 2026** includes 68 destinations and 14 characters to meet across seven maps. Explore the grounds, West Wing, Situation Room and four floors of the residence. The three guided tours cover the estate, the ceremonial rooms and a day in the West Wing.

## Version 42 on the South Lawn

Walk to the south edge of the presidential seal and look back toward the White House. The inlaid eagle sits in rings of blue-gray stone. The path to the South Portico now crosses an open lawn, with magnolias, clipped hedges and a lower-hanging flag to the east. Look beyond the flag for the construction crew’s screened decks and yellow lift.

![View north across the presidential seal toward the South Portico](docs/south-lawn-v42.webp)

For this in-game view, we positioned the camera to match the reference photo and kept the cart and nearby staff out of frame. The photo guided the lighting, landscaping and proportions. The buildings, flag, player and paving are rendered in 3D.

New players start in **Overcast** light. Existing players keep their saved lighting choice. Use **Options → Outdoor light** or the lighting button in **Photo mode** to switch between Overcast, Clear afternoon and Golden hour.

## Version 41 visual upgrades

- **Grounds and buildings.** Mowing stripes, rose borders, layered trees, paving and water reflections give the grounds more depth. The residence and West Wing have shaded recesses and sky reflections in the glass.
- **Rooms and furniture.** Look for the carved Resolute Desk, Cabinet Room place settings, room-specific upholstery, woven rugs, floral arrangements and framed portraits. The windows use a view rendered from the game's grounds.
- **Cast.** Trump's suit, hair and face have updated shading. Staff share a consistent style, with individual clothing, hairstyles and accessories. Conversation portraits use the same models that appear in the rooms.
- **Interface.** The opening scene, map, controls and dialogue use a navy-and-gold palette. Try photo mode in daylight and at golden hour to compare the lighting.

| Donald Trump | JD Vance | Marco Rubio | Scott Bessent |
|:---:|:---:|:---:|:---:|
| ![Trump](public/art/cast/trump.webp) | ![Vance](public/art/cast/vance.webp) | ![Rubio](public/art/cast/marco.webp) | ![Bessent](public/art/cast/bessent.webp) |

## Explore at your own pace

- **Putting practice.** Choose **Play → Visit putting practice**, then interact at the green. Choose one of three starting positions, aim and set your power. [Putting controls and credits](docs/putting-prototype-2026-10-30.md)
- **Souvenir trail.** Follow eight riddles and check the explorer passport for badges and souvenirs. [Trail and passport guide](docs/adventure-extras-2026-10-25.md)
- **Travel.** Search all floors in the map, star favorite destinations and use **Continue** on a later visit to return to your last recognized location.

## Play

| Action | Keyboard and mouse |
| --- | --- |
| Walk | W A S D or arrow keys |
| Look around | Drag |
| Run or stroll | Hold Shift or C while moving |
| Jump or brake in the cart | Space |
| Talk, enter, sit or use the cart | E at the prompt |
| Open the travel map | M |
| Switch between first and third person | F |

On a phone, use the left stick to move, drag to look around and tap a nearby interaction prompt. With a supported controller, use the left stick to move and the right stick to look. Open **Play** for challenges, tours and gestures. Open **Options** to change graphics quality, camera settings or lighting, or to take a photo.

The browser saves discoveries, people met, preferences and personal records locally. A different browser, device or site address has its own progress. If the game runs slowly, select **Performance** under **Options → Graphics**. If the 3D scene cannot start, check hardware acceleration and WebGL 2 support.

## Run locally

Use Node.js 22.13 or newer and npm. From the repository root, run

```sh
npm ci
npm run dev
```

Open the local URL printed by the development server. The game serves the models, textures and portraits from this repository. It needs no database or external asset service.

| Command | Result |
| --- | --- |
| `npm run build` | Static root-path export in `dist/client` |
| `npm run build:domain` | Static export for `/trumpgame/` in the staging directory printed by the build |
| `npm run deploy:domain` | Rebuilds and publishes the custom-domain export to the production Cloudflare Worker |

The domain build generates `wrangler.trumpgame.jsonc` for `white-house-game`. The production routes cover only `/trumpgame` and `/trumpgame/*` on `thewillmiller.com` and `www.thewillmiller.com`. Publishing requires Cloudflare access to that Worker and its routes. Keep credentials outside the repository.

## Verification

Run the world test first. It prepares the compiled modules used by the other suites. The following commands run the type check and all test suites in a POSIX shell.

```sh
set -e
npx tsc --noEmit
node tests/world.test.cjs
for suite in tests/*.test.mjs; do node "$suite"; done
```

The tests cover navigation, collision geometry, dialogue, cameras, seating, furniture loading, character rigs, controller input and game modes. The visual checks validate the two facade shading files, lighting settings, accessory cleanup and all 15 character portraits. For a live graphics check, load the South Lawn, enter the Oval Office and Cabinet Room, compare all three lighting settings and try photo mode on a WebGL 2 device.

## Models and artwork

The player uses `public/models/trump-detailed-v4.glb`, a 60,000-triangle Meshy model with a 28-joint skeleton and eight animation clips. The staff use stylized Microsoft Rocketbox models. The game loads detailed furnishings as you enter each floor.

When changing the residence or West Wing mesh, run `node scripts/bake-facades.mjs` and commit the matching `.ao.bin` files alongside the models. Each file contains one ambient shading value per vertex. The game can still load the building if the file is absent.

- [Building, player, vehicle and grounds credits](public/models/credits.txt)
- [Staff models and license](public/models/staff/credits.txt)
- [Furniture credits](public/models/furniture/credits.txt)
- [Paintings](public/art/credits.txt), [colonnade portraits](public/art/colonnade-credits.txt) and [West Wing photographs](public/art/west-wing-history-credits.txt)
- [Rose bushes](public/textures/rose-bush-credits.txt), [helipad](public/textures/helipad-credits.txt) and [arcade artwork](public/textures/arcade-target-credits.txt)

## Scope and historical references

This unofficial game adapts public plans and photographs for exploration. Room sizes, entrances, upper floors and the construction scene are simplified or imagined. All dialogue is fictional. The cast includes current and former officials and fictional staff. The game has no government affiliation.

- [National Park Service brochure](https://www.nps.gov/whho/planyourvisit/park-brochure.htm)
- [Archived West Wing tour](https://obamawhitehouse.archives.gov/sites/default/files/docs/west-wing-tour-booklet.pdf)
- [White House Historical Association on the second floor](https://www.whitehousehistory.org/white-house-tour/the-second-floor)
- [Ballroom proposal](https://www.ncpc.gov/projects/8733/)
- [Reference audit](docs/reference-audit-2026-09-27.md) and [October visual references](docs/experience-overhaul-2026-10-04.md)
