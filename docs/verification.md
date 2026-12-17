# Lucas Daniel · Portfolio checks

December 15–17, 2026 UTC · Windows · Microsoft Edge 159, Chrome 158 and Windows WebKit

[Trailhead](https://atom1cm.github.io/) · [North Texas](https://atom1cm.github.io/#before-foster) · [UW Foster](https://atom1cm.github.io/#washington) · [Quantum Tech Partners](https://atom1cm.github.io/#quantum) · [TD Securities](https://atom1cm.github.io/#td) · [Travel](https://atom1cm.github.io/#travel) · [Coffee by the fire](https://atom1cm.github.io/#hobbies) · [San Francisco](https://atom1cm.github.io/#summit) · [Reading view](https://atom1cm.github.io/?view=story) · [About](https://atom1cm.github.io/about.html)

## The walk

[Desktop scenes](scenery-desktop.webp) · [Phone scenes](scenery-phone.webp) · [December 15 map](route-dec15.webp) · [December 15 reading view and About](pages-dec15.webp)

The route runs from the trailhead through North Texas, UW Foster, Quantum Tech Partners, TD Securities, the lake and the campsite to San Francisco. Older bookmarks to `#overlook` and `#ideas` land at North Texas and Coffee, respectively.

Lucas and the sky keep their illustrations. The scenery checks cover 44 Three.js models including ten animated builds. A turning windmill, a live oak, bluebonnets and a Lone Star flag mark North Texas.

The Quantum watermill faces diagonally toward the trail. The wheel, side window and front steps are visible together. Across 285 layouts, the mill stayed in frame at the stop and the stream ran clear of the surrounding plants. All eight foundation corners met the terrain, and the steps stayed off the path. The wheel completed a 10.5-second revolution around its fixed axle at five sizes. Desktop, square and phone captures also covered the walk from Foster past the mill toward TD.

At camp, a steaming latte rests on a folding table beside the chair. The ivory rim and indigo blanket help separate the cup from the seat. Tests across 283 layouts found no intersections between the table, chair, fire and surrounding plants. At 390 × 844 the cup and handle occupy about 25 × 16 CSS pixels with 8 pixels of steam above the rim. At 320 × 568 the cup is still recognizable, though the foam loses detail.

The seven walks take 23.57 seconds in total, excluding time spent reading. The longest stretch, between TD and the lake, takes 5.7 seconds in either direction. The train repeats every 24 seconds. The map pauses motion, and visitors can skip a walk, jump directly to a stop or turn motion off. The site is silent.

The side marker follows the walk. It fades during movement and returns to full contrast on hover or keyboard focus. The map and list use matching stop numbers. Rotating a phone keeps the selected stop.

**Read story** (or **Read** on smaller screens) opens the article at the current stop. **Walk the trail** returns to the chapter being read. The article highlights the linked chapter in pale gold. In the illustrated view, the paragraph gets a contrasting background when its line height exceeds 1.42 em or the window is under 320 CSS pixels tall.

The flag and gull stay behind the ridge at Coffee. They come into view on the climb to San Francisco. From there, **Back to trailhead** goes directly to the start. Browser Back returns to San Francisco.

## Current checks

- The TD paragraph uses one weight throughout. Travel fits on two lines at standard spacing in all 146 Edge and 109 WebKit sizes tested. Together the two stops passed 1,384 checks including increased spacing and simulated screen cutouts. In a separate check of 967 layouts, Travel cleared the balloons in every window at least 320 CSS pixels tall. Shorter windows use the existing contrast background.
- Edge and Chrome passed the full interactive tour. Layout checks across all eight stops passed in 2,184 Edge views and 1,376 WebKit views, including increased text spacing and simulated screen cutouts. Phone sizes used emulation on Windows.
- The tour checks the header link and full announcement at every stop. At the trailhead it announces only the stop number and greeting. Keyboard navigation, the article, JavaScript-free reading and both notification paths preserved the latest chapter text, including the national parks and barista details.
- On desktop, the waterfall stayed at the right edge of Quantum. At 390 × 844, no waterfall geometry was drawn. In samples of 120 browser callbacks on a 165 Hz display, the stationary mill went from 40 redraws to 30, and the campsite from 41 to 29. The moving train kept all 120. Turning on reduced motion stopped the idle redraws.
- Edge submitted one draw per browser callback throughout 5,035 samples of the moving train on desktop and an emulated phone, including its return from the tunnel. At 568 × 320, the last line of TD cleared the passing smokestack.
- The walk, article and About fit on one page each on Letter and A4. All ten PDF checks, including script-free pages, retained the chapter content and LinkedIn address. The About footer cleared the contact line at both sizes.

## Earlier checks

These measurements predate the latest captions, header and walking pace. The December 15 screenshots also show the previous wording.

- Edge and Chrome passed the full interactive tour at 1440 × 900 and 390 × 844 and visited all eight stops after resizing to 320 × 568. The suite covers navigation, direct links, audio inactivity, motion settings, lost asset requests and graphics recovery. The layout sweep found no clipping or control collisions in 616 Edge views and 40 WebKit views. Another 296 checks compared the new chapters’ text with the projected landmarks, including simulated cutouts.
- Extra line spacing gives long headings more room and puts a light or dark background behind each paragraph. With line height set to 1.5, letter spacing to 0.12 em, word spacing to 0.16 em and paragraph spacing to 2 em, 872 Edge views and 160 WebKit views passed the clipping and overlap checks. Applying the same settings just to paragraphs kept the backing visible in all 320 additional views across both engines. The checks included 320 × 568 and 320 × 256.
- Phone headers passed 852 focused layout and accessibility checks and a separate sweep of 3,122 cases at each spacing setting. These covered the loading and interactive states, with simulated cutouts.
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

Local and live checks parsed both pages with scripts disabled, including their first 2 KiB, and decoded the 1200 × 630 JPEG. The canonical URLs and sharing image use `https://atom1cm.github.io/`. Both builds include the three font licenses and the Three.js license.

A clean export reproduced 24 artwork and font files byte for byte. Keep `alpenglow-phone.webp`, `alpenglow-wide.webp` and `trail-map.webp` in `assets/web/`. The exporter reads its masters elsewhere and leaves those three images untouched.

The local archive retains 120 superseded files and four older previews. Each `.local-archive/retired-*` folder records the original paths, sizes and SHA-256 checksums for recovery.

## Earlier builds

The [December 12 report](https://github.com/Atom1cM/personal-website-v2/blob/9f09aad50421ada92c507ed5dc730f66f486925a/docs/report.md) and [December 14 archive](https://github.com/Atom1cM/personal-website-v2/blob/9f09aad50421ada92c507ed5dc730f66f486925a/docs/verification.md#december-14-archive) include the previous screenshots and benchmarks.

The six full-size [stamp originals](https://github.com/Atom1cM/personal-website-v2/tree/9f09aad50421ada92c507ed5dc730f66f486925a/assets/props) remain in the same revision. The current export uses a lossless sheet at the exact tile size.

## Repeating the local checks

Run `node tests/scenery.mjs` and `node tests/route.mjs` to exercise geometry and timing without a browser. With fontTools and WOFF support installed, `python -B scripts/prepare-art.py --check-fonts` validates the existing subsets. Use `--fonts-only` to regenerate them after changing the text.

Run `npm run build` and `node tests/social.mjs`. Start a production preview with `npm run preview -- --host 127.0.0.1 --port 4186 --strictPort`, then run `npm test` in another terminal. Run `node tests/railway.mjs` separately for a sustained crossing. The `TRAIL_URL` environment variable selects a different preview. The default `BROWSER_CHANNEL` is `msedge`.

Run `python -B scripts/prepare-art.py` with Pillow and fontTools to export the artwork and fonts. After changing the panorama or type, run `python -B scripts/share-card.py --crops docs/sharing-crops.webp` to refresh the card and six sample crops. Rebuild before testing.

## Publishing to GitHub Pages

The [trail and reading view](../index.html) and [About](../about.html) reflect the December 2026 graduation. If the July 2027 start changes, update both pages and their sharing descriptions together.

GitHub Pages serves the `main` branch of [Atom1cM/atom1cm.github.io](https://github.com/Atom1cM/atom1cm.github.io). The `gh-pages` branch of this source repository forwards old links to the same stop and reading mode on the shorter address. With JavaScript disabled, old bookmarks open a static copy of the story with links to the current site.

1. Set `SITE_URL` to `https://atom1cm.github.io/` and run `npm run build:hosted` followed by `node tests/social.mjs` in the same shell.
2. In a separate checkout of `Atom1cM/atom1cm.github.io`, replace the published build with the contents of `dist/`. Keep the deployment repository’s `README.md` and empty `.nojekyll` file.
3. Commit and push the build to that repository’s `main` branch. After deployment, run `node tests/social.mjs https://atom1cm.github.io/` from this source project and set `TRAIL_URL` to `https://atom1cm.github.io/` for `npm test`.

## Device and sharing checks

- On iPhone Safari and Android Chrome, open Quantum and TD from a cold start. Check the moving wheel and train, retract the browser bar, rotate the open map and pinch to zoom. Check that the controls stay clear of the screen edges and that closing the map returns to the same stop.
- With audible VoiceOver or NVDA, follow the route, skip a walk and select a stop from the map. Listen for one complete announcement per arrival. Repeat with rapid navigation to check interruptions.
- Check the title, image and crop for both URLs in the intended sharing apps. Each app may cache its own preview.
