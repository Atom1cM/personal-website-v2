import { createScene } from './scene.js'
import { prepareGraphics } from './painter.js'
import { select, sections, indexFromURL, last, setAddress, cancelAddress } from './address.js'
import { smooth, lerp, walkDuration, walkPosition } from './route.js'

const quickFinish = 850
const root = document.documentElement
const number = index => String(index + 1).padStart(2, '0')
const limit = n => Math.max(0, Math.min(last, n))
const adjacent = (from, direction) => direction > 0 ? Math.floor(from + .035) + 1 : Math.ceil(from - .035) - 1
const next = n => n >= last - .035 ? 0 : adjacent(n, 1)

// A visitor can choose instant steps for this tab. A system preference
// for reduced motion always wins, including after a live settings change.
function motionPreference(on) {
  const system = matchMedia('(prefers-reduced-motion: reduce)')
  const button = select('.motion')
  const reduced = new EventTarget()
  let still = false
  try { still = sessionStorage.getItem('trail-motion') === 'off' } catch {}
  function update() {
    const forced = system.matches
    reduced.matches = still || forced
    root.classList.toggle('still', reduced.matches)
    button.setAttribute('aria-pressed', String(!reduced.matches))
    if (forced && document.activeElement === button) select('.close').focus()
    button.disabled = forced
    select('.motion-status').hidden = !forced
    button.title = forced ? 'Reduced motion is enabled on this device' : ''
    reduced.dispatchEvent(new Event('change'))
  }
  on(button, 'click', () => {
    still = !still
    try { sessionStorage.setItem('trail-motion', still ? 'off' : 'on') } catch {}
    update()
  })
  on(system, 'change', update)
  update()
  return reduced
}

export async function prepareTrail(context, signal, readStory) {
  const graphics = await prepareGraphics(context, signal)
  return terrain => start(graphics, terrain, signal, readStory)
}

