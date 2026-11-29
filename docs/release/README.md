# Connected street release

The street connects all four meals with a rightward run and a continuous camera. The next building appears before arrival. The first board retains its established route, and the remaining boards have distinct platform heights, spans, ladders, and patrol routes.

| Board | Traversal | Architecture |
| --- | --- | --- |
| [Midnight Snack](board-0.jpg) | 260/520-height fire escapes and two aerial crossings | Brownstone with warm windows |
| [Sunrise Bakery](board-1.jpg) | Lower 220-height awnings and a direct 480-height roof ladder | Fired clay, limestone arches, teal shutters and a stepped roof |
| [Green Park Market](board-2.jpg) | Broad 300-height balconies and near-side access to the 560-height roof | Concrete panels, green metal frames and rooftop ventilation |
| [Bayou Bar & Grill](board-3.jpg) | Long 240-height terraces and narrower 540-height roofs | Timber siding, stone foundations and a chimney |

Every can is checked for a route from the slingshot and back. Guards remain off the clotheslines. Arrivals retain the empty sack and the six-hour meal cycle.

The offline Blender generator now builds all three additional facades, open window surrounds, storefront panels, and galvanized trash cans. The game instances repeated windows and fire escapes and merges fixed decoration by material. Live can lids, doors, residents and laundry keep their animation controls. The shared sky and city persist across block boundaries. [Bakery storefront](store-1.jpg) · [Market storefront](store-2.jpg) · [Grill storefront](store-3.jpg) · [Street crossing](street.jpg) · [Phone market](phone-market.jpg)

The raccoon and guards have articulated support and swing phases in locomotion, with flatter supporting feet and coordinated body motion. Guards preserve stride phase when switching between walking and running. Foot contact is approximate during changes of speed and direction.

Tone mapping, bloom, and the brightness of lit windows are calibrated together through the day. Render statistics count the complete frame, including shadow and post-processing passes.

## Rebuild and verify

```sh
blender --background --threads 2 --python-exit-code 1 --python art/generate.py
npm run build
npm run test:webkit
node test/shots.mjs
```

The WebKit command requires the Playwright browser matching the installed package. Install it with `node node_modules/playwright-core/cli.js install webkit`. All new meshes and materials are original to this repository.

The build includes the source and maze checks, desktop and touch integration checks, a ten-game autoplay gate, and seeded replay regression coverage. Cosmetic randomness is independent of gameplay decisions. Replays reset prior input and simulation state, and compare full results after unrelated gameplay in a different order.

Browser tests and captures use software-rendered Chrome and the Windows WebKit test browser. These provide browser-engine and control coverage. Physical iPhone and iPad Safari performance remains unverified.

The release build passed all 85 integration checks. All ten autoplay games finished with eight wins, and all ten replays matched their original full result after unrelated gameplay. WebKit passed phone and tablet layouts, touch splitting, asset loading, and the crossing to breakfast.

In fixed 1280×720 wide board views at quality 1, merging decoration into 500-unit sections reduced full-frame draw calls from 766/1099/998/1185 to 522/754/609/734 across the four boards. The sampled phone market view at 844×390, quality 0, used 213 draw calls and 258,696 triangles. These counts include all passes in the sampled frame. They describe this test setup, and physical-device frame rates remain to be measured.
