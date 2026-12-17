// Run against a local production preview. Override TRAIL_URL and BROWSER_CHANNEL
// to check another Vite port or an installed Chromium-based browser.
import { deepEqual, equal, ok } from 'node:assert/strict'
import { chromium } from 'playwright-core'

const base = process.env.TRAIL_URL || 'http://127.0.0.1:4186/'
const browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL || 'msedge' })
const ids = ['trailhead', 'before-foster', 'washington', 'quantum', 'td', 'travel', 'hobbies', 'summit']
const errors = []
const phone = { width: 390, height: 844 }
const stillPhone = { viewport: phone, reducedMotion: 'reduce' }
const stillView = (width, height) => ({ viewport: { width, height }, reducedMotion: 'reduce' })
const touchScreen = { isMobile: true, hasTouch: true }
const resize = (page, width, height) => page.setViewportSize({ width, height })
const resources = page => page.evaluate(() => performance.getEntriesByType('resource').map(item => item.name))
const pageURL = page => new URL(page.url())
const linkHash = (page, selector) => page.locator(selector).evaluate(link => link.hash)
const text = (page, selector) => page.locator(selector).textContent()
const opacity = (page, selector) => page.locator(selector).evaluate(el => getComputedStyle(el).opacity)
const visibleSections = page => page.locator('.journal section:visible')
const readableSections = page => page.locator('.journal section:visible:not([inert])')
const sectionIds = sections => sections.evaluateAll(nodes => nodes.map(node => node.id))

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

async function open(path, options = stillPhone, setup) {
  const page = await createPage(options)
  if (setup) await page.addInitScript(setup)
  await page.goto(new URL(path, base).href, { waitUntil: 'networkidle' })
  return page
}

async function openStop(index, options, setup) {
  const page = await open('#' + ids[index], options, setup)
  await at(page, index)
  return page
}

async function setMotion(page, reducedMotion, ready) {
  await page.emulateMedia({ reducedMotion })
  if (ready) await page.waitForSelector(ready)
}

// A deep link must be readable and escapable even while the entry module
// is still downloading. Do not use the normal network-idle helper here.
async function slowOpening() {
  const page = await createPage({ viewport: phone })
  let release
  const pending = new Promise(resolve => { release = resolve })
  await page.route(/\.js(?:\?.*)?$/, async route => {
    await pending
    await route.fallback()
  }, { times: 1 })
  try {
    await page.goto(new URL('#td', base).href, { waitUntil: 'commit' })
    // A remote stylesheet can still be in flight when parsing finishes.
    await page.waitForFunction(() => document.readyState !== 'loading' && document.querySelector('link[rel="stylesheet"]')?.sheet)
    await page.waitForSelector('html.starting .skip')
    deepEqual(await sectionIds(visibleSections(page)), ['td'])
    equal(await linkHash(page, '.about'), '#td')
    await page.click('.skip')
    await page.waitForSelector('.resume')
    equal(pageURL(page).search, '?view=story')
    equal(pageURL(page).hash, '#td')
    equal(await linkHash(page, '.resume'), '#td')
  } finally {
    release()
    await page.close()
  }
}

// Only ignore the intentional resets. A successful retry must be a real response.
async function dropRequests(pattern, failures) {
  const dropped = new Set()
  const page = await createPage(stillPhone, dropped)
  let requests = 0
  await page.route(pattern, route => {
    if (++requests > failures) return route.fallback()
    dropped.add(route.request().url())
    return route.abort('connectionreset')
  })
  const loaded = () => page.waitForResponse(response => pattern.test(response.url()) && response.ok())
  return { page, loaded, count: () => requests }
}

