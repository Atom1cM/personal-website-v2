# Lucas Daniel · Local verification

December 15–16, 2026 UTC · Windows · Microsoft Edge 159, Chrome 158 and Windows WebKit

[Trailhead](http://127.0.0.1:4186/) · [North Texas](http://127.0.0.1:4186/#before-foster) · [UW Foster](http://127.0.0.1:4186/#washington) · [Quantum Tech Partners](http://127.0.0.1:4186/#quantum) · [TD Securities](http://127.0.0.1:4186/#td) · [Travel](http://127.0.0.1:4186/#travel) · [Coffee by the fire](http://127.0.0.1:4186/#hobbies) · [San Francisco](http://127.0.0.1:4186/#summit) · [Reading view](http://127.0.0.1:4186/?view=story) · [About](http://127.0.0.1:4186/about.html)

## The walk

[Desktop scenes](scenery-desktop.webp) · [Phone scenes](scenery-phone.webp) · [Trail map](route-dec15.webp) · [Reading view and About](pages-dec15.webp)

The route runs from the trailhead through North Texas, UW Foster, Quantum Tech Partners, TD Securities, the lake and the campsite to San Francisco. The old lookout is now a bend on the way to the lake. Older bookmarks to `#overlook` and `#ideas` land at North Texas and Coffee, respectively.

Lucas and the sky keep their illustrations. The scenery checks cover 50 Three.js models including ten animated builds. A turning windmill, a live oak, bluebonnets and a Lone Star flag mark North Texas.

The Quantum watermill faces diagonally toward the trail. The wheel, side window and front steps are visible together. Across 285 layouts, the mill stayed in frame at the stop and the stream ran clear of the surrounding plants. All eight foundation corners met the terrain, and the steps stayed off the path. The wheel completed a 10.5-second revolution around its fixed axle at five sizes. Desktop, square and phone captures also covered the walk from Foster past the mill toward TD.

At camp, a steaming latte rests on a folding table beside the chair. The ivory rim and indigo blanket help separate the cup from the seat. Tests across 283 layouts found no intersections between the table, chair, fire and surrounding plants. At 390 × 844 the cup and handle occupy about 25 × 16 CSS pixels with 8 pixels of steam above the rim. At 320 × 568 the cup is still recognizable, though the foam loses detail.

The train, bridge, tunnels and shadows share the terrain’s WebGL canvas. The train repeats every 24 seconds. Walking from TD to the lake or back takes 8.8 seconds to keep the hiker’s stride in time over the longer distance. Skip walk, direct map jumps and reduced motion remain available. Opening the map pauses motion. The site is silent.

The side marker follows the direction of scrolling. The drawing climbs toward the summit. Matching numbers connect each stop to the drawing and list. On a phone, turning the screen sideways keeps the selected stop and pauses updates to the hidden route caption.

The flag and gull stay behind the ridge at Coffee. They come into view on the climb to San Francisco. From there, **Back to trailhead** goes directly to the start. Browser Back returns to San Francisco.

## Current checks

- Edge and Chrome passed the full interactive tour at 1440 × 900 and 390 × 844 and visited all eight stops after resizing to 320 × 568. The suite covers navigation, direct links, audio inactivity, motion settings, lost asset requests and graphics recovery. The layout sweep found no clipping or control collisions in 616 Edge views and 40 WebKit views. Another 296 checks compared the new chapters’ text with the projected landmarks, including simulated cutouts.
- Extra line spacing gives long headings more room and puts a light or dark background behind each paragraph. With line height set to 1.5, letter spacing to 0.12 em, word spacing to 0.16 em and paragraph spacing to 2 em, 872 Edge views and 160 WebKit views passed the clipping and overlap checks. Applying the same settings just to paragraphs kept the backing visible in all 320 additional views across both engines. The checks included 320 × 568 and 320 × 256.
- During startup the reading link can wrap in the space normally used by the map. Phone headers passed 852 focused layout and accessibility checks and a separate sweep of 3,122 cases at each spacing setting. These covered the loading and interactive states, with simulated cutouts. The normal layout keeps the LinkedIn arrow at 320 × 568 and 390 × 844. With less room it hides the arrow, then stacks the links if necessary.
- With the entry script delayed at Quantum, 156 link checks in Edge and WebKit verified the text, hit targets and space between controls. In 104 light and dark forced-color checks in Edge and Chrome, the reading link’s focus background matched the link’s width and height.
- The previous webfonts lacked letters in North Texas and Coffee. All 65 sampled headings, notes and map labels in the walk, article, map and About used the expected typeface after rebuilding the subsets. The font checks inspect the faces Chromium actually used to draw each string.
- Edge and WebKit each passed 68 reading checks. These include About round trips with JavaScript disabled, legacy bookmarks, taller headers with increased text spacing and a failed entry script. Another 56 startup cases across the two engines covered keyboard access and Back and Forward while scripts or graphics were still loading. The highlighted stop, title, chapter links and scroll position followed the selected bookmark.
- In an isolated Edge window, NVDA queued all eight automatic stop announcements with the chapter number, title and text. It also read the map controls and article headings in order. The test recorded the speech queue with a silent synthesizer. It cannot establish pronunciation or how much speech a listener hears during rapid navigation.
- The keyboard and accessibility-tree review passed 3,510 checks across standard, light forced-color and dark forced-color palettes. All 69 sampled focus outlines reached a median contrast of at least 4.48 to 1 against one of the adjacent surfaces. The desktop “Hobbies” lettering reached at least 5.81 to 1 in the sampled sky. These spot checks do not establish full WCAG conformance.
- If the article opens while “Read all eight stops” has keyboard focus, focus moves to the selected heading. Checks covered a missing entry script, unavailable WebGL, a failed scene download and an interrupted shader setup. A separate 248 checks covered browser notifications and the fallback live region on desktop and at phone size.
- When the browser supports parallel shader compilation, the graphics setup yields between readiness checks. Edge and WebKit each passed eight startup cases. These covered a held compilation, a browser without the extension, early keyboard access to the story, a failed shader, a lost graphics context and canceled loading after a required model failed. A failure during setup opens the article. Once the walk is running, context restoration rebuilds the scene.
- Ten print cases covered the walk, reading view and About on Letter and A4, including script-free versions. Each generated PDF had one page with all the expected headings. The rendered printouts include the LinkedIn address.
- On a simulated 1 Mbps connection with 150 ms latency, the Summit shortcut requested 16 additional resources on desktop and 14 at phone size, down from 31 in each previous sweep. The destination appeared before its artwork finished loading. Checks covered early Back, Forward, a delayed portrait and two failed requests for the greeting. A fallback portrait keeps a neutral description until the waving picture is ready.
- The walk simulation covered 336 trips in both directions at four frame schedules. Each arrived at the same camera pose as the direct link. Another 314 walks tested starting between stops. Peak demand stayed below 30 gait frames per second. All 180 early reversals by keyboard, wheel and swipe returned to the intended stop.

### Train startup and motion

An earlier desktop run showed a 279.1 ms gap after the train started moving. The scene now draws the opening pose and waits for the GPU and two regular frame intervals before starting idle motion. Navigation stays available. The wait ends on the first available frame after one second even if the GPU has not signaled readiness. The first step uses only one frame of travel. The 24-second period is unchanged.

| Direct TD opening | Opening pose | Longest interval during first crossing | Longest interval during return |
| --- | ---: | ---: | ---: |
| Edge, 1440 × 900 | 327.3 ms | 6.4 ms | 6.4 ms |
| Chrome, 1440 × 900 | 236.4 ms | 6.5 ms | 6.4 ms |
| Edge, 390 × 844 | 60.6 ms | 6.4 ms | 6.8 ms |
| Chrome, 390 × 844 | 54.6 ms | 7.4 ms | 6.4 ms |

The laptop submitted exactly one draw for each of 10,136 sampled callbacks while the moving train was visible, including the return from the tunnel. Median spacing was 6.1 ms and the 95th percentile was 6.2 ms in all four runs. An earlier Edge phone simulation recorded one 18.3 ms interval on return.

Twelve additional startup cases covered unavailable or delayed GPU signals, changes to motion settings, early navigation, simulated tab hiding and graphics context restoration. Restoring the context discarded the old GPU signal without WebGL errors.

These are individual local runs. Browser callbacks measure drawing work submitted by the page. They cannot establish physical display timing or guarantee a maximum delay on other hardware. Phone sizes used emulation on Windows. Measurements on a physical phone and Safari remain open.

## Sharing and artwork

The [sharing card](../public/lucas-daniel.jpg), [sample crops](sharing-crops.webp), About panoramas and image descriptions now start in North Texas. The desktop and phone illustrations each have a lossless master. Six map stamps share a 39,992-byte atlas. The windmill and latte use separate SVGs. The smaller atlas saves 14,826 bytes.

Local checks parsed both pages with scripts disabled, including their first 2 KiB, and decoded the 1200 × 630 JPEG. A second build used a reserved HTTPS example origin to check canonical and absolute sharing links offline. Both builds include the three font licenses and the Three.js license. Live link previews still require a public origin.

A clean export reproduced all 24 generated artwork and font files byte for byte. The other three web assets are independent inputs. The local archive retains 120 superseded source and artwork files plus four older desktop and phone previews. Each folder under `.local-archive/retired-*` has a manifest of original paths, sizes and SHA-256 checksums for recovery.

## December 14 archive

The following benchmarks and layout sweeps preceded the complete scenery remodel. The [former route](route-dec14.webp), [earlier reading view and About](pages-dec14.webp) and [railway crossing](railway-dec14.webp) show that build. The [December 12 report](report.md) documents the earlier map and story.

### Frame pacing

The old railway waited for a timer before asking the browser for a frame. The new version uses the trail’s single animation loop and advances the wheels, body and steam from the same display timestamp. The clock runs at the same speed through a slow frame and stops for the map, background tabs, reduced motion and graphics interruptions. A moving train can use more frames per second on a fast screen.

| Visible train at rest | Earlier build | Local preview |
| --- | ---: | ---: |
| Desktop updates per second | 24.8 | 165.0 |
| Phone viewport updates per second | 25.1 | 163.9 |
| Desktop median redraw interval | 42.3 ms | 6.1 ms |
| Phone viewport median redraw interval | 42.3 ms | 6.1 ms |
| Desktop 95th percentile interval | 42.6 ms | 6.2 ms |
| Phone viewport 95th percentile interval | 42.5 ms | 6.3 ms |

The table gives medians from three alternating 4.6-second samples per version and viewport in headless Edge 159. Both 1440 × 900 at pixel ratio 1 and 390 × 844 at pixel ratio 2 used the same RTX 5070 Laptop GPU and 165 Hz frame clock. The test counted color passes on the actual WebGL canvas. The local preview drew once per browser frame in all 4,536 sampled frames. Six callback intervals exceeded 17 ms, with a maximum of 19 ms. During a separate arrival from Quantum, median redraw spacing was 6.1 ms in both layouts.

Edge’s first compositor trace included 20 dropped frames on desktop. Eighteen came in the first 109 ms of tracing. A second trace started sampling 840 ms after enabling the profiler. It recorded 842 display events per viewport in 5.1 seconds and no dropped frames. A headless compositor cannot establish physical display timing. Windows WebKit offered far fewer callbacks, especially under concurrent load. Its timing does not predict Safari on an iPhone.

### Rendering work

When the camera rests, the train reuses the camera, terrain visibility, lighting and chapter layout. Separate checks for the camera and the sun retain offscreen objects that can still cast a shadow. Once the last coach and its shadow disappear, the display clock continues without drawing until the engine returns. New artwork, resizing and WebGL recovery still refresh the full view.

| Identical 468-step crossing | Earlier build | Revised renderer |
| --- | ---: | ---: |
| Desktop draw calls | 43,323 | 38,034 |
| Phone viewport draw calls | 23,494 | 19,368 |
| Desktop frames skipped behind the hills | 18 | 37 |
| Phone viewport frames skipped behind the hills | 69 | 109 |

These counts use the same 19.5-second simulation at 24 samples per second. They isolate work per step from the increase in refresh rate. Draw calls fell **12.2% on desktop and 17.6% at phone size**. The same comparison during walks in both directions showed 12.0% and 24.9% fewer draw calls. The scene retained full resolution at rest, 4× antialiasing, live shadows and the same geometry.

Hardware readback covered 816 sampled frames at desktop, portrait, landscape and ultrawide sizes. Of 1,201,809,900 pixels, 60 varied by a single color level. Repeating the unchanged control produced 48 such differences. Layout and viewport dimensions matched throughout. The controlled clock passed 86 checks, including 60, 90, 120, 144 and 165 Hz schedules, interrupted frames, pauses, shortcuts and a stationary touch between stops.

### First walk

The renderer now uploads one nearby illustration per moving frame when possible. In the camp approach, the busiest frame went from six new textures to one. Peak uploads including mipmaps fell from 5.105 MB to 1.867 MB. The callback that revealed camp took 1.51 ms instead of 3.47 ms. The mill reveal took 1.66 ms instead of 2.92 ms. The test saw each of the 31 landmarks upload once on a complete walk.

Spreading the uploads across frames used slightly more CPU time in total. It can also place nearby art in GPU memory before a visitor changes direction. Immediate map jumps still upload on demand. There was no extra upload work at rest at TD.

### Terrain rendering

The original prototype estimated a 43.8% reduction on an earlier scene. This hardware comparison uses the revised mountain peaks, train and shoreline. It isolates terrain grouping, visibility tests, shadow coverage and updates to the static scene root. It predates the separate railway and landmark changes above.

| Moving-frame measurement | Before | After |
| --- | ---: | ---: |
| All triangles, mean | 76,519 | 46,278 |
| Terrain triangles, mean | 68,286 | 38,045 |
| Terrain triangles in the shadow pass, mean | 25,472 | 9,776 |
| Draw calls, mean | 61.58 | 67.43 |
| GPU time at full detail, median | 0.298 ms | 0.239 ms |
| GPU time at full detail, 95th percentile | 0.514 ms | 0.505 ms |
| GPU time at adaptive detail, median | 0.243 ms | 0.183 ms |
| GPU time at adaptive detail, 95th percentile | 0.503 ms | 0.606 ms |
| CPU time at adaptive detail, median | 0.170 ms | 0.185 ms |

The renderer submitted **44.3% fewer terrain triangles** and **39.5% fewer triangles overall**. Terrain triangles in the shadow pass fell 61.6%. Smaller batches increased draw calls and CPU time slightly. Median GPU time fell in both configurations. The 95th percentile rose by 0.103 ms with adaptive detail.

The test used an NVIDIA GeForce RTX 5070 Laptop GPU through ANGLE Direct3D 11 and WebGL 2 with 4× MSAA. It sampled 351 positions at each of eight viewport sizes, including 64 stops and 2,744 moving positions. GPU timer queries covered the drawing work, and CPU timing covered the world update and draw submission. The measurements exclude network loading, DOM layout, compositing and display timing. All phone-sized measurements used the laptop GPU.

All 2,808 geometry comparisons passed. The two full sweeps in opposite orders measured 32,928 moving frames per version at adaptive detail. The largest pixel differences occurred during the translucent bridge reveal, where repeat runs of the unchanged control also varied.

### Navigation and accessibility

- The route tests check all eight chapters at 1440 × 900, 390 × 844 and 320 × 568. They cover the map, direct links, keyboard, browser history, zoom, rotation-sized resizes, motion settings, context loss and the reading fallback.
- Eight rotations with a delayed WebKit resize event preserved the summit. All 20 gesture tests in Edge and Chromium passed with motion on and off. A sideways swipe or a canceled drag keeps the current chapter. Both new regression tests reproduced the failures in the earlier build.
- Six iPhone profiles in Windows WebKit 27.2 and five Android profiles in Edge passed the emulated phone checks. The compact layout tests in those engines covered 448 chapter views and 96 map views.
- The layout sweep covered 616 stop and viewport combinations, 304 landscape cutout views and 120 portrait cutout views. No clipping or control collisions were detected. Short landscape layouts keep the advance button to the right of the hiker. Both the reading view and About fit on one page in the Letter and A4 print tests.
- NVDA 2026.3.2 ran with Edge on an isolated Windows desktop. Its speech queue exposed each heading, paragraph and illustration description, the two roles and dates on About, and the map controls. Five subsequent runs captured 160 actions, including native automatic announcements for all eight stops. Reading past each paragraph kept the current chapter and scroll position.
- With Motion focused, enabling system reduced motion transferred focus to Close. Escape returned to Trail map. The current compact dialog names the route “North Texas to San Francisco.”
- Native notifications keep the paragraph from appearing a second time in NVDA browse mode. Where the browser lacks the API or blocks it, an ARIA live region carries the announcement. Browser checks covered 44 fallback cases and 24 default and restricted notification cases across Edge, Chromium and Windows WebKit. Automatic speech from the fallback remains unverified. These checks do not establish full WCAG conformance.
- Across desktop and phone-sized tours, Edge recorded zero Web Audio contexts, media players or media requests. The automated route checks also watch for new audio contexts and media downloads.

### Profile and sharing

The trail summarizes the two internships. About lists each employer, city, title, date range and verified work. Graduation and the July 2027 start remain plans.

The [sharing image](../public/lucas-daniel.jpg) is a 1200 × 630 JPEG. All 24 offline checks passed across the default build and a build configured with a reserved example origin. They parsed the homepage and About metadata without JavaScript, including a partial response with the first 2 KiB. The [sample crops](sharing-crops.webp) show the artwork at six sizes. The centered square crop keeps the full name legible. The employer names are difficult to read in the 96-pixel thumbnail.

The site remains local pending a domain. Native LinkedIn, iMessage and Slack previews require a reachable URL. Mobile coverage used browser emulation, including WebKit on Windows. Physical iPhone, Android and Safari testing remains open.

## Repeating the local checks

Run `node tests/scenery.mjs` and `node tests/route.mjs` to exercise geometry and timing without a browser. With fontTools and WOFF support installed, `python -B scripts/prepare-art.py --check-fonts` validates the existing subsets. Use `--fonts-only` to regenerate them after changing the text.

Run `npm run build` and `node tests/social.mjs`. With a local production preview at the address above, run `npm test`. Run `node tests/railway.mjs` separately for a sustained crossing. The `TRAIL_URL` environment variable selects a different preview. The default `BROWSER_CHANNEL` is `msedge`.

Run `python -B scripts/prepare-art.py` with Pillow and fontTools to export the artwork and fonts. After changing the panorama or type, run `python -B scripts/share-card.py --crops docs/sharing-crops.webp` to refresh the card and six sample crops. Rebuild before testing.

## Before publication

Confirm the December 2026 graduation status with Lucas. Update the Foster paragraph in [the trail and reading view](../index.html) and the corresponding [About paragraph](../about.html) together. Use past tense only after graduation is confirmed. Recheck the planned July 2027 start in both pages and their sharing descriptions at the same time.

Set `SITE_URL` to the chosen HTTPS origin, run `npm run build:hosted`, then run `node tests/social.mjs` with the same environment. After publication, the checker also accepts the live origin as its first argument.

## Checks that need hardware or a public site

- On iPhone Safari and Android Chrome, open Quantum and TD from a cold start. Check the moving wheel and train, retract the browser bar, rotate the open map and pinch to zoom. Check that the controls stay clear of the screen edges and that closing the map returns to the same stop.
- With audible VoiceOver or NVDA, follow the route, skip a walk and select a stop from the map. Listen for one complete announcement per arrival. Repeat with rapid navigation to check interruptions.
- Once a public origin is available, check the title, image and crop for both URLs in the intended sharing apps. A local build can check the tags and artwork only.
