// Run against a local production preview. Override TRAIL_URL and BROWSER_CHANNEL
// to check another Vite port or an installed Chromium-based browser.
import assert from 'node:assert/strict'
import { chromium } from 'playwright-core'

const base = process.env.TRAIL_URL || 'http://127.0.0.1:4186/'
const browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL || 'msedge' })
const ids = ['trailhead', 'before-foster', 'washington', 'quantum', 'td', 'travel', 'hobbies', 'summit']
const errors = []

async function createPage(options, dropped = new Set()) {
  const page = await browser.newPage(options)
  page.setDefaultTimeout(6000)
  // Track playback independently of the visible controls. Synthesized
  // sounds can start without any media download or element in the DOM.
  const audio = await page.context().newCDPSession(page)
  audio.on('WebAudio.contextCreated', () => errors.push('Unexpected Web Audio context'))
  await audio.send('WebAudio.enable')
  page.on('request', request => {
    if (request.resourceType() === 'media') errors.push('Unexpected media request ' + request.url())
  })
  page.on('pageerror', error => errors.push(error.message))
  page.on('console', message => {
    if (dropped.has(message.location().url) && message.text().includes('ERR_CONNECTION_RESET')) return
    if (message.type() === 'error') errors.push(message.text())
  })
  page.on('response', response => {
    if (response.status() >= 400) errors.push(response.url())
  })
  return page
}

async function open(path, options, setup) {
  const page = await createPage(options)
  if (setup) await page.addInitScript(setup)
  await page.goto(new URL(path, base).href, { waitUntil: 'networkidle' })
  return page
}

// A deep link must be readable and escapable even while the entry module
// is still downloading. Do not use the normal network-idle helper here.
async function slowOpening() {
  const page = await createPage({ viewport: { width: 390, height: 844 } })
  let release
  const pending = new Promise(resolve => { release = resolve })
  await page.route(/\.js(?:\?.*)?$/, async route => {
    await pending
    await route.fallback()
  }, { times: 1 })
  try {
    await page.goto(new URL('#td', base).href, { waitUntil: 'commit' })
    await page.waitForFunction(() => document.readyState !== 'loading')
    await page.waitForSelector('html.starting .skip')
    assert.deepEqual(await page.locator('.journal section:visible').evaluateAll(nodes => nodes.map(n => n.id)), ['td'])
    assert.equal(await page.locator('.about').evaluate(el => el.hash), '#td')
    await page.click('.skip')
    await page.waitForSelector('.resume')
    assert.equal(new URL(page.url()).search, '?view=story')
    assert.equal(new URL(page.url()).hash, '#td')
    assert.equal(await page.locator('.resume').evaluate(el => el.hash), '#td')
  } finally {
    release()
    await page.close()
  }
}