async function droppedRailway() {
  for (const [id, failures] of [['td', 1], ['quantum', 1], ['quantum', 2]]) {
    const { page, count, loaded } = await dropRequests(/\/railway-model(?:-[\w-]+)?\.js(?:\?.*)?$/, failures)
    await at(page, 4, Promise.all([
      failures === 2
        ? page.waitForEvent('console', message => message.text().includes('Unable to build the railway'))
        : loaded(),
      page.goto(new URL('#' + id, base).href, { waitUntil: 'domcontentloaded' }).then(async () => {
        if (id !== 'quantum') return
        await at(page, 3)
        equal(count(), 0)
        await page.click('.advance')
      })
    ]))
    if (failures === 2) {
      // Exhausting the retry must not start a loop on the bridge. Allow
      // another attempt once the visitor leaves and approaches it again.
      await resize(page, 390, 765)
      await page.waitForTimeout(450)
      equal(count(), failures)
    }
    await at(page, 5, page.keyboard.press('ArrowDown'))
    await at(page, 4, Promise.all([failures === 2 && loaded(), page.keyboard.press('ArrowUp')]))
    equal(count(), failures + 1)
    await page.close()
  }
}

// A failed background preload should retry when its own stop is reached,
// without starting a request loop while the visitor is still at the trailhead.
async function droppedScenery() {
  const { page, count, loaded } = await dropRequests(/\/windmill(?:-[\w-]+)?\.js(?:\?.*)?$/, 2)
  await at(page, 0, Promise.all([
    page.waitForEvent('console', message => message.text().includes('Unable to build windmill')),
    page.goto(base)
  ]))
  await resize(page, 390, 780)
  await page.waitForTimeout(420)
  equal(count(), 2)
  await at(page, 1, Promise.all([loaded(), page.keyboard.press('ArrowDown')]))
  await at(page, 0, page.keyboard.press('ArrowUp'))
  await at(page, 1, page.keyboard.press('ArrowDown'))
  equal(count(), 3)
  await page.close()
}

async function eveningLandscapes() {
  const page = await openStop(4)
  const loaded = name => page.waitForFunction(name =>
    performance.getEntriesByType('resource').some(entry => entry.name.includes(name)), name)
  ok(!(await resources(page)).some(path => path.includes('alpenglow-')))
  await at(page, 5, page.click('.advance'))
  await loaded('alpenglow-phone')
  ok(!(await resources(page)).some(path => path.includes('sunset-')))
  await at(page, 6, page.click('.advance'))
  await loaded('sunset-')
  ok(!(await resources(page)).some(path => /\/(?:gate|bay)-/.test(path)))
  await at(page, 7, page.click('.advance'))
  await loaded('/bay-')
  await loaded('/gate-')
  equal((await resources(page)).filter(path => path.includes('alpenglow-')).length, 1)
  await page.close()
}

// Wait for the triggering input or history change before checking the landing.
async function at(page, index, navigation, hash) {
  if (navigation) await navigation
  await page.waitForFunction(({ index, id }) => {
    const chapter = document.getElementById(id)
    return chapter.offsetWidth && !chapter.inert && Math.abs(scrollY - index * innerHeight) < 1
      && !document.querySelector('.walking') && document.querySelector('.pose:not([hidden])')?.naturalWidth
  }, { index, id: ids[index] })
  equal(await text(page, '.counter'), `0${index + 1} / 08`)
  equal(await page.locator('#stops [aria-current]').getAttribute('href'), '#' + ids[index])
  equal(await visibleSections(page).count(), 1)
  equal(await page.evaluate(() => document.body.scrollWidth), page.viewportSize().width)
  if (hash !== undefined) equal(pageURL(page).hash, hash)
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
    ok(nodeIds.length, 'No lettering found for ' + selector)
    for (const [i, nodeId] of nodeIds.entries()) {
      const { fonts } = await session.send('CSS.getPlatformFontsForNode', { nodeId })
      deepEqual(fonts.map(font => font.familyName), [family],
        'Unexpected font in ' + await page.locator(selector).nth(i).textContent())
    }
  } finally {
    await session.detach()
  }
}

