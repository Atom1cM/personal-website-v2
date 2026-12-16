# Lucas Daniel · One hour on the trail

**Archived December 12, 2026 · Earlier local build**

The [current verification guide](verification.md) supersedes this report. The images, measurements and descriptions below document the earlier route. Local links open the current build.

The opening now downloads **72% less on desktop** and **71% less on a phone-sized screen**. Visitors can follow all eight stops, jump from a drawn map or read the full story on one page. The eight-stop order, low camera, long walks and right-to-left sun are intact.

[Open the local trail](http://127.0.0.1:4186/) · [Read the story](http://127.0.0.1:4186/?view=story) · [See the campsite](http://127.0.0.1:4186/#hobbies)

## The map and the walk

The old menu listed the stops. The new illustrated map traces the meadow, river, mountain pass, lake and campsite to the Golden Gate. Each number and its matching landmark lead to the corresponding chapter. The red marker shows where you are.

![The original list on the left and the new illustrated map on the right](map-comparison.webp)

On a portrait phone, **View route** switches between the names and the drawing. Short landscape screens show a compact two-column list. Opening the map pauses the current walk. Closing it resumes the walk, and choosing a destination takes at most 1.85 seconds with motion on.

![A phone-sized stop list, route drawing and the start of the reading view](navigation.webp)

Each regular leg still takes 5.2 seconds. **Skip walk** lands immediately. A stop now has a shareable address, and the site preserves your place when the screen rotates. The sun rises on the right and sets on the left. The path still runs level across the screen at Foster.

## What changed in the story

The professional chapters now follow a question through three settings.

- **Quantum Tech Partners** pairs gaming coverage with “What keeps a player coming back for another round?”
- **TD Securities** connects the two investment banking roles and the software and semiconductor work. The copy avoids assigning a particular client or deal to either firm.
- **The overlook** asks what would make a customer pay after a free trial. The fifth chapter stays focused on curiosity.

Travel brings the people closest to Lucas into the story. At the campsite he considers the same question as a builder. “What could I build that people would keep coming back to?” San Francisco closes with the July 2027 plan and an invitation to say hello.

The December 2026 graduation and July 2027 full-time start remain **plans**. The site makes no new claim about an employer, completed deal, graduation or launched business. The valuation chart is illustrative.

The [reading view](reading.webp) uses the exact HTML chapters shown on the trail. It works without JavaScript or WebGL 2. Printing from either view includes the eight chapters and the LinkedIn address on one US Letter page in the tested browser.

## Scenery

- **Trailhead and Foster** have lighter paper grain, more distinct trail pebbles and flowers turned toward the campus camera. The bike and hall still sit beside the horizontal path.
- **Quantum, TD and the overlook** have a softly pulsing pixel heart, a glint on the briefcase clasp and a reflection on the telescope lens. The arcade base and field journal have clearer silhouettes. A pine that poked through the TD cliffs now sits farther back.
- **The lake** has folded lilies, reflected color beneath the balloons and sailboats, and ripples beside the duck family.
- **Camp and San Francisco** gain warmer evening light, a glowing lantern, flowers along the verge, glints on the bay and a small paper ferry. The tent still follows the hillside. The distant flag fades out before camp.

![Before and after the lake crossing, campsite and San Francisco scenes](scene-comparison.webp)

## What got lighter

The site is a static Vite and Three.js project. It has no application server or database. The work here reduced the amount a visitor downloads, the memory the terrain uses and the work the browser repeats while moving.

| Measured cost | Before | After | Reduction |
| --- | ---: | ---: | ---: |
| Desktop opening, 1440 × 900 | 3,407,726 B | 950,501 B | 72.1% |
| Phone opening, 390 × 844 | 3,133,248 B | 910,081 B | 71.0% |
| Desktop full tour, including the map | 3,407,726 B | 1,844,096 B | 45.9% |
| Phone full tour, including the stop list | 3,133,248 B | 1,742,887 B | 44.4% |
| Initial resources in each layout | 38 | 24 | 36.8% |
| Production output on disk | 4,423,218 B | 2,459,359 B | 44.4% |
| Terrain position, color and index buffers | 12,110,760 B | 6,332,637 B | 47.7% |

These are fresh browser contexts on the local production preview with motion enabled. The opening measurement waits for the network and fonts to settle. The full tour opens the map and visits all eight stops. A separate sweep includes every midpoint. Byte totals use Resource Timing encoded body size once per URL, including the HTML and excluding HTTP headers. The old page loaded the full set on arrival. On the phone, opening the optional drawing separately requests its SVG.

- The **reading view** used 191,293 bytes at 390 × 844. With reduced motion, the interactive opening used 778,107 bytes on desktop and 737,687 bytes on the phone layout.
- The original illustrations remain in the project. Optimized WebP copies preserve transparency, and the sky and bay retain their original resolution. A shared sheet provides miniature drawings. The unused standalone chip no longer ships.
- Nearby landmarks load first. A map click starts loading the destination. Lucas’s separate poses stay in the document, and reduced motion skips both walking strips.
- The terrain reuses corners within each folded face, packs flat colors into bytes and shares height samples with the props. Static parts of the trail skip redundant vertex updates. The terrain now uses 354,773 vertices instead of 504,615, even with 302 additional triangles for the new details.
- **Tradeoff** — Compressed JavaScript for the complete walk grew from 146,098 to 149,600 bytes. Three.js now has separate cacheable files, so editing the story or trail code can keep the same engine files. The reading view skips the engine entirely. Playwright is a development-only test dependency.

## Verification and limits

The production build and the new browser tests passed. A separate sweep checked all eight stops at 16 sizes, from 320 × 568 to 2560 × 1080. After adjusting the short screens, all 128 combinations passed checks for horizontal overflow, clipped text, sun or toolbar collisions with the copy, and clearance between the hiker and the bottom control.

I tested the route numbers, keyboard, wheel, simulated touch swipe, sound toggle, Back and Forward, direct links, reload, resizing, pausing and skipping a walk, the reduced-motion preference, and the LinkedIn destination. The normal captures had no console errors or failed HTTP requests. I also disabled JavaScript, blocked WebGL, deliberately interrupted the renderer download and simulated losing and restoring the graphics context.

An axe-core scan flagged a difference between visible and spoken stop labels. I corrected it and reran the checks on the opening, summit, map and reader at both main widths, plus the phone route drawing. The repeat scans found no violations under the selected WCAG 2.0 and 2.1 A and AA rules. The scanner left contrast over pictures for manual review. I sampled the dark lettering against the underlying art at Quantum on the phone and San Francisco at both sizes. These spot checks do not establish full WCAG conformance.

Two complete animated walks ran in headless Microsoft Edge on a Windows laptop with an NVIDIA GeForce RTX 5070 Laptop GPU. Each run clicked through all seven legs and returned to the trailhead. The phone run used the same laptop with a narrow viewport. These numbers measure browser frame callbacks, not physical phone performance.

| Seven forward walks | Before | After |
| --- | ---: | ---: |
| Desktop mean callback rate | 163.7 fps | 163.1 fps |
| Phone layout mean callback rate | 164.9 fps | 165.0 fps |
| Desktop intervals over 16.67 ms | 9 of 5,968 | 10 of 5,949 |
| Phone layout intervals over 16.67 ms | 1 of 6,011 | 0 of 6,016 |

The 95th percentile was 6.2 ms in both layouts before and after. One desktop interval reached 115.1 ms on the new build. The meaningful gains are the smaller downloads and buffers. A steady frame-rate improvement was not demonstrated. Physical phones, Safari, real cellular connections and screen-reader use remain unverified.

## Gallery

[Desktop stops](desktop.webp) · [Phone stops](phone.webp) · [Desktop transitions](walk-desktop.webp) · [Phone transitions](walk-phone.webp) · [Original map](old-map.webp) · [New map](route-map.webp)

Each stop sheet reads left to right, then down. The transition sheets show the seven midpoints and the final view. The frames below come from two live walks into Foster and San Francisco.

![Five points on the walk to Foster and five on the final approach to San Francisco](camera.webp)

## Run and maintain

1. Run `npm ci` and `npm run dev -- --port 5176` for local editing.
2. For production checks, run `npm run build`, then `npm run preview -- --host 127.0.0.1 --port 4186`. In another terminal run `npm test`. The tests default to installed Microsoft Edge. Set `BROWSER_CHANNEL` or `TRAIL_URL` to change the browser channel or URL.
3. Edit the biography and the two LinkedIn links in [index.html](../index.html). [main.js](../main.js) decides whether the full walk can load. [trail.js](../trail.js) handles movement, the map and the sun. [world.js](../world.js) builds the landscape and places the cutouts. [style.css](../style.css) controls layout, motion and printing.
4. The optimized copies are ready to build. After changing source art, run [scripts/prepare-art.py](../scripts/prepare-art.py) with Python, Pillow and fonttools with WOFF support. This optional step regenerates the web copies from the original files.

All changes are local. No public deployment or commit was made.