async function droppedRailway() {
  const pattern = /\/railway-model(?:-[\w-]+)?\.js(?:\?.*)?$/
  for (const [id, failures] of [['td', 1], ['quantum', 1], ['quantum', 2]]) {
    const dropped = new Set()
    const page = await createPage({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' }, dropped)
    let requests = 0
    await page.route(pattern, route => {
      if (++requests > failures) return route.fallback()
      dropped.add(route.request().url())
      return route.abort('connectionreset')
    })
    const loaded = () => page.waitForResponse(response => pattern.test(response.url()) && response.ok())
    await Promise.all([
      failures === 2
        ? page.waitForEvent('console', message => message.text().includes('Unable to build the railway'))
        : loaded(),
      page.goto(new URL('#' + id, base).href, { waitUntil: 'domcontentloaded' }).then(async () => {
        if (id !== 'quantum') return
        await at(page, 3)
        assert.equal(requests, 0)
        await page.click('.advance')
      })
    ])
    await at(page, 4)
    if (failures === 2) {
      // Exhausting the retry must not start a loop on the bridge. Allow
      // another attempt once the visitor leaves and approaches it again.
      await page.setViewportSize({ width: 390, height: 765 })
      await page.waitForTimeout(450)
      assert.equal(requests, failures)
    }
    await page.keyboard.press('ArrowDown')
    await at(page, 5)
    await Promise.all([failures === 2 && loaded(), page.keyboard.press('ArrowUp')])
    await at(page, 4)
    assert.equal(requests, failures + 1)
    await page.close()
  }
}

// A failed background preload should retry when its own stop is reached,
// without starting a request loop while the visitor is still at the trailhead.
async function droppedScenery() {
  const pattern = /\/windmill(?:-[\w-]+)?\.js(?:\?.*)?$/
  const dropped = new Set()
  const page = await createPage({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' }, dropped)
  let attempts = 0
  await page.route(pattern, route => {
    if (++attempts > 2) return route.fallback()
    dropped.add(route.request().url())
    return route.abort('connectionreset')
  })
  await Promise.all([
    page.waitForEvent('console', message => message.text().includes('Unable to build windmill')),
    page.goto(base)
  ])
  await at(page, 0)
  await page.setViewportSize({ width: 390, height: 780 })
  await page.waitForTimeout(420)
  assert.equal(attempts, 2)
  await Promise.all([
    page.waitForResponse(response => pattern.test(response.url()) && response.ok()),
    page.keyboard.press('ArrowDown')
  ])
  await at(page, 1)
  await page.keyboard.press('ArrowUp')
  await at(page, 0)
  await page.keyboard.press('ArrowDown')
  await at(page, 1)
  assert.equal(attempts, 3)
  await page.close()
}

async function eveningLandscapes() {
  const page = await open('#td', { viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' })
  const files = () => page.evaluate(() => performance.getEntriesByType('resource').map(entry => entry.name))
  const loaded = name => page.waitForFunction(name =>
    performance.getEntriesByType('resource').some(entry => entry.name.includes(name)), name)
  await at(page, 4)
  assert.ok(!(await files()).some(path => path.includes('alpenglow-')))
  await page.click('.advance')
  await at(page, 5)
  await loaded('alpenglow-phone')
  assert.ok(!(await files()).some(path => path.includes('sunset-')))
  await page.click('.advance')
  await at(page, 6)
  await loaded('sunset-')
  assert.ok(!(await files()).some(path => /\/(?:gate|bay)-/.test(path)))
  await page.click('.advance')
  await at(page, 7)
  await loaded('/bay-')
  await loaded('/gate-')
  assert.equal((await files()).filter(path => path.includes('alpenglow-')).length, 1)
  await page.close()
}

async function at(page, index) {
  await page.waitForFunction(({ index, id }) => {
    const chapter = document.getElementById(id)
    return chapter.offsetWidth && !chapter.inert && Math.abs(scrollY - index * innerHeight) < 1
      && !document.querySelector('.walking') && document.querySelector('.pose:not([hidden])')?.naturalWidth
  }, { index, id: ids[index] })
  assert.equal(await page.locator('.counter').textContent(), `0${index + 1} / 08`)
  assert.equal(await page.locator('#stops [aria-current]').getAttribute('href'), '#' + ids[index])
  assert.equal(await page.locator('.journal section:visible').count(), 1)
  assert.equal(await page.evaluate(() => document.body.scrollWidth), page.viewportSize().width)
}

// A loaded webfont can still lack individual letters. Check the glyphs
// Chromium actually painted, since computed font-family hides fallbacks.
async function checkLettering(page, selector, family) {
  await page.evaluate(() => document.fonts.ready)
  const session = await page.context().newCDPSession(page)
  try {
    await session.send('DOM.enable')
    await session.send('CSS.enable')
    const { root } = await session.send('DOM.getDocument')
    const { nodeIds } = await session.send('DOM.querySelectorAll', { nodeId: root.nodeId, selector })
    assert.ok(nodeIds.length, 'No lettering found for ' + selector)
    for (const [i, nodeId] of nodeIds.entries()) {
      const { fonts } = await session.send('CSS.getPlatformFontsForNode', { nodeId })
      assert.deepEqual(fonts.map(font => font.familyName), [family],
        'Unexpected font in ' + await page.locator(selector).nth(i).textContent())
    }
  } finally {
    await session.detach()
  }
}

async function tour(viewport) {
  // Touch users get the first destination by name instead of the scroll
  // hint. The swipe test covers that version of the button.
  const directions = [
    ['Scroll to climb', 'Scroll to climb · North Texas'],
    ['Walk to Foster', 'Walk to Foster School of Business'],
    ['To Quantum', 'To Quantum Tech Partners'],
    ['To TD Securities'],
    ['To the lake', 'To the lake · Travel'],
    ['Coffee break'],
    ['To San Francisco'],
    ['Back to trailhead']
  ]
  const page = await open('', { viewport, reducedMotion: 'reduce' }, () => {
    // Exercise both notification paths, even in a single browser.
    if (innerWidth <= 390) {
      Object.defineProperty(document, 'ariaNotify', { value: undefined })
    } else if (document.ariaNotify) {
      const notify = document.ariaNotify.bind(document)
      document.ariaNotify = message => {
        window.lastNotification = message
        notify(message)
      }
    }
  })
  await at(page, 0)
  for (const nav of ['.route', '#stops']) {
    const order = await page.locator(nav + ' a').evaluateAll(links => links.map(link => link.hash.slice(1)))
    assert.deepEqual(order, ids)
  }
  const resources = await page.evaluate(() => performance.getEntriesByType('resource').map(item => item.name))
  assert.ok(!resources.some(url => /railway-model|landmark-|edge-|\/(?:camp|bay|gate)-|stride-|ascent-/.test(url)))
  const suns = []
  for (const [index, id] of ids.entries()) {
    await page.click('.map-button')
    if (index === 0 && viewport.width === 1440) await checkLettering(page, '.endpoints', 'Caveat')
    if (index === 0 && await page.locator('.switch-map').isVisible()) await page.click('.switch-map')
    const link = page.locator(`#stops a[href="#${id}"]`)
    const stamp = link.locator('.stamp')
    if (await stamp.isVisible()) {
      assert.equal(await stamp.evaluate(node => {
        const { x, y, width, height } = node.getBoundingClientRect()
        return document.elementFromPoint(x + width / 2, y + height / 2)?.closest('a')?.hash
      }), '#' + id)
    }
    await link.locator('.plot').click()
    await at(page, index)
    const [button, name = button] = directions[index]
    assert.equal(await page.locator('.advance span').textContent(), button)
    assert.equal(await page.locator('.advance').getAttribute('aria-label'), name)
    // Browsing to the live text must not scroll to the end of the runway.
    assert.equal(await page.locator('.announcement').evaluate(el => el.getBoundingClientRect().top), 0)
    if (index) {
      const context = await page.locator(`#${id} .note`).textContent()
      const title = await page.locator(`#${id} h2`).textContent()
      const message = await page.evaluate(() =>
        window.lastNotification || document.querySelector('.announcement').textContent)
      assert.ok(message.includes(context) && message.includes(title))
      assert.equal(await page.locator(`#${id} h2`).getAttribute('aria-level'), '1')
      if (await page.evaluate(() => Boolean(window.lastNotification))) {
        assert.equal(await page.locator('.announcement').textContent(), '')
      }
    }
    assert.equal(new URL(page.url()).hash, '#' + id)
    suns.push(await page.locator('.sun').evaluate(el => el.getBoundingClientRect().x + el.getBoundingClientRect().width / 2))
    assert.equal(await page.locator('.stage canvas:visible').count(), 1)
    const illustration = ['squirrel', 'windmill', 'cherry trees', 'watermill', 'railway', 'ducks', 'campfire', 'Golden Gate Bridge'][index]
    assert.ok((await page.locator('.pose:not([hidden])').getAttribute('alt')).includes(illustration))
    if (index >= 6) {
      assert.equal(await page.locator('.sun').evaluate(n => getComputedStyle(n).opacity), index === 6 ? '1' : '0')
      assert.equal(await page.locator('.night').evaluate(n => getComputedStyle(n).opacity), index === 7 ? '1' : '0')
    }
  }
  assert.ok(suns.every((value, i) => !i || value < suns[i - 1]), 'Sun must travel right to left')
  await page.click('.advance')
  await at(page, 0)
  await page.click('.map-button')
  await page.keyboard.press('Escape')
  assert.equal(await page.evaluate(() => document.activeElement.matches('.map-button')), true)
  await page.keyboard.press('ArrowDown')
  await at(page, 1)
  await page.mouse.wheel(0, 130)
  await at(page, 2)
  await page.keyboard.press('End')
  await at(page, 7)
  await page.keyboard.press('Home')
  await at(page, 0)
  await page.close()
}

async function mobileResize() {
  const page = await open('#summit', {
    viewport: { width: 393, height: 659 }, isMobile: true, hasTouch: true, reducedMotion: 'reduce'
  }, () => {
    // WebKit can clamp the scroll position two frames before delivering
    // its resize event. Install this listener before the trail starts.
    window.addEventListener('resize', event => {
      if (!event.isTrusted || innerHeight !== 852) return
      event.stopImmediatePropagation()
      window.dispatchEvent(new Event('scroll'))
      window.dispatchEvent(new Event('scrollend'))
      requestAnimationFrame(() => requestAnimationFrame(() => window.dispatchEvent(new Event('resize'))))
    }, { capture: true })
  })
  await at(page, 7)
  // A direct evening visit can leave the daytime paintings unloaded.
  const requests = await page.evaluate(() => performance.getEntriesByType('resource').map(item => item.name))
  assert.ok(!requests.some(url => /\/(?:spires|sun|cloud|cumulus)-/.test(url)))
  // The last stop exposes scroll clamping when the browser toolbar retracts.
  for (const [width, height] of [[393, 569], [393, 659], [734, 343], [393, 852], [320, 568]]) {
    await page.setViewportSize({ width, height })
    await page.waitForFunction(() => document.querySelector('.steps').offsetHeight === 8 * innerHeight)
    await at(page, 7)
    assert.equal(await page.locator('#summit').evaluate(el => getComputedStyle(el).opacity), '1')
    assert.equal(await page.locator('.advance span').textContent(), 'Back to trailhead')
    assert.equal(new URL(page.url()).hash, '#summit')
  }
  await page.tap('.advance')
  await at(page, 0)
  await page.waitForFunction(() => [...document.querySelectorAll('.sun img, .cloud, .spires img')]
    .every(image => image.complete && image.naturalWidth))
  // Summit and Trailhead already fit at 320 × 568. Visit the remaining
  // stops at that width without repeating the full map and keyboard tour.
  for (let stop = 1; stop < ids.length - 1; stop++) {
    await page.evaluate(id => { location.hash = id }, ids[stop])
    await at(page, stop)
  }
  // Simulate a landscape display with rounded corners and a home indicator.
  await page.addStyleTag({ content: ':root { --safe-left: 59px; --safe-right: 59px; --safe-bottom: 21px }' })
  for (const [width, height] of [[568, 320], [844, 390]]) {
    await page.setViewportSize({ width, height })
    for (const stop of [4, 7]) {
      await page.evaluate(id => { location.hash = id }, ids[stop])
      await at(page, stop)
      const button = await page.locator('.advance').boundingBox()
      const hiker = await page.locator('.hiker').boundingBox()
      assert.ok(hiker.x + hiker.width + 8 <= button.x || hiker.y + hiker.height + 8 <= button.y)
      assert.ok(button.x + button.width <= width - 59 && button.y + button.height <= height - 21)
    }
    await page.tap('.advance')
    await at(page, 0)
  }
  await page.close()
}

async function swipes() {
  const page = await open('#td', {
    viewport: { width: 568, height: 320 }, isMobile: true, hasTouch: true, reducedMotion: 'reduce'
  })
  const client = await page.context().newCDPSession(page)
  const touch = (type, ...touchPoints) => client.send('Input.dispatchTouchEvent', { type, touchPoints })
  await at(page, 4)
  // A horizontal swipe can drift by more than the vertical step threshold.
  for (const [dx, dy, cancel] of [[-180, -45], [-180, 45], [0, -110, true], [15, -90]]) {
    await touch('touchStart', { x: 410, y: 165 })
    for (let i = 1; i <= 6; i++) {
      await touch('touchMove', { x: 410 + dx * i / 6, y: 165 + dy * i / 6 })
    }
    await touch(cancel ? 'touchCancel' : 'touchEnd')
    await at(page, cancel || Math.abs(dx) > Math.abs(dy) ? 4 : 5)
  }
  await page.setViewportSize({ width: 390, height: 844 })
  await page.keyboard.press('Home')
  await at(page, 0)
  assert.equal(await page.locator('.advance span').textContent(), 'To North Texas')
  assert.equal(await page.locator('.advance').getAttribute('aria-label'), 'To North Texas')
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.waitForSelector('html:not(.still)')
  // A short second flick in the first half of the leg should finish it,
  // without rounding back to the trailhead or stacking a second stop.
  for (const distance of [200, 60]) {
    await touch('touchStart', { x: 170, y: 620 })
    for (let i = 1; i <= 6; i++) {
      await touch('touchMove', { x: 170, y: 620 - distance * i / 6 })
    }
    await page.waitForTimeout(60)
    await touch('touchEnd')
    if (distance === 200) await page.waitForTimeout(380)
  }
  await at(page, 1)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.waitForSelector('html.still')
  await page.tap('.advance')
  await at(page, 2)
  await page.close()
}

async function wheel() {
  const page = await open('#td', { viewport: { width: 1080, height: 768 } })
  await at(page, 4)
  for (const reducedMotion of ['no-preference', 'reduce']) {
    await page.emulateMedia({ reducedMotion })
    await page.waitForFunction(still => document.documentElement.classList.contains('still') === still,
      reducedMotion === 'reduce')
    await page.mouse.wheel(0, 120)
    await page.mouse.wheel(0, -1)
    if (reducedMotion === 'no-preference') {
      await page.waitForSelector('.walking')
      await page.click('.advance')
    }
    await at(page, 5)
    // Several small deltas can still form one deliberate reverse gesture.
    await page.evaluate(() => {
      for (let i = 0; i < 4; i++) window.dispatchEvent(new WheelEvent('wheel', { deltaY: -3, cancelable: true }))
    })
    if (reducedMotion === 'no-preference') {
      await page.waitForSelector('.walking')
      await page.click('.advance')
    }
    await at(page, 4)
  }
  await page.close()
}

async function mapReturn() {
  const page = await open('#td', { viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' })
  await at(page, 4)
  await page.click('.map-button')
  assert.equal(await page.locator('.motion-status').isVisible(), true)
  assert.equal(await page.getByRole('button', { name: 'Motion', exact: true }).isDisabled(), true)
  await page.click('.switch-map')
  await page.hover('#stops [href="#before-foster"] .plot')
  assert.equal(await page.locator('.map-current').textContent(), '02 · North Texas')
  await page.hover('#stops [href="#hobbies"] .stamp')
  assert.equal(await page.locator('.map-current').textContent(), '07 · Coffee')
  await checkLettering(page, '.map-current', 'Caveat')
  await page.keyboard.press('Tab')
  await page.focus('#stops [href="#travel"]')
  await page.hover('#stops [href="#before-foster"] .plot')
  assert.equal(await page.locator('.map-current').textContent(), '06 · Travel')
  // In landscape only the list is available. Leave the hidden live
  // region alone and show the newly focused stop on rotating back.
  await page.setViewportSize({ width: 844, height: 390 })
  await page.locator('.switch-map').waitFor({ state: 'hidden' })
  await page.focus('#stops [href="#hobbies"]')
  assert.equal(await page.locator('.map-current').textContent(), '06 · Travel')
  // The short portrait map places its pins closer together.
  await page.setViewportSize({ width: 320, height: 568 })
  await page.waitForFunction(() => document.querySelector('.map-current').textContent === '07 · Coffee')
  await page.click('#stops [href="#quantum"] .plot')
  await at(page, 3)
  await page.click('.advance')
  await at(page, 4)
  await page.waitForURL('**/#td')
  await page.goBack()
  await at(page, 3)
  assert.equal(new URL(page.url()).hash, '#quantum')
  await page.goForward()
  await at(page, 4)
  assert.equal(new URL(page.url()).hash, '#td')
  // At 400% zoom, scrolling to the last link should move only the list.
  await page.setViewportSize({ width: 320, height: 256 })
  await page.click('.map-button')
  await page.focus('#stops [href="#summit"]')
  await page.waitForFunction(() => document.querySelector('#stops').scrollTop > 0)
  assert.equal(await page.locator('#map').evaluate(map => map.scrollHeight - map.clientHeight), 0)
  assert.ok((await page.locator('.close').boundingBox()).y >= 0)
  // Switching to a scrolling sheet must not push the focused stop out of view.
  await page.setViewportSize({ width: 320, height: 230 })
  await page.waitForFunction(() => {
    const link = document.activeElement
    const rect = link.getBoundingClientRect()
    return link.hash === '#summit' && link.contains(document.elementFromPoint(rect.x + rect.width / 2, rect.y + rect.height / 2))
  })
  await page.keyboard.press('Escape')
  await at(page, 4)
  await page.setViewportSize({ width: 640, height: 320 })
  await page.keyboard.press('End')
  await at(page, 7)
  await page.focus('#summit .profile')
  await page.setViewportSize({ width: 320, height: 256 })
  await page.waitForFunction(() => document.activeElement.matches('.tools .profile'))
  await page.close()
}

async function navigation() {
  const page = await open('#td', { viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' })
  await at(page, 4)
  await page.click('.route a[href="#hobbies"]')
  await at(page, 6)
  await page.setViewportSize({ width: 390, height: 844 })
  await at(page, 6)
  await page.goBack()
  await at(page, 4)
  await page.goForward()
  await at(page, 6)
  await page.reload({ waitUntil: 'networkidle' })
  await at(page, 6)
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.click('.advance')
  await page.waitForSelector('.walking')
  assert.equal(await page.locator('.advance span').textContent(), 'Skip walk')
  await page.click('.map-button')
  const stopped = await page.evaluate(() => scrollY)
  await page.waitForTimeout(250)
  assert.equal(await page.evaluate(() => scrollY), stopped)
  await page.keyboard.press('Escape')
  await page.waitForFunction(y => scrollY > y, stopped)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await at(page, 7)
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.click('.advance')
  await at(page, 0)
  await page.keyboard.press('ArrowDown')
  await page.waitForSelector('.walking')
  await page.keyboard.press('ArrowDown')
  await page.waitForFunction(() => !document.querySelector('#before-foster').inert &&
    !document.querySelector('.walking'), null, { timeout: 3000 })
  await at(page, 1)
  await page.click('.map-button')
  assert.equal(await page.locator('audio, video, .audio').count(), 0)
  await page.click('.motion')
  assert.equal(await page.locator('.motion').getAttribute('aria-pressed'), 'false')
  await page.keyboard.press('Escape')
  await page.click('.advance')
  await at(page, 2)
  await page.click('.map-button')
  await page.click('.read-story')
  await page.waitForSelector('.resume')
  assert.equal(await page.locator('.journal section:visible').count(), 8)
  await page.close()
}

async function shortcuts() {
  // Back to trailhead is a shortcut. A direct Summit visit should not
  // download the lake, railway or camp while the camera returns.
  const summit = await open('#summit', { viewport: { width: 390, height: 844 }, reducedMotion: 'no-preference' })
  await at(summit, 7)
  const downloads = []
  summit.on('request', request => downloads.push(new URL(request.url()).pathname))
  await summit.getByRole('button', { name: 'Back to trailhead' }).click()
  await at(summit, 0)
  await summit.waitForURL('**/#trailhead')
  assert.deepEqual(downloads.filter(file => /\/(?:latte|coffee|camp|lake|overlook|railway-model|quantum)-[\w-]+\.js$/.test(file)), [])
  await summit.goBack()
  await at(summit, 7)
  await summit.goForward()
  await at(summit, 0)
  await summit.close()

  const page = await open('#td', { viewport: { width: 1280, height: 800 }, reducedMotion: 'reduce' })
  await at(page, 4)
  // Two steps in the same task leave a throttled history write pending.
  await page.evaluate(() => {
    for (let i = 0; i < 2; i++) document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }))
    document.querySelector('.route [href="#quantum"]').click()
  })
  await at(page, 3)
  assert.equal(new URL(page.url()).hash, '#quantum')
  await page.goBack()
  await at(page, 6)
  assert.equal(new URL(page.url()).hash, '#hobbies')
  await page.keyboard.press('Home')
  await at(page, 0)
  await page.click('.map-button')
  await page.locator('#stops a').last().focus()
  await page.setViewportSize({ width: 390, height: 430 })
  await page.waitForFunction(() => {
    const list = document.querySelector('#stops').getBoundingClientRect()
    const link = document.activeElement.getBoundingClientRect()
    return document.activeElement.hash === '#summit' && link.top >= list.top - 1 && link.bottom <= list.bottom + 1
  })
  assert.equal(await page.locator('#map').evaluate(dialog =>
    document.getElementById(dialog.getAttribute('aria-describedby'))?.textContent), 'North Texas to San Francisco')
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.waitForSelector('.motion:enabled')
  await page.focus('.motion')
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.waitForSelector('.motion:disabled')
  assert.equal(await page.evaluate(() => document.activeElement.matches('.close')), true)
  await page.close()
}

async function zoom() {
  const page = await open('#td', { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })
  const client = await page.context().newCDPSession(page)
  for (const reducedMotion of ['no-preference', 'reduce']) {
    await at(page, 4)
    await page.emulateMedia({ reducedMotion })
    await client.send('Emulation.setPageScaleFactor', { pageScaleFactor: 2 })
    await page.waitForSelector('html.magnified')
    await page.evaluate(() => scrollTo(0, 4.5 * innerHeight))
    await page.waitForTimeout(300)
    assert.equal(await page.locator('.journal section:visible').getAttribute('id'), 'td')
    assert.equal(await page.locator('#td').evaluate(e => getComputedStyle(e).opacity), '1')
    assert.equal(new URL(page.url()).hash, '#td')
    await client.send('Emulation.setPageScaleFactor', { pageScaleFactor: 1 })
    await at(page, 4)
  }
  await page.close()
}

async function railway() {
  const page = await open('#td', { viewport: { width: 1280, height: 800 } }, () => {
    const proto = WebGL2RenderingContext.prototype
    const clear = proto.clear
    window.paintCount = 0
    proto.clear = function (bits) {
      if (bits & this.COLOR_BUFFER_BIT) window.paintCount++
      return clear.call(this, bits)
    }
  })
  await at(page, 4)
  const resources = await page.evaluate(() => performance.getEntriesByType('resource').map(item => item.name))
  assert.equal(resources.filter(name => name.includes('railway-model')).length, 1)
  const frames = () => page.evaluate(() => window.paintCount)
  const inMotion = async () => page.waitForFunction(n => window.paintCount >= n + 3, await frames())
  async function paused() {
    // Allow a pending frame to finish before sampling the stationary view.
    await page.waitForTimeout(150)
    const before = await frames()
    await page.waitForTimeout(240)
    assert.equal(await frames(), before)
  }
  await inMotion()
  // The locomotive is visible on arrival. It should use the trail's own
  // display frames, with neither a fixed-rate timer nor a second draw loop.
  const cadence = await page.evaluate(async () => {
    const tick = () => new Promise(requestAnimationFrame)
    await tick()
    let last = window.paintCount
    const counts = []
    for (let i = 0; i < 18; i++) {
      await tick()
      counts.push(window.paintCount - last)
      last = window.paintCount
    }
    return counts
  })
  assert.ok(cadence.every(n => n <= 1) && cadence.filter(Boolean).length >= 17,
    'Expected one visible train redraw per browser frame, got ' + cadence.join(', '))
  // A moving train at a stationary camera should leave the chapter UI
  // and distant scenery alone. Count actual DOM writes, independent of FPS.
  const readChanges = await page.evaluateHandle(() => {
    const changed = new Set()
    const observer = new MutationObserver(records => {
      for (const { target } of records) changed.add(target.className)
    })
    for (const element of document.querySelectorAll('.skyline, .weather, .journal, .advance, .route')) {
      observer.observe(element, { attributes: true, childList: true, subtree: true })
    }
    return () => {
      observer.disconnect()
      return [...changed]
    }
  })
  await inMotion()
  assert.deepEqual(await readChanges.evaluate(read => read()), [])
  await readChanges.dispose()
  await page.click('.map-button')
  await paused()
  await page.keyboard.press('Escape')
  await inMotion()
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await paused()
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await inMotion()
  await page.close()
}

async function recovery() {
  const options = { viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' }
  // Simulate a single failed draw. A queued frame must never take back
  // control from the article, even after another native scroll or resize.
  for (const initial of [true, false]) {
    const failDraw = () => {
      const proto = WebGL2RenderingContext.prototype
      const draw = proto.drawElements
      proto.drawElements = function () {
        proto.drawElements = draw
        throw new Error('Simulated drawing error')
      }
    }
    const page = await open('#td', options, initial ? failDraw : null)
    if (!initial) {
      await at(page, 4)
      await page.evaluate(failDraw)
      await page.setViewportSize({ width: 380, height: 790 })
    }
    await page.waitForSelector('html:not(.trail)')
    await page.setViewportSize({ width: 390, height: 800 })
    await page.waitForTimeout(250)
    assert.equal(await page.locator('.journal section:visible:not([inert])').count(), 8)
    assert.equal(await page.locator('.journal h2[aria-level]').count(), 0)
    assert.equal(await page.locator('.about').evaluate(el => el.hash), '#td')
    assert.ok(await page.evaluate(() => {
      const events = [new KeyboardEvent('keydown', { key: 'ArrowDown', cancelable: true }),
        new WheelEvent('wheel', { deltaY: 120, cancelable: true })]
      return events.every(event => window.dispatchEvent(event))
    }))
    await page.close()
  }
}

async function restoreContext() {
  const page = await open('#td', { viewport: { width: 1140, height: 768 }, reducedMotion: 'reduce' })
  await at(page, 4)
  const available = await page.evaluate(() => {
    const gl = document.querySelector('canvas.terrain').getContext('webgl2')
    if (!gl.getExtension('WEBGL_lose_context')) return false
    // Track actual draws, since receiving a restored event alone does not
    // mean the shaders and geometry have been recreated.
    window.lose = fail => {
      const extension = gl.getExtension('WEBGL_lose_context')
      window.restore = () => extension.restoreContext()
      window.redrawn = false
      const draw = gl.drawElements
      gl.drawElements = function (...args) {
        if (!this.isContextLost()) {
          window.redrawn = true
          gl.drawElements = draw
        }
        return draw.apply(this, args)
      }
      if (fail) gl.createProgram = () => { throw new Error('Simulated shader restore error') }
      extension.loseContext()
    }
    return true
  })
  if (available) {
    for (const fail of [false, true]) {
      await page.evaluate(fail => window.lose(fail), fail)
      await page.waitForSelector('html.interrupted .skip:visible')
      await page.evaluate(() => window.restore())
      if (fail) {
        await page.waitForSelector('html:not(.trail)')
        assert.equal(await page.locator('.journal section:visible:not([inert])').count(), 8)
        assert.equal(await page.locator('.about').evaluate(el => el.hash), '#td')
      } else {
        await page.waitForFunction(() => window.redrawn)
          await at(page, 4)
        assert.equal(await page.locator('canvas.terrain').evaluate(e => e.getContext('webgl2').getError()), 0)
      }
    }
  } else console.log('Skipped context restoration. WEBGL_lose_context is unavailable.')
  await page.close()
}

async function replacementLinks() {
  for (const [alias, index] of [['#overlook', 1], ['#ideas', 6]]) {
    const hash = '#' + ids[index]
    const page = await open(alias, { viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' })
    await at(page, index)
    assert.equal(new URL(page.url()).hash, hash)
    assert.equal(await page.locator('.read-story').evaluate(link => link.hash), hash)

    // Bookmarks to the article should also resume at the new stop.
    await page.goto(new URL('?view=story' + alias, base).href)
    await page.waitForSelector('.resume')
    const chapters = page.locator('.journal section:visible:not([inert])')
    assert.deepEqual(await chapters.evaluateAll(nodes => nodes.map(node => node.id)), ids)
    const heading = await chapters.nth(index).locator('h2').boundingBox()
    assert.ok(heading.y >= 0 && heading.y + heading.height <= page.viewportSize().height,
      alias + ' should bring the replacement heading into view')
    assert.equal(await page.locator('.about').evaluate(link => link.hash), hash)
    assert.equal(await page.locator('.resume').evaluate(link => link.hash), hash)
    // A legacy link targets the note. At the bottom of a short page it
    // should remain the return point, even when the sticky header wraps.
    await page.setViewportSize({ width: 320, height: 430 })
    await page.locator(alias).evaluate(el => el.scrollIntoView())
    await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))))
    assert.equal(await page.locator('.about').evaluate(link => link.hash), hash)
    await page.addStyleTag({
      content: '* { line-height: 1.5 !important; letter-spacing: .12em !important; word-spacing: .16em !important }'
    })
    await page.waitForFunction(() => {
      const header = document.querySelector('header')
      return header.offsetHeight > 44 && parseFloat(getComputedStyle(header).getPropertyValue('--reading-height')) === header.offsetHeight
    })
    await page.locator(alias).evaluate(el => el.scrollIntoView())
    const header = await page.locator('header').boundingBox()
    assert.ok((await page.locator(alias).boundingBox()).y >= header.y + header.height - 1)
    assert.equal(await page.locator('.resume').evaluate(link => link.hash), hash)
    await page.click('.resume')
    await at(page, index)
    assert.equal(new URL(page.url()).hash, hash)
    await page.close()
  }
}

async function reading() {
  for (const mode of ['story', 'noGL', 'noJS']) {
    const page = await open(mode === 'story' ? '?view=story#td' : '#td', {
      viewport: { width: 390, height: 844 }, javaScriptEnabled: mode !== 'noJS'
    }, mode === 'noGL' ? () => { HTMLCanvasElement.prototype.getContext = () => null } : null)
    assert.deepEqual(await page.locator('.journal section:visible').evaluateAll(nodes => nodes.map(node => node.id)), ids)
    if (mode === 'story') {
      await checkLettering(page, '.journal :is(h1,h2)', 'Caprasimo')
      await checkLettering(page, '.journal .note', 'Caveat')
    }
    assert.equal(await page.locator('canvas:visible').count(), 0)
    assert.equal(await page.locator('.map-button:visible').count(), 0)
    const links = await page.locator('.profile:visible').evaluateAll(nodes => nodes.map(node => node.href))
    assert.equal(links.length, 2)
    assert.equal(links[0], links[1])
    assert.equal(new URL(links[0]).hostname, 'www.linkedin.com')
    assert.equal(await page.evaluate(() => performance.getEntriesByType('resource').some(item => /three-|landmark-/.test(item.name))), false)
    const about = page.getByRole('link', { name: 'About', exact: true })
    assert.equal(await about.evaluate(el => el.hash), '#td')
    if (mode === 'story') assert.equal(await page.locator('.resume').evaluate(el => el.hash), '#td')
    await about.click()
    const back = page.locator('.back:visible')
    assert.equal(await back.evaluate(el => el.hash), '#td')
    assert.equal(await back.evaluate(el => el.search), '?view=story')
    await back.click()
    await page.waitForURL(url => url.search === '?view=story' && url.hash === '#td')
    assert.equal(await page.locator('.journal section:visible').count(), 8)
    if (mode !== 'noJS') {
      await page.waitForSelector('.resume')
      assert.equal(await page.locator('.resume').evaluate(el => el.hash), '#td')
      if (mode === 'story') {
        // Moving back up the story should update both return links even
        // while the original heading is visible farther down the page.
        await page.locator('#quantum').evaluate(el => el.scrollIntoView())
        await page.waitForFunction(() => document.querySelector('.resume').hash === '#quantum')
        assert.equal(await page.locator('.about').evaluate(el => el.hash), '#quantum')
        assert.equal(new URL(page.url()).hash, '#td')
        await page.click('.resume')
        await at(page, 3)
      }
    }
    await page.close()
  }
}

try {
  await slowOpening()
  for (const viewport of [{ width: 1440, height: 900 }, { width: 390, height: 844 }]) {
    await tour(viewport)
    console.log(`Passed the full route at ${viewport.width} × ${viewport.height}`)
  }
  await mobileResize()
  console.log('Passed responsive resizing and all eight stops at 320 × 568')
  await swipes()
  await wheel()
  await mapReturn()
  await navigation()
  await shortcuts()
  await zoom()
  await railway()
  await droppedRailway()
  await droppedScenery()
  await eveningLandscapes()
  await recovery()
  await restoreContext()
  await replacementLinks()
  await reading()
  // The fire and latte steam share one animation loop. Switching to
  // reduced motion should let the terrain canvas settle.
  const moving = await open('#hobbies', { viewport: { width: 390, height: 844 }, reducedMotion: 'no-preference' }, () => {
    const gl = WebGL2RenderingContext.prototype
    const clear = gl.clear
    window.exposures = 0
    gl.clear = function (mask) {
      if (mask & this.COLOR_BUFFER_BIT) window.exposures++
      return clear.call(this, mask)
    }
  })
  await at(moving, 6)
  await moving.waitForFunction(n => window.exposures > n + 4, await moving.evaluate(() => window.exposures))
  assert.equal(await moving.locator('.stage canvas').count(), 1)
  await moving.emulateMedia({ reducedMotion: 'reduce' })
  await moving.waitForSelector('html.still')
  await moving.waitForTimeout(220)
  const still = await moving.evaluate(() => window.exposures)
  await moving.waitForTimeout(220)
  assert.equal(await moving.evaluate(() => window.exposures), still)
  await moving.close()
  const profile = await open('#td', { viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' })
  await profile.click('.about')
  await profile.waitForURL(url => url.pathname.endsWith('/about.html') && url.hash === '#td')
  assert.equal(await profile.locator('canvas').count(), 0)
  await profile.click('.back')
  await at(profile, 4)
  await profile.close()
  assert.deepEqual(errors, [])
  console.log('Passed navigation, zoom, resizing, reading modes, silent playback checks, railway motion and WebGL recovery.')
} finally {
  await browser.close()
}