async function tour(viewport) {
  // Touch users get the first destination by name instead of the scroll
  // hint. The swipe test covers that version of the button.
  const expected = [
    ['squirrel', 'Scroll to climb', 'Scroll to climb · North Texas'],
    ['windmill', 'Walk to Foster', 'Walk to Foster School of Business'],
    ['cherry trees', 'To Quantum', 'To Quantum Tech Partners'],
    ['watermill', 'To TD Securities'],
    ['railway', 'To the lake', 'To the lake · Travel'],
    ['ducks', 'Coffee break'],
    ['campfire', 'To San Francisco'],
    ['Golden Gate Bridge', 'Back to trailhead']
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
    deepEqual(order, ids)
  }
  ok(!(await resources(page)).some(url => /railway-model|landmark-|edge-|\/(?:camp|bay|gate)-|stride-|ascent-/.test(url)))
  const suns = []
  for (const [index, id] of ids.entries()) {
    await page.click('.map-button')
    if (index === 0 && viewport.width === 1440) await checkLettering(page, '.endpoints', 'Caveat')
    if (index === 0 && await page.locator('.switch-map').isVisible()) await page.click('.switch-map')
    const link = page.locator(`#stops a[href="#${id}"]`)
    const stamp = link.locator('.stamp')
    if (await stamp.isVisible()) {
      equal(await stamp.evaluate(node => {
        const { x, y, width, height } = node.getBoundingClientRect()
        return document.elementFromPoint(x + width / 2, y + height / 2)?.closest('a')?.hash
      }), '#' + id)
    }
    await at(page, index, link.locator('.plot').click())
    ok(await page.locator('.tools .skip').isVisible())
    equal(await linkHash(page, '.skip'), index ? '#' + id : '')
    const [illustration, button, name = button] = expected[index]
    equal(await text(page, '.advance span'), button)
    equal(await page.locator('.advance').getAttribute('aria-label'), name)
    // Browsing to the live text must not scroll to the end of the runway.
    equal(await page.locator('.announcement').evaluate(el => el.getBoundingClientRect().top), 0)
    const message = await page.evaluate(() =>
      window.lastNotification || document.querySelector('.announcement').textContent)
    if (index) {
      const context = await text(page, `#${id} .note`)
      const title = await text(page, `#${id} h2`)
      equal(message, `Stop ${index + 1} of 8. ${title}. ${context}. ${await text(page, '#' + id + ' p')}`)
      equal(await page.locator(`#${id} h2`).getAttribute('aria-level'), '1')
      if (await page.evaluate(() => Boolean(window.lastNotification))) {
        equal(await text(page, '.announcement'), '')
      }
    } else {
      equal(message, 'Stop 1 of 8. Hi, I’m Lucas Daniel.')
      equal(await page.locator('#trailhead p').count(), 0)
    }
    equal(pageURL(page).hash, '#' + id)
    suns.push(await page.locator('.sun').evaluate(el => el.getBoundingClientRect().x + el.getBoundingClientRect().width / 2))
    equal(await page.locator('.stage canvas:visible').count(), 1)
    ok((await page.locator('.pose:not([hidden])').getAttribute('alt')).includes(illustration))
    if (index >= 6) {
      equal(await opacity(page, '.sun'), index === 6 ? '1' : '0')
      equal(await opacity(page, '.night'), index === 7 ? '1' : '0')
    }
  }
  ok(suns.every((value, i) => !i || value < suns[i - 1]), 'Sun must travel right to left')
  await at(page, 0, page.click('.advance'))
  await page.click('.map-button')
  await page.keyboard.press('Escape')
  equal(await page.evaluate(() => document.activeElement.matches('.map-button')), true)
  await at(page, 1, page.keyboard.press('ArrowDown'))
  await at(page, 2, page.mouse.wheel(0, 130))
  await at(page, 7, page.keyboard.press('End'))
  await at(page, 0, page.keyboard.press('Home'))
  await page.close()
}