function start(graphics, terrain, signal, readStory) {
  const map = select('#map')
  const advance = select('.advance')
  const touchScreen = matchMedia('(pointer: coarse)')
  const reduced = motionPreference(on)
  const siteTitle = document.title
  const counter = select('.counter')
  const announcement = select('.announcement')
  const nativeNotifications = typeof document.ariaNotify === 'function'
    && (document.permissionsPolicy || document.featurePolicy)?.allowsFeature('aria-notify') !== false
  const stage = select('.stage')
  const runway = select('.steps')
  const readerLinks = document.querySelectorAll('.skip, .read-story, .about')
  const restoration = history.scrollRestoration
  let current = -1
  let arrived = -1
  let captionPosition, buttonTarget
  let height
  let position = indexFromURL()
  let frame
  let lastTime = 0
  let travel
  let arrival
  let wheelTime = -Infinity
  let wheelSign, wheelDistance
  let touch, settleTimer
  const scene = createScene(graphics, terrain, schedule, reduced)
  const sceneReady = performance.now()
  history.scrollRestoration = 'manual'
  signal.addEventListener('abort', () => {
    interrupt()
    if (frame != null) cancelAnimationFrame(frame)
    clearTimeout(settleTimer)
    // The fallback article follows the URL. Finish any deferred update
    // before handing it the stop visible when rendering failed.
    cancelAddress(true)
    scene.dismiss()
    map.close()
    announcement.textContent = ''
    history.scrollRestoration = restoration
  }, { once: true })

  function on(target, events, handler, options) {
    for (const type of events.split(' ')) target?.addEventListener(type, handler, { ...options, signal })
  }

  // Centres of the numbered stops and miniature landmarks on the 360 × 512 map.
  const mapPoints = [
    [63, 461, 80, 422], [222, 422, 206, 384], [296, 323, 307, 279], [182, 293, 172, 253],
    [62, 226, 99, 245], [130, 160, 67, 129], [259, 146, 292, 121], [224, 65, 224, 65]
  ]
  const route = select('.route')
  const stops = select('#stops')
  const bends = [-1, 8, -8, 6, -2, 9, -8, 2]
  const chapters = sections.map((copy, index) => {
    const heading = copy.querySelector('h1, h2')
    // Each stop is the only page heading during a walk. In the continuous
    // story the original h1 and h2 hierarchy still applies.
    if (index) heading.setAttribute('aria-level', '1')
    const title = heading.textContent
    const label = copy.dataset.label || title
    const pin = document.createElement('a')
    pin.href = '#' + copy.id
    pin.tabIndex = 0
    pin.setAttribute('aria-label', number(index) + ' ' + label)
    pin.innerHTML = `<span>${number(index)} · ${label}</span>`
    pin.style.setProperty('--bend', bends[index] + 'px')
    route.append(pin)
    const link = pin.cloneNode()
    const [x, y, sx, sy] = mapPoints[index]
    link.style.cssText = `--x:${x}; --y:${y}; --sx:${sx}; --sy:${sy}`
    link.innerHTML = `<b>${number(index)}</b> <i class="stamp" aria-hidden="true"></i> <span class="map-label">${label}</span>
      <span class="plot" data-index="${index + 1}" aria-hidden="true"></span>`
    stops.append(link)
    return { copy, pin, link, label, title }
  })

  // The small flag follows the bends in switchbacks.svg, even if the
  // visitor stops halfway between chapters. The link targets stay put.
  const locator = document.createElement('i')
  locator.className = 'locator'
  locator.setAttribute('aria-hidden', 'true')
  route.append(locator)
  function progress(position) {
    const start = Math.floor(position)
    const bend = lerp(bends[start], bends[Math.ceil(position)], smooth(position - start, 0, 1))
    locator.style.transform = `translate3d(${bend}px,${position * 100}%,0)`
  }

  function navigate(event) {
    const anchor = event.target.closest('a[href^="#"]')
    if (!anchor || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
    event.preventDefault()
    const index = indexFromURL(anchor.hash)
    if (map.open) map.close()
    jumpTo(index, 'shortcut')
  }

  on(route, 'click', navigate)

  function hide(copy) {
    if (copy.contains(document.activeElement)) advance.focus({ preventScroll: true })
    if (!copy.hidden) copy.hidden = true
  }

  function activate(index) {
    current = index
    locator.dataset.stop = index + 1
    chapters.forEach(({ copy, pin, link }, i) => {
      const active = index === i
      if (!active) hide(copy)
      copy.inert = !active
      for (const anchor of [pin, link]) {
        if (active) anchor.setAttribute('aria-current', 'step')
        else anchor.removeAttribute('aria-current')
      }
    })
    counter.textContent = number(index) + ' / ' + number(last)
    for (const link of readerLinks) link.hash = index ? sections[index].id : ''
  }

  function arrive(index) {
    if (arrived === index) return
    arrived = index
    const { copy, title } = chapters[index]
    setAddress(copy.id)
    document.title = index ? title + ' · Lucas Daniel' : siteTitle
    const note = copy.querySelector('.note').textContent
    const story = index ? `${title}. ${note}. ${copy.querySelector('p').textContent}` : `${note} ${title}.`
    const message = `Stop ${index + 1} of ${chapters.length}. ${story}`
    // Native notifications don't leave a second copy of the paragraph in
    // a screen reader's browse order. Keep the live region for other engines.
    if (nativeNotifications) document.ariaNotify(message)
    else announcement.textContent = message
  }

  const directions = ['Back to trailhead', 'To North Texas', 'Walk to Foster', 'To Quantum',
    'To TD Securities', 'To the lake', 'Coffee break', 'To San Francisco']
  function updateButton() {
    buttonTarget = travel?.to
    const destination = buttonTarget ?? next(position)
    const scrollHint = position < .035 && !touchScreen.matches
    const label = travel ? 'Skip walk' : scrollHint ? 'Scroll to climb' : directions[destination]
    const subject = chapters[destination].label
    // Expand abbreviated place names without repeating the visible words.
    const first = subject.split(' ')[0]
    const name = label.toLowerCase().includes(subject.toLowerCase()) ? label
      : label.endsWith(' ' + first) ? label + subject.slice(first.length) : label + ' · ' + subject
    if (advance.getAttribute('aria-label') === name) return
    advance.firstElementChild.textContent = label
    advance.setAttribute('aria-label', name)
    advance.classList.toggle('return', destination < position)
  }
  on(touchScreen, 'change', updateButton)

  // Once graphics fail, let the article take over the controls and focus.
  function tryScene(update, ...args) {
    try {
      update(...args)
    } catch (error) {
      readStory(error)
    }
    return !signal.aborted
  }

  function render(previous = position, elapsed = 0, now) {
    // Measure the sun's path with both header tickets in place.
    if (current === -1) root.classList.remove('starting')
    if (!tryScene(scene.render, position, previous, elapsed, now)) return
    // At rest, the scene keeps moving while the chapter, route and controls
    // stay put. A new destination can still change the button at rest.
    if (position === captionPosition && travel?.to === buttonTarget) return
    captionPosition = position
    const index = Math.round(position)
    if (index !== current) activate(index)
    progress(position)
    if (!travel) updateButton()
    const copy = sections[index]
    const distance = Math.abs(index - position)
    if (distance < .18) {
      // Leave room for the sun above the fading text on landscape phones.
      const lift = Math.min(104, height * .1)
      copy.hidden = false
      copy.style.opacity = 1 - smooth(distance, .046, .18)
      copy.style.transform = `translate3d(0,${-distance * lift}px,0)`
    } else if (!copy.hidden) hide(copy)
    if (!travel && position === index) arrive(index)
  }

  function draw(time) {
    frame = undefined
    const elapsed = Math.max(0, time - lastTime)
    lastTime = time
    const previous = position
    if (map.open) return render()
    if (travel) {
      const t = reduced.matches ? 1 : Math.min(1, Math.max(0, (time - travel.start) / travel.duration))
      position = t === 1 ? travel.to : walkPosition(travel.from, travel.to, t)
      if (t === 1) travel = null
      scrollToPosition()
    } else if (viewportReady()) {
      const target = limit(scrollY / height)
      const stop = Math.round(target)
      const rest = Math.abs(target - stop) * height < 1 ? stop : target
      const delta = rest - position
      if (document.hidden || reduced.matches || Math.abs(delta) < .0002) position = rest
      else position += delta * (1 - Math.exp(-elapsed / 70))
    }
    // The first frame can be timestamped before WebGL finishes starting.
    // Exclude setup time from the train and scenery clocks on that frame.
    const opening = current === -1 && time < sceneReady
    render(previous, elapsed, opening ? performance.now() : time)
    if (travel || previous !== position) schedule()
  }

  function schedule() {
    if (frame == null && !signal.aborted) frame = requestAnimationFrame(draw)
  }

  function scrollToPosition(target = position) {
    window.scrollTo({ top: target * height, behavior: 'instant' })
  }

  function resize() {
    // WebKit can update dvh after resize. Size the runway and each stop
    // from the same viewport height before restoring the scroll position.
    height = window.innerHeight
    runway.style.height = sections.length * height + 'px'
    if (!tryScene(scene.resize, stage.clientWidth, height)) return
    const focus = document.activeElement
    if (focus === switchMap && !focus.offsetWidth) select('.close').focus()
    if (route.contains(focus) && !route.offsetWidth) select('.map-button').focus({ preventScroll: true })
    if (focus?.matches('#summit .profile') && matchMedia('(max-width: 495px) and (max-height: 390px)').matches) {
      select('.tools .profile').focus({ preventScroll: true })
    }
    showMapPosition()
    // At high zoom the whole dialog may take over scrolling from the list.
    if (map.open && map.scrollHeight > map.clientHeight && map.contains(document.activeElement)) {
      document.activeElement.scrollIntoView({ block: 'center' })
    }
    scrollToPosition()
    schedule()
  }

  function interrupt() {
    travel = null
    arrival?.cancel()
    arrival = null
  }

  // Cut directly to shortcuts, without downloading every scene on the way.
  // Only the destination title lifts into place. The previous chapter and
  // its WebGL canvas never need to be captured or overlaid on the new view.
  function jumpTo(index, source) {
    const changed = index !== position
    touch = null
    interrupt()
    if (source === 'shortcut') setAddress(sections[index].id, true)
    position = index
    scrollToPosition()
    render()
    if (!signal.aborted && changed && !reduced.matches && source !== 'skip') {
      arrival = sections[index].animate([
        { opacity: 0, translate: '0 10px' },
        { opacity: 1, translate: '0 0' }
      ], { duration: 390, easing: 'cubic-bezier(.2,.7,.25,1)' })
    }
  }

  function walkTo(index, maxDuration = Infinity) {
    const to = limit(index)
    if (reduced.matches || magnified() || Math.abs(to - position) < .002) return jumpTo(to, 'skip')
    touch = null
    interrupt()
    if (!tryScene(scene.prepare, to, position)) return
    const duration = Math.min(walkDuration(position, to), maxDuration)
    travel = { start: performance.now(), from: position, to, duration }
    updateButton()
    schedule()
  }

  function step(direction) {
    // A second deliberate input shortens this leg. Never stack destinations
    // or restart a nearly finished walk on repeated wheel events.
    if (travel && Math.sign(travel.to - position) === direction) {
      const now = performance.now()
      if (travel.start + travel.duration - now > quickFinish) {
        travel = { from: position, to: travel.to, start: now, duration: quickFinish }
      }
      return
    }
    // A walk can start just shy of its origin as scrolling settles. Reverse
    // to that stop even before the camera crosses its exact position.
    walkTo(adjacent(travel?.to ?? position, direction))
  }

  const switchMap = select('.switch-map')
  const caption = select('.map-current')
  function describeStop(link) {
    // Remember the route choice across rotation, but leave the live region
    // untouched while the dialog is closed or CSS is showing the list.
    if (!map.open || !map.classList.contains('visual') || !switchMap.offsetWidth) return
    const index = link ? indexFromURL(link.hash) : current
    const message = chapters[index].pin.textContent
    if (caption.textContent !== message) caption.textContent = message
  }
  on(stops, 'focusin', event => describeStop(event.target))
  // On the compact drawing the caption is the only visible place name.
  // Keep a keyboard user's selection when the pointer crosses the map.
  on(stops, 'pointerover', event => {
    if (event.pointerType === 'touch' || stops.contains(document.activeElement)) return
    describeStop(event.target.closest('a'))
  })
  on(stops, 'focusout pointerleave', event => {
    const focus = event.type === 'focusout' ? event.relatedTarget : document.activeElement
    if (!stops.contains(focus)) describeStop()
  })
  function showMapPosition() {
    if (!map.open) return
    const focus = document.activeElement
    const focused = stops.contains(focus) ? focus : null
    describeStop(focused)
    if (stops.scrollHeight <= stops.clientHeight) return
    const marker = (focused || chapters[current].link).getBoundingClientRect()
    const viewport = stops.getBoundingClientRect()
    stops.scrollTop += marker.top - viewport.top - (viewport.height - marker.height) / 2
  }
  on(switchMap, 'click', () => {
    switchMap.textContent = map.classList.toggle('visual') ? 'View list' : 'View route'
    showMapPosition()
    switchMap.scrollIntoView({ block: 'nearest' })
  })
  on(select('.map-button'), 'click', () => {
    touch = null
    if (travel) travel.pausedAt = performance.now()
    scene.dismiss()
    map.showModal()
    showMapPosition()
  })
  on(map, 'close', () => {
    if (!travel) settle()
    if (travel?.pausedAt) {
      travel.start += performance.now() - travel.pausedAt
      delete travel.pausedAt
      schedule()
    }
  })
  on(select('.close'), 'click', () => map.close())
  on(map, 'click', event => {
    if (event.target !== map) return navigate(event)
    const box = map.getBoundingClientRect()
    if (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom) map.close()
  })

  on(advance, 'click', () => {
    if (travel) return jumpTo(travel.to, 'skip')
    const destination = next(position)
    if (destination === 0) jumpTo(0, 'shortcut')
    else walkTo(destination)
  })

  on(window, 'keydown', event => {
    if (map.open || event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return
    const { key } = event
    const space = key === ' '
    if (space && event.target.closest?.('button, a')) return
    const forward = space ? !event.shiftKey : ['ArrowDown', 'ArrowRight', 'PageDown'].includes(key)
    if (!forward && !space && !['ArrowUp', 'ArrowLeft', 'PageUp', 'Home', 'End'].includes(key)) return
    event.preventDefault()
    if (event.repeat) return
    if (key === 'Home' || key === 'End') jumpTo(key === 'Home' ? 0 : last)
    else step(forward ? 1 : -1)
  })

  on(window, 'wheel', event => {
    if (map.open || magnified() || event.ctrlKey || !event.deltaY || Math.abs(event.deltaX) > Math.abs(event.deltaY)) return
    if (event.cancelable) event.preventDefault()
    // A trackpad can report a few pixels in the opposite direction at
    // the end of a flick. Require a deliberate movement in either direction.
    if (event.timeStamp - wheelTime > 150) wheelSign = wheelDistance = 0
    wheelTime = event.timeStamp
    const sign = Math.sign(event.deltaY)
    if (Math.sign(wheelDistance) !== sign) wheelDistance = 0
    if (sign === wheelSign) return
    wheelDistance += event.deltaY
    if (event.deltaMode === WheelEvent.DOM_DELTA_PIXEL && Math.abs(wheelDistance) < 8) return
    wheelSign = sign
    wheelDistance = 0
    step(sign)
  }, { passive: false })

  const magnified = () => window.visualViewport?.scale > 1
  // During rotation WebKit can clamp scrollY before delivering resize.
  // Keep the current stop until its height and the viewport agree again.
  const viewportReady = () => !magnified() && height === window.innerHeight
  // A pinch changes the part of the page in view. While zoomed, panning
  // should move the viewport without advancing or fading the chapter.
  on(window.visualViewport, 'resize', () => {
    const zoomed = magnified()
    if (root.classList.contains('magnified') === zoomed) return
    root.classList.toggle('magnified', zoomed)
    if (zoomed) {
      touch = null
      interrupt()
      position = Math.round(position)
    } else scrollToPosition()
    schedule()
  })

  // Keep native panning, horizontal gestures and pinch zoom. Take over on
  // release so inertia from one quick flick cannot skip several chapters.
  on(window, 'touchstart', ({ touches }) => {
    touch = !map.open && !magnified() && touches.length === 1
      ? { x: touches[0].clientX, y: touches[0].clientY, origin: scrollY / height } : null
  }, { passive: true })
  on(window, 'touchmove', ({ touches }) => {
    if (!touch || touch.dragging || touches.length !== 1) return
    const finger = touches[0]
    const vertical = Math.abs(finger.clientY - touch.y)
    if (vertical < 6 || vertical <= Math.abs(finger.clientX - touch.x)) return
    touch.destination = travel?.to
    interrupt()
    touch.dragging = true
  }, { passive: true })
  on(window, 'touchend touchcancel', event => {
    if (!touch || event.touches.length) return
    const { x, y, origin, dragging, destination } = touch
    touch = null
    if (!dragging || map.open || magnified()) return
    const end = event.changedTouches[0]
    if (event.type === 'touchcancel' || !end || Math.abs(end.clientX - x) >= Math.abs(end.clientY - y)) {
      return walkTo(destination ?? Math.round(origin))
    }
    const swipe = (y - end.clientY) / height
    // Repeated swipes on a walk should finish that leg. Rounding a
    // small second drag to the nearest stop can send it backwards.
    if (destination != null && (destination - origin) * swipe > 0) return walkTo(destination, quickFinish)
    const delta = destination != null || reduced.matches ? swipe : scrollY / height - origin
    if (Math.abs(delta) < .12) return walkTo(destination ?? Math.round(origin + delta))
    walkTo(adjacent(destination ?? origin, delta))
  }, { passive: true })
  // A scrollbar, a browser command or assistive software can place the
  // viewport between two stops. Only settle once native input has ended.
  function settle() {
    clearTimeout(settleTimer)
    if (travel || touch || map.open || !viewportReady()) return
    const stop = Math.round(limit(scrollY / height))
    if (Math.abs(stop * height - scrollY) >= 1) scrollToPosition(stop)
  }
  on(window, 'scrollend', settle)
  on(window, 'scroll', () => {
    if (map.open || travel || magnified()) return
    schedule()
    clearTimeout(settleTimer)
    settleTimer = setTimeout(settle, 180)
  }, { passive: true })
  on(window, 'resize', resize)
  on(window, 'popstate hashchange', () => {
    cancelAddress()
    if (map.open) map.close()
    const index = indexFromURL()
    // A history entry made while loading can restore the old scroll position
    // between popstate and hashchange, after the camera has already landed.
    if (travel || position !== index) jumpTo(index)
    else scrollToPosition()
  })
  on(reduced, 'change', () => {
    arrival?.cancel()
    schedule()
  })
  // Resize schedules the first draw. Attach the opening models before that
  // frame so the initial landscape can include the landmarks and shadows.
  resize()
  if (!signal.aborted) scene.prepare(position)
}
