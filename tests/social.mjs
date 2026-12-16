// node tests/social.mjs [build-directory]  (use the same SITE_URL as the build)
// node tests/social.mjs https://your-public-origin.example/
// Checks the static inputs to link previews. It never submits a URL to a platform.
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { chromium } from 'playwright-core'

const target = process.argv[2] || 'dist'
const live = /^https?:\/\//i.test(target) ? new URL(target) : null
if (live) {
  assert.ok(live.href === live.origin + '/', 'Pass a public site origin without credentials, a path, or query')
}
const origin = live?.origin || (process.env.SITE_URL ? new URL(process.env.SITE_URL).origin : '')

async function load(path, type) {
  if (!live) return readFile(join(target, path || 'index.html'))
  const url = new URL(path, live)
  const response = await fetch(url, { redirect: 'manual', signal: AbortSignal.timeout(15000) })
  assert.equal(response.status, 200, `${url} must return 200 directly, got ${response.status}`)
  const mime = response.headers.get('content-type')?.split(';')[0].trim().toLowerCase()
  assert.equal(mime, type, `Unexpected content type at ${url}: ${mime}`)
  return Buffer.from(await response.arrayBuffer())
}

const browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL || 'msedge' })
try {
  // Use the browser as a parser and JPEG decoder only. Never run page scripts
  // or load external resources, including those referenced by the live HTML.
  const page = await browser.newPage({ javaScriptEnabled: false })
  await page.route('**/*', route => route.abort())
  const titles = new Set()
  for (const path of ['', 'about.html']) {
    const html = await load(path, 'text/html')
    const name = path || 'index.html'
    assert.ok(html.length <= 1_000_000, `${name} exceeds the Messages page size guideline`)
    const parseHead = bytes => page.evaluate(source => {
      const { head } = new DOMParser().parseFromString(source, 'text/html')
      const result = {}
      function record(key, value) {
        if (Object.hasOwn(result, key)) throw new Error(`Duplicate head tag: ${key}`)
        result[key] = value
      }
      for (const title of head.querySelectorAll('title')) record('title', title.textContent)
      for (const link of head.querySelectorAll('link[rel~="canonical"]')) record('canonical', link.getAttribute('href'))
      const metadata = 'meta[name="description"], meta[property^="og:"], meta[name^="twitter:"]'
      for (const el of head.querySelectorAll(metadata)) {
        record(el.getAttribute('property') || el.name, el.getAttribute('content'))
      }
      return result
    }, bytes.toString('utf8'))
    const tags = await parseHead(html)
    // A Slack link preview can start with a range request. Keep the Open
    // Graph data readable even when only the first 2 KiB arrive.
    const prefix = await parseHead(html.subarray(0, 2048))
    for (const key of Object.keys(tags)) {
      if (key.startsWith('og:')) assert.equal(prefix[key], tags[key], `${name} needs ${key} in the first 2 KiB`)
    }

    assert.match(tags.title, /Lucas Daniel/)
    assert.ok(tags.description?.trim(), `${name} lacks a description`)
    assert.match(tags['og:image:alt'], /North Texas.*San Francisco/i, `${name} needs both ends of the trail in the image description`)
    const url = origin ? origin + '/' + path : undefined
    const expected = {
      canonical: url, 'og:url': url, 'og:type': 'profile', 'og:site_name': 'Lucas Daniel',
      'og:title': tags.title, 'og:description': tags.description,
      'og:image': origin + '/lucas-daniel.jpg', 'og:image:type': 'image/jpeg',
      'og:image:width': '1200', 'og:image:height': '630',
      'twitter:card': 'summary_large_image', 'twitter:title': tags.title,
      'twitter:description': tags.description, 'twitter:image': tags['og:image'],
      'twitter:image:alt': tags['og:image:alt']
    }
    for (const [key, value] of Object.entries(expected)) {
      assert.equal(tags[key], value, `${name} has unexpected ${key}`)
    }
    titles.add(tags.title)
    console.log(`Checked ${url || name} (${html.length} bytes), ${tags.title}`)
  }
  assert.equal(titles.size, 2, 'Home and About should have distinct preview titles')

  const image = await load('lucas-daniel.jpg', 'image/jpeg')
  assert.ok(image.length <= 5_000_000, 'JPEG exceeds the LinkedIn sharing limit')
  assert.ok(image.length >= 4 && image.readUInt16BE(0) === 0xffd8, 'Missing JPEG signature')
  assert.equal(image.readUInt16BE(image.length - 2), 0xffd9, 'Truncated JPEG')
  const dimensions = await page.evaluate(async data => {
    const img = new Image()
    img.src = 'data:image/jpeg;base64,' + data
    await img.decode()
    return [img.naturalWidth, img.naturalHeight]
  }, image.toString('base64'))
  assert.deepEqual(dimensions, [1200, 630], 'Decoded JPEG dimensions differ from metadata')
  console.log(`Decoded 1200 × 630 JPEG (${image.length} bytes)`)
  const source = await readFile(new URL('../public/lucas-daniel.jpg', import.meta.url))
  if (!image.equals(source)) {
    assert.ok(live, 'The built JPEG differs from the current source. Rebuild to update it.')
    console.warn('The live JPEG differs from the source. Check for cached artwork or image optimization.')
  }
  if (!origin) console.log('Local fallback only. Set SITE_URL and run npm run build:hosted for public sharing.')
  else if (!live) console.log('Checked local build only. No live requests made.')
} finally {
  await browser.close()
}