async function mobileResize() {
  const page = await openStop(7, { ...stillView(393, 659), ...touchScreen }, () => {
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
  // A direct evening visit can leave the daytime paintings unloaded.
  ok(!(await resources(page)).some(url => /\/(?:spires|sun|cloud|cumulus)-/.test(url)))
  // The last stop exposes scroll clamping when the browser toolbar retracts.
  for (const [width, height] of [[393, 569], [393, 659], [734, 343], [393, 852], [320, 568]]) {
    await resize(page, width, height)
    await page.waitForFunction(() => document.querySelector('.steps').offsetHeight === 8 * innerHeight)
    await at(page, 7)
    equal(await opacity(page, '#summit'), '1')
    equal(await text(page, '.advance span'), 'Back to trailhead')
    equal(pageURL(page).hash, '#summit')
  }
  await at(page, 0, page.tap('.advance'))
  await page.waitForFunction(() => [...document.querySelectorAll('.sun img, .cloud, .spires img')]
    .every(image => image.complete && image.naturalWidth))
  // Summit and Trailhead already fit at 320 × 568. Visit the remaining
  // stops at that width without repeating the full map and keyboard tour.
  const jump = i => at(page, i, page.evaluate(id => { location.hash = id }, ids[i]))
  for (let stop = 1; stop < ids.length - 1; stop++) await jump(stop)
  // Simulate a landscape display with rounded corners and a home indicator.
  await page.addStyleTag({ content: ':root { --safe-left: 59px; --safe-right: 59px; --safe-bottom: 21px }' })
  for (const [width, height] of [[568, 320], [844, 390]]) {
    await resize(page, width, height)
    for (const stop of [4, 7]) {
      await jump(stop)
      const button = await page.locator('.advance').boundingBox()
      const hiker = await page.locator('.hiker').boundingBox()
      ok(hiker.x + hiker.width + 8 <= button.x || hiker.y + hiker.height + 8 <= button.y)
      ok(button.x + button.width <= width - 59 && button.y + button.height <= height - 21)
    }
    await at(page, 0, page.tap('.advance'))
  }
  await page.close()
}

async function swipes() {
  const page = await open('#td', { ...stillView(568, 320), ...touchScreen })
  const client = await page.context().newCDPSession(page)
  async function swipe(x, y, dx, dy, cancel = false, hold = 0) {
    const touch = (type, ...touchPoints) => client.send('Input.dispatchTouchEvent', { type, touchPoints })
    await touch('touchStart', { x, y })
    for (let i = 1; i <= 6; i++) await touch('touchMove', { x: x + dx * i / 6, y: y + dy * i / 6 })
    if (hold) await page.waitForTimeout(hold)
    await touch(cancel ? 'touchCancel' : 'touchEnd')
  }
  await at(page, 4)
  // A horizontal swipe can drift by more than the vertical step threshold.
  for (const [dx, dy, cancel] of [[-180, -45], [-180, 45], [0, -110, true], [15, -90]]) {
    await at(page, cancel || Math.abs(dx) > Math.abs(dy) ? 4 : 5, swipe(410, 165, dx, dy, cancel))
  }
  await page.setViewportSize(phone)
  await at(page, 0, page.keyboard.press('Home'))
  equal(await text(page, '.advance span'), 'To North Texas')
  equal(await page.locator('.advance').getAttribute('aria-label'), 'To North Texas')
  await setMotion(page, 'no-preference', 'html:not(.still)')
  // A short second flick in the first half of the leg should finish it,
  // without rounding back to the trailhead or stacking a second stop.
  await swipe(170, 620, 0, -200, false, 60)
  await page.waitForTimeout(380)
  await at(page, 1, swipe(170, 620, 0, -60, false, 60))
  await setMotion(page, 'reduce', 'html.still')
  await at(page, 2, page.tap('.advance'))
  await page.close()
}

async function wheel() {
  const page = await openStop(4, { viewport: { width: 1080, height: 768 } })
  for (const reducedMotion of ['no-preference', 'reduce']) {
    await setMotion(page, reducedMotion, reducedMotion === 'reduce' ? 'html.still' : 'html:not(.still)')
    async function finish(index) {
      if (reducedMotion === 'no-preference') {
        await page.waitForSelector('.walking')
        await page.click('.advance')
      }
      await at(page, index)
    }
    await page.mouse.wheel(0, 120)
    await page.mouse.wheel(0, -1)
    await finish(5)
    // Several small deltas can still form one deliberate reverse gesture.
    await page.evaluate(() => {
      for (let i = 0; i < 4; i++) window.dispatchEvent(new WheelEvent('wheel', { deltaY: -3, cancelable: true }))
    })
    await finish(4)
  }
  await page.close()
}

async function mapReturn() {
  const page = await openStop(4)
  await page.click('.map-button')
  equal(await page.locator('.motion-status').isVisible(), true)
  equal(await page.getByRole('button', { name: 'Motion', exact: true }).isDisabled(), true)
  await page.click('.switch-map')
  await page.hover('#stops [href="#before-foster"] .plot')
  equal(await text(page, '.map-current'), '02 · North Texas')
  await page.hover('#stops [href="#hobbies"] .stamp')
  equal(await text(page, '.map-current'), '07 · Coffee')
  await checkLettering(page, '.map-current', 'Caveat')
  await page.keyboard.press('Tab')
  await page.focus('#stops [href="#travel"]')
  await page.hover('#stops [href="#before-foster"] .plot')
  equal(await text(page, '.map-current'), '06 · Travel')
  // In landscape only the list is available. Leave the hidden live
  // region alone and show the newly focused stop on rotating back.
  await resize(page, 844, 390)
  await page.locator('.switch-map').waitFor({ state: 'hidden' })
  await page.focus('#stops [href="#hobbies"]')
  equal(await text(page, '.map-current'), '06 · Travel')
  // The short portrait map places its pins closer together.
  await resize(page, 320, 568)
  await page.waitForFunction(() => document.querySelector('.map-current').textContent === '07 · Coffee')
  await at(page, 3, page.click('#stops [href="#quantum"] .plot'))
  await at(page, 4, page.click('.advance'))
  await page.waitForURL('**/#td')
  await at(page, 3, page.goBack(), '#quantum')
  await at(page, 4, page.goForward(), '#td')
  // At 400% zoom, scrolling to the last link should move only the list.
  await resize(page, 320, 256)
  await page.click('.map-button')
  await page.focus('#stops [href="#summit"]')
  await page.waitForFunction(() => document.querySelector('#stops').scrollTop > 0)
  equal(await page.locator('#map').evaluate(map => map.scrollHeight - map.clientHeight), 0)
  ok((await page.locator('.close').boundingBox()).y >= 0)
  // Switching to a scrolling sheet must not push the focused stop out of view.
  await resize(page, 320, 230)
  await page.waitForFunction(() => {
    const link = document.activeElement
    const rect = link.getBoundingClientRect()
    return link.hash === '#summit' && link.contains(document.elementFromPoint(rect.x + rect.width / 2, rect.y + rect.height / 2))
  })
  await at(page, 4, page.keyboard.press('Escape'))
  await resize(page, 640, 320)
  await at(page, 7, page.keyboard.press('End'))
  await page.focus('#summit .profile')
  await resize(page, 320, 256)
  await page.waitForFunction(() => document.activeElement.matches('.tools .profile'))
  await page.close()
}

async function navigation() {
  const page = await openStop(4, stillView(1440, 900))
  await at(page, 6, page.click('.route a[href="#hobbies"]'))
  await at(page, 6, page.setViewportSize(phone))
  await at(page, 4, page.goBack())
  await at(page, 6, page.goForward())
  await at(page, 6, page.reload({ waitUntil: 'networkidle' }))
  await page.click('.tools .skip')
  await page.waitForURL(url => url.search === '?view=story' && url.hash === '#hobbies')
  ok((await text(page, '#hobbies p')).includes('barista for three years'))
  await at(page, 6, page.click('.resume'), '#hobbies')
  await setMotion(page, 'no-preference')
  await page.click('.advance')
  await page.waitForSelector('.walking')
  equal(await text(page, '.advance span'), 'Skip walk')
  await page.click('.map-button')
  const stopped = await page.evaluate(() => scrollY)
  await page.waitForTimeout(250)
  equal(await page.evaluate(() => scrollY), stopped)
  await page.keyboard.press('Escape')
  await page.waitForFunction(y => scrollY > y, stopped)
  await at(page, 7, setMotion(page, 'reduce'))
  await setMotion(page, 'no-preference')
  await at(page, 0, page.click('.advance'))
  await page.keyboard.press('ArrowDown')
  await page.waitForSelector('.walking')
  await page.keyboard.press('ArrowDown')
  await at(page, 1, page.waitForFunction(() => !document.querySelector('#before-foster').inert &&
    !document.querySelector('.walking'), null, { timeout: 1800 }))
  await page.click('.map-button')
  equal(await page.locator('audio, video, .audio').count(), 0)
  await page.click('.motion')
  equal(await page.locator('.motion').getAttribute('aria-pressed'), 'false')
  await page.keyboard.press('Escape')
  await at(page, 2, page.click('.advance'))
  await page.click('.map-button')
  await page.click('.read-story')
  await page.waitForSelector('.resume')
  equal(await visibleSections(page).count(), 8)
  await page.close()
}

async function shortcuts() {
  // Back to trailhead is a shortcut. A direct Summit visit should not
  // download the lake, railway or camp while the camera returns.
  const summit = await openStop(7, { viewport: phone, reducedMotion: 'no-preference' })
  const downloads = []
  summit.on('request', request => downloads.push(new URL(request.url()).pathname))
  await at(summit, 0, summit.getByRole('button', { name: 'Back to trailhead' }).click())
  await summit.waitForURL('**/#trailhead')
  deepEqual(downloads.filter(file => /\/(?:latte|coffee|camp|lake|railway-model|quantum)-[\w-]+\.js$/.test(file)), [])
  await at(summit, 7, summit.goBack())
  await at(summit, 0, summit.goForward())
  await summit.close()

  const page = await openStop(4, stillView(1280, 800))
  // Two steps in the same task leave a throttled history write pending.
  await at(page, 3, page.evaluate(() => {
    for (let i = 0; i < 2; i++) document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }))
    document.querySelector('.route [href="#quantum"]').click()
  }), '#quantum')
  await at(page, 6, page.goBack(), '#hobbies')
  await at(page, 0, page.keyboard.press('Home'))
  await page.click('.map-button')
  await page.locator('#stops a').last().focus()
  await resize(page, 390, 430)
  await page.waitForFunction(() => {
    const list = document.querySelector('#stops').getBoundingClientRect()
    const link = document.activeElement.getBoundingClientRect()
    return document.activeElement.hash === '#summit' && link.top >= list.top - 1 && link.bottom <= list.bottom + 1
  })
  equal(await page.locator('#map').evaluate(dialog =>
    document.getElementById(dialog.getAttribute('aria-describedby'))?.textContent), 'North Texas to San Francisco')
  await setMotion(page, 'no-preference', '.motion:enabled')
  await page.focus('.motion')
  await setMotion(page, 'reduce', '.motion:disabled')
  equal(await page.evaluate(() => document.activeElement.matches('.close')), true)
  await page.close()
}

