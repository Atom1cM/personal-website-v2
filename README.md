<h1 align="center">Lucas Daniel</h1>

<p align="center">
  <strong><a href="https://atom1cm.github.io/personal-website-v2/">Walk the trail ↗</a></strong>
  &nbsp; · &nbsp; <a href="https://atom1cm.github.io/personal-website-v2/?view=story">Read my story</a>
  &nbsp; · &nbsp; <a href="https://atom1cm.github.io/personal-website-v2/about.html">About me</a>
  &nbsp; · &nbsp; <a href="https://www.linkedin.com/in/lucas-van-daniel/">LinkedIn</a>
</p>

<a href="https://atom1cm.github.io/personal-website-v2/">
  <picture>
    <source media="(max-width: 600px)" srcset="assets/web/panorama-phone.webp">
    <img src="assets/web/panorama.webp" width="100%" alt="Walk the trail from a Texas windmill past Seattle and the mountains to the Golden Gate Bridge">
  </picture>
</a>

I grew up in North Texas, moved to Seattle to study finance at the University of Washington, and plan to start my next job in San Francisco. I put that journey into an eight-stop hike.

Along the way, a [watermill](https://atom1cm.github.io/personal-website-v2/#quantum) marks my first banking internship. A [train crossing the valley](https://atom1cm.github.io/personal-website-v2/#td) marks my second. And the [mocha by the campfire](https://atom1cm.github.io/personal-website-v2/#hobbies) is a nod to my three years as a barista.

Scroll, swipe up, or use the arrow keys to walk. Open **Trail map** to jump to any stop or turn off motion.

## Behind the scenery

The hiker and sky are illustrations. Three.js draws the terrain and landmarks, loading each scene as you approach it. The [reading view](https://atom1cm.github.io/personal-website-v2/?view=story) uses the same text and works without JavaScript or WebGL.

[Desktop scenes](docs/scenery-desktop.webp) · [Phone scenes](docs/scenery-phone.webp) · [How the site was tested](docs/verification.md)

## Run locally

With Node.js 22.12 or newer and npm installed, run these commands from the project folder.

```sh
npm ci
npm run dev
```

Open the local URL Vite prints. For a production build, run `npm run build`, then `npm run preview`.

[Testing instructions](docs/verification.md#repeating-the-local-checks) · [Publishing to GitHub Pages](docs/verification.md#publishing-to-github-pages) · [Created in T3 Code](https://t3.codes)