async function zoom() {
  const page = await open('#td', { viewport: phone, ...touchScreen })
  const client = await page.context().newCDPSession(page)
  for (const reducedMotion of ['no-preference', 'reduce']) {
    await at(page, 4)
    await setMotion(page, reducedMotion)
    await client.send('Emulation.setPageScaleFactor', { pageScaleFactor: 2 })
    await page.waitForSelector('html.magnified')
    await page.evaluate(() => scrollTo(0, 4.5 * innerHeight))
    await page.waitForTimeout(300)
    equal(await visibleSections(page).getAttribute('id'), 'td')
    equal(await opacity(page, '#td'), '1')
    equal(pageURL(page).hash, '#td')
    await client.send('Emulation.setPageScaleFactor', { pageScaleFactor: 1 })
    await at(page, 4)
  }
  await page.close()
}

async function animatedStop(index, viewport) {
  const page = await openStop(index, { viewport, reducedMotion: 'no-preference' }, () => {
    const gl = WebGL2RenderingContext.prototype
    const clear = gl.clear
    window.paintCount = 0
    gl.clear = function (mask) {
      if (mask & this.COLOR_BUFFER_BIT) window.paintCount++
      return clear.call(this, mask)
    }
  })
  const frames = () => page.evaluate(() => window.paintCount)
  const inMotion = async (minimum = 3) => page.waitForFunction(n => window.paintCount >= n, (await frames()) + minimum)
  async function paused(settle = 150, sample = 240) {
    // Allow a pending frame to finish before sampling the stationary view.
    await page.waitForTimeout(settle)
    const before = await frames()
    await page.waitForTimeout(sample)
    equal(await frames(), before)
  }
  return { page, inMotion, paused }
}

async function railway() {
  const { page, inMotion, paused } = await animatedStop(4, { width: 1280, height: 800 })
  equal((await resources(page)).filter(name => name.includes('railway-model')).length, 1)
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
  ok(cadence.every(n => n <= 1) && cadence.filter(Boolean).length >= 17,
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
  deepEqual(await readChanges.evaluate(read => read()), [])
  await readChanges.dispose()
  await page.click('.map-button')
  await paused()
  await page.keyboard.press('Escape')
  await inMotion()
  await setMotion(page, 'reduce')
  await paused()
  await setMotion(page, 'no-preference')
  await inMotion()
  await page.close()
}

async function recovery() {
  // With workers blocked, import the same terrain module on the main thread.
  const fallback = await openStop(4, stillPhone, () => { window.Worker = undefined })
  await fallback.close()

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
    const page = initial ? await open('#td', stillPhone, failDraw) : await openStop(4)
    if (!initial) {
      await page.evaluate(failDraw)
      await resize(page, 380, 790)
    }
    await page.waitForSelector('html:not(.trail)')
    await resize(page, 390, 800)
    await page.waitForTimeout(250)
    equal(await readableSections(page).count(), 8)
    equal(await page.locator('.journal h2[aria-level]').count(), 0)
    equal(await linkHash(page, '.about'), '#td')
    ok(await page.evaluate(() => {
      const events = [new KeyboardEvent('keydown', { key: 'ArrowDown', cancelable: true }),
        new WheelEvent('wheel', { deltaY: 120, cancelable: true })]
      return events.every(event => window.dispatchEvent(event))
    }))
    await page.close()
  }
}

async function restoreContext() {
  const page = await openStop(4, stillView(1140, 768))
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
    async function restore(fail) {
      await page.evaluate(fail => window.lose(fail), fail)
      await page.waitForSelector('html.interrupted .skip:visible')
      await page.evaluate(() => window.restore())
    }
    await restore(false)
    await at(page, 4, page.waitForFunction(() => window.redrawn))
    equal(await page.locator('canvas.terrain').evaluate(e => e.getContext('webgl2').getError()), 0)
    await restore(true)
    await page.waitForSelector('html:not(.trail)')
    equal(await readableSections(page).count(), 8)
    equal(await linkHash(page, '.about'), '#td')
  } else console.log('Skipped context restoration. WEBGL_lose_context is unavailable.')
  await page.close()
}

async function replacementLinks() {
  for (const [alias, index] of [['#overlook', 1], ['#ideas', 6]]) {
    const hash = '#' + ids[index]
    const page = await open(alias)
    await at(page, index)
    equal(pageURL(page).hash, hash)
    equal(await linkHash(page, '.read-story'), hash)

    // Bookmarks to the article should also resume at the new stop.
    await page.goto(new URL('?view=story' + alias, base).href)
    await page.waitForSelector('.resume')
    const chapters = readableSections(page)
    deepEqual(await sectionIds(chapters), ids)
    const heading = await chapters.nth(index).locator('h2').boundingBox()
    ok(heading.y >= 0 && heading.y + heading.height <= page.viewportSize().height,
      alias + ' should bring the replacement heading into view')
    equal(await linkHash(page, '.about'), hash)
    equal(await linkHash(page, '.resume'), hash)
    // A legacy link targets the note. At the bottom of a short page it
    // should remain the return point, even when the sticky header wraps.
    await resize(page, 320, 430)
    await page.locator(alias).evaluate(el => el.scrollIntoView())
    await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))))
    equal(await linkHash(page, '.about'), hash)
    await page.addStyleTag({
      content: '* { line-height: 1.5 !important; letter-spacing: .12em !important; word-spacing: .16em !important }'
    })
    await page.waitForFunction(() => {
      const header = document.querySelector('header')
      return header.offsetHeight > 44 && parseFloat(getComputedStyle(header).getPropertyValue('--reading-height')) === header.offsetHeight
    })
    await page.locator(alias).evaluate(el => el.scrollIntoView())
    const header = await page.locator('header').boundingBox()
    ok((await page.locator(alias).boundingBox()).y >= header.y + header.height - 1)
    equal(await linkHash(page, '.resume'), hash)
    await at(page, index, page.click('.resume'), hash)
    await page.close()
  }
}

async function reading() {
  for (const mode of ['story', 'noGL', 'noJS']) {
    const page = await open(mode === 'story' ? '?view=story#td' : '#td', {
      viewport: phone, javaScriptEnabled: mode !== 'noJS'
    }, mode === 'noGL' ? () => { HTMLCanvasElement.prototype.getContext = () => null } : null)
    deepEqual(await sectionIds(visibleSections(page)), ids)
    if (mode === 'story') {
      await checkLettering(page, '.journal :is(h1,h2)', 'Caprasimo')
      await checkLettering(page, '.journal .note', 'Caveat')
    }
    equal(await page.locator('canvas:visible').count(), 0)
    equal(await page.locator('.map-button:visible').count(), 0)
    const links = await page.locator('.profile:visible').evaluateAll(nodes => nodes.map(node => node.href))
    equal(links.length, 2)
    equal(links[0], links[1])
    equal(new URL(links[0]).hostname, 'www.linkedin.com')
    // Chromium can record a zero-byte timing entry for a disabled script.
    const scripts = (await page.requests()).filter(r => r.resourceType() === 'script').map(r => r.url())
    const entry = await page.locator('script[src]').evaluate(script => script.src)
    deepEqual(scripts, mode === 'noJS' ? [] : [entry])
    const about = page.getByRole('link', { name: 'About', exact: true })
    equal(await about.evaluate(el => el.hash), '#td')
    if (mode === 'story') equal(await linkHash(page, '.resume'), '#td')
    await about.click()
    await page.waitForURL(url => url.pathname.endsWith('/about.html') && url.hash === '#td')
    const back = page.locator('.back:visible')
    equal(await back.evaluate(el => el.hash), '#td')
    equal(await back.evaluate(el => el.search), '?view=story')
    await back.click()
    await page.waitForURL(url => url.search === '?view=story' && url.hash === '#td')
    equal(await visibleSections(page).count(), 8)
    if (mode !== 'noJS') {
      await page.waitForSelector('.resume')
      equal(await linkHash(page, '.resume'), '#td')
      if (mode === 'story') {
        // Moving back up the story should update both return links even
        // while the original heading is visible farther down the page.
        await page.locator('#quantum').evaluate(el => el.scrollIntoView())
        await page.waitForFunction(() => document.querySelector('.resume').hash === '#quantum')
        equal(await linkHash(page, '.about'), '#quantum')
        equal(pageURL(page).hash, '#td')
        await at(page, 3, page.click('.resume'))
      }
    }
    await page.close()
  }
}

try {
  await slowOpening()
  for (const viewport of [{ width: 1440, height: 900 }, phone]) {
    await tour(viewport)
    console.log(`Passed the full route at ${viewport.width} × ${viewport.height}`)
  }
  await mobileResize()
  console.log('Passed responsive resizing and all eight stops at 320 × 568')
  for (const check of [
    swipes, wheel, mapReturn, navigation, shortcuts, zoom,
    railway, droppedRailway, droppedScenery, eveningLandscapes,
    recovery, restoreContext, replacementLinks, reading
  ]) await check()
  // The fire and latte steam share one animation loop. Switching to
  // reduced motion should let the terrain canvas settle.
  const { page: moving, inMotion, paused } = await animatedStop(6, phone)
  await inMotion(5)
  equal(await moving.locator('.stage canvas').count(), 1)
  await setMotion(moving, 'reduce', 'html.still')
  await paused(220, 220)
  await moving.close()
  const profile = await open('#td')
  await profile.click('.about')
  await profile.waitForURL(url => url.pathname.endsWith('/about.html') && url.hash === '#td')
  equal(await profile.locator('canvas').count(), 0)
  await at(profile, 4, profile.click('.back'))
  await profile.close()
  deepEqual(errors, [])
  console.log('Passed navigation, zoom, resizing, reading modes, silent playback checks, railway motion and WebGL recovery.')
} finally {
  await browser.close()
}
