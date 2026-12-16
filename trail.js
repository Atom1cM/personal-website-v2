import { createScene } from './scene.js'
import { prepareGraphics } from './painter.js'
import { select, sections, indexFromURL, last, setAddress, cancelAddress } from './address.js'
import { smooth, lerp, walkDuration, walkPosition } from './route.js'

const quickFinish = 850
const number = index => String(index + 1).padStart(2, '0')
const limit = n => Math.max(0, Math.min(last, n))
const nearest = n => Math.round(n)
const next = n => n >= last - .035 ? 0 : Math.floor(n + .035) + 1

// A visitor can choose instant steps for this tab. A system preference
// for reduced motion always wins, including after a live settings change.
function motionPreference(signal) {
  const system = matchMedia('(prefers-reduced-motion: reduce)')
  const button = select('.motion')
  const reduced = new EventTarget()
  let still = false
  try { still = sessionStorage.getItem('trail-motion') === 'off' } catch {}
  function update() {
    reduced.matches = still || system.matches
    document.documentElement.classList.toggle('still', reduced.matches)
    button.setAttribute('aria-pressed', String(!reduced.matches))
    if (system.matches && document.activeElement === button) select('.close').focus()
    button.disabled = system.matches
    select('.motion-status').hidden = !system.matches
    button.title = system.matches ? 'Reduced motion is enabled on this device' : ''
    reduced.dispatchEvent(new Event('change'))
  }
  button.addEventListener('click', () => {
    still = !still
    try { sessionStorage.setItem('trail-motion', still ? 'off' : 'on') } catch {}
    update()
  }, { signal })
  system.addEventListener('change', update, { signal })
  update()
  return reduced
}

export async function prepareTrail(context, openingPose, signal, readStory) {
  const graphics = await prepareGraphics(context, signal)
  return terrain => start(graphics, terrain, openingPose, signal, readStory)
}

function start(graphics, terrain, openingPose, signal, readStory) {
  const map = select('#map')
  const advance = select('.advance')
  const touchScreen = matchMedia('(pointer: coarse)')
  const reduced = motionPreference(signal)
  const siteTitle = document.title
  const counter = select('.counter')
  const announcement = select('.announcement')
  const policy = document.permissionsPolicy || document.featurePolicy
  const nativeNotifications = typeof document.ariaNotify === 'function'
    && policy?.allowsFeature('aria-notify') !== false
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
  const scene = createScene(graphics, terrain, openingPose, schedule, reduced)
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

  function on(target, type, handler, options) {
    target?.addEventListener(type, handler, { ...options, signal })
  }

  // Centres of the numbered stops and miniature landmarks on the 360 × 512 map.
  const mapPoints = [
    [63, 461, 80, 422], [222, 422, 206, 384], [296, 323, 307, 279], [182, 293, 172, 253],
    [62, 226, 99, 245], [130, 160, 67, 129], [259, 146, 292, 121], [224, 65, 224, 65]
  ]
  const route = select('.route')
  const bends = [-1, 8, -8, 6, -2, 9, -8, 2]
  const chapters = sections.map((copy, index) => {
    const { id } = copy
    const heading = copy.querySelector('h1, h2')
    // Each stop is the only page heading during a walk. In the continuous
    // story the original h1 and h2 hierarchy still applies.
    if (index) heading.setAttribute('aria-level', '1')
    const title = heading.textContent
    const label = copy.dataset.label || title
    const pin = document.createElement('a')
    pin.href = '#' + id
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
    select('#map nav').append(link)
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
  on(map, 'click', navigate)

  function activate(index) {
    current = index
    locator.dataset.stop = index + 1
    chapters.forEach(({ copy, pin, link }, i) => {
      const active = index === i
      if (!active && copy.contains(document.activeElement)) advance.focus({ preventScroll: true })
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
    const heading = index ? `${title}. ${copy.querySelector('.note').textContent}` : title
    const message = `Stop ${index + 1} of ${chapters.length}. ${heading}. ${copy.querySelector('p').textContent}`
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

  function render(previous = position, elapsed = 0, now) {
    try {
      scene.render(position, previous, elapsed, now)
    } catch (error) {
      return readStory(error)
    }
    // At rest, the scene keeps moving while the chapter, route and controls
    // stay put. A new destination can still change the button at rest.
    if (position === captionPosition && travel?.to === buttonTarget) return
    captionPosition = position
    const index = nearest(position)
    if (current === -1) document.documentElement.classList.remove('starting')
    if (index !== current) activate(index)
    progress(position)
    updateButton()
    // Leave room for the sun above the fading text on landscape phones.
    const lift = Math.min(104, height * .1)
    for (const [order, copy] of sections.entries()) {
      const distance = Math.abs(order - position)
      if (distance >= .18) {
        if (!copy.hidden) {
          if (copy.contains(document.activeElement)) advance.focus({ preventScroll: true })
          copy.hidden = true
        }
        continue
      }
      copy.hidden = false
      copy.style.opacity = 1 - smooth(distance, .046, .18)
      copy.style.transform = `translate3d(0,${-distance * lift}px,0)`
    }
    if (!travel && position === index) arrive(index)
  }

  function draw(time) {
    frame = undefined
    const elapsed = Math.max(0, time - lastTime)
    lastTime = time
    const previous = position
    if (map.open) {
      render()
      return
    }
    if (travel) {
      const t = reduced.matches ? 1 : Math.min(1, Math.max(0, (time - travel.start) / travel.duration))
      position = walkPosition(travel.from, travel.to, t)
      if (t === 1) {
        position = travel.to
        travel = null
      }
      scrollToPosition()
    } else if (viewportReady()) {
      const target = limit(scrollY / height)
      const rest = Math.abs(target - nearest(target)) * height < 1 ? nearest(target) : target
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

  function scrollToPosition() {
    window.scrollTo({ top: position * height, behavior: 'instant' })
  }

  function resize() {
    // WebKit can update dvh after resize. Size the runway and each stop
    // from the same viewport height before restoring the scroll position.
    height = window.innerHeight
    runway.style.height = sections.length * height + 'px'
    try {
      scene.resize(stage.clientWidth, height)
    } catch (error) {
      return readStory(error)
    }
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

  function land(index, source) {
    if (source === 'shortcut') setAddress(sections[index].id, true)
    position = index
    scrollToPosition()
    render()
  }

  // Cut directly to shortcuts, without downloading every scene on the way.
  // Only the destination title lifts into place. The previous chapter and
  // its WebGL canvas never need to be captured or overlaid on the new view.
  function jumpTo(index, source) {
    const changed = index !== position
    touch = null
    interrupt()
    land(index, source)
    if (!signal.aborted && changed && !reduced.matches && source !== 'skip') {
      arrival = sections[index].animate([
        { opacity: 0, translate: '0 10px' },
        { opacity: 1, translate: '0 0' }
      ], { duration: 390, easing: 'cubic-bezier(.2,.7,.25,1)' })
    }
  }

  function walkTo(index, maxDuration = Infinity) {
    const destination = limit(index)
    const span = Math.abs(destination - position)
    touch = null
    interrupt()
    if (reduced.matches || magnified() || span < .002) {
      land(destination)
      return
    }
    try {
      scene.prepare(destination, position)
    } catch (error) {
      return readStory(error)
    }
    const duration = walkDuration(position, destination)
    travel = { start: performance.now(), from: position, to: destination, duration: Math.min(duration, maxDuration) }
    updateButton()
    schedule()
  }

  function step(forward) {
    // A second deliberate input shortens this leg. Never stack destinations
    // or restart a nearly finished walk on repeated wheel events.
    if (travel && Math.sign(travel.to - position) === (forward ? 1 : -1)) {
      const now = performance.now()
      if (travel.start + travel.duration - now > quickFinish) {
        travel = { from: position, to: travel.to, start: now, duration: quickFinish }
      }
      return
    }
    // A walk can start just shy of its origin as scrolling settles. Reverse
    // to that stop even before the camera crosses its exact position.
    if (travel) return walkTo(travel.to + (forward ? 1 : -1))
    walkTo(forward ? Math.floor(position + .035) + 1 : Math.ceil(position - .035) - 1)
  }

  const switchMap = select('.switch-map')
  const stops = select('#stops')
  const caption = select('.map-current')
  function describeStop(link) {
    // Remember the route choice across rotation, but leave the live region
    // untouched while the dialog is closed or CSS is showing the list.
    if (!map.open || !map.classList.contains('visual') || !switchMap.offsetWidth) return
    const index = link ? indexFromURL(link.hash) : current
    const message = number(index) + ' · ' + chapters[index].label
    if (caption.textContent !== message) caption.textContent = message
  }
  on(stops, 'focusin', event => describeStop(event.target))
  on(stops, 'focusout', event => {
    if (!stops.contains(event.relatedTarget)) describeStop()
  })
  // On the compact drawing the caption is the only visible place name.
  // Keep a keyboard user's selection when the pointer crosses the map.
  on(stops, 'pointerover', event => {
    if (event.pointerType === 'touch' || stops.contains(document.activeElement)) return
    describeStop(event.target.closest('a'))
  })
  on(stops, 'pointerleave', () => {
    if (!stops.contains(document.activeElement)) describeStop()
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
    if (event.target !== map) return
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
    const space = event.key === ' '
    if (space && event.target.closest?.('button, a')) return
    const forward = ['ArrowDown', 'ArrowRight', 'PageDown'].includes(event.key) || (space && !event.shiftKey)
    const backward = ['ArrowUp', 'ArrowLeft', 'PageUp'].includes(event.key) || (space && event.shiftKey)
    if (!forward && !backward && !['Home', 'End'].includes(event.key)) return
    event.preventDefault()
    if (event.repeat) return
    if (event.key === 'Home') jumpTo(0)
    else if (event.key === 'End') jumpTo(last)
    else step(forward)
  })

  on(window, 'wheel', event => {
    if (map.open || magnified() || event.ctrlKey || !event.deltaY || Math.abs(event.deltaX) > Math.abs(event.deltaY)) return
    if (event.cancelable) event.preventDefault()
    // A trackpad can report a few pixels in the opposite direction at
    // the end of a flick. Require a deliberate movement in either direction.
    if (event.timeStamp - wheelTime > 150) {
      wheelSign = 0
      wheelDistance = 0
    }
    wheelTime = event.timeStamp
    const sign = Math.sign(event.deltaY)
    if (sign === wheelSign) {
      wheelDistance = 0
      return
    }
    if (Math.sign(wheelDistance) !== sign) wheelDistance = 0
    wheelDistance += event.deltaY
    if (event.deltaMode === WheelEvent.DOM_DELTA_PIXEL && Math.abs(wheelDistance) < 8) return
    wheelSign = sign
    wheelDistance = 0
    step(sign > 0)
  }, { passive: false })

  const magnified = () => window.visualViewport?.scale > 1
  // During rotation WebKit can clamp scrollY before delivering resize.
  // Keep the current stop until its height and the viewport agree again.
  const viewportReady = () => !magnified() && height === window.innerHeight
  // A pinch changes the part of the page in view. While zoomed, panning
  // should move the viewport without advancing or fading the chapter.
  on(window.visualViewport, 'resize', () => {
    const root = document.documentElement
    const zoomed = magnified()
    if (root.classList.contains('magnified') === zoomed) return
    root.classList.toggle('magnified', zoomed)
    if (zoomed) {
      touch = null
      interrupt()
      position = nearest(position)
    } else scrollToPosition()
    schedule()
  })

  // Keep native panning, horizontal gestures and pinch zoom. Take over on
  // release so inertia from one quick flick cannot skip several chapters.
  on(window, 'touchstart', event => {
    touch = !map.open && !magnified() && event.touches.length === 1
      ? { x: event.touches[0].clientX, y: event.touches[0].clientY, origin: scrollY / height } : null
  }, { passive: true })
  on(window, 'touchmove', event => {
    if (!touch || touch.dragging || event.touches.length !== 1) return
    const finger = event.touches[0]
    const vertical = Math.abs(finger.clientY - touch.y)
    if (vertical < 6 || vertical <= Math.abs(finger.clientX - touch.x)) return
    touch.destination = travel?.to
    interrupt()
    touch.dragging = true
  }, { passive: true })
  for (const type of ['touchend', 'touchcancel']) {
    on(window, type, event => {
      if (!touch || event.touches.length) return
      const { x, y, origin, dragging, destination } = touch
      touch = null
      if (!dragging || map.open || magnified()) return
      const end = event.changedTouches[0]
      if (type === 'touchcancel' || !end || Math.abs(end.clientX - x) >= Math.abs(end.clientY - y)) {
        walkTo(destination ?? nearest(origin))
        return
      }
      const swipe = (y - end.clientY) / height
      // Repeated swipes on a walk should finish that leg. Rounding a
      // small second drag to the nearest stop can send it backwards.
      if (destination != null && (Math.abs(swipe) < .12 || (destination - origin) * swipe > 0)) {
        walkTo(destination, (destination - origin) * swipe > 0 ? quickFinish : Infinity)
        return
      }
      if (destination != null) return walkTo(destination + (swipe > 0 ? 1 : -1))
      const delta = reduced.matches ? swipe : scrollY / height - origin
      const target = Math.abs(delta) < .12 ? nearest(origin + delta)
        : delta > 0 ? Math.floor(origin + .035) + 1 : Math.ceil(origin - .035) - 1
      walkTo(target)
    }, { passive: true })
  }
  // A scrollbar, a browser command or assistive software can place the
  // viewport between two stops. Only settle once native input has ended.
  function settle() {
    clearTimeout(settleTimer)
    if (travel || touch || map.open || !viewportReady()) return
    const top = nearest(limit(scrollY / height)) * height
    if (Math.abs(top - scrollY) >= 1) window.scrollTo({ top, behavior: 'instant' })
  }
  on(window, 'scrollend', settle)
  on(window, 'scroll', () => {
    if (map.open || travel || magnified()) return
    schedule()
    clearTimeout(settleTimer)
    settleTimer = setTimeout(settle, 180)
  }, { passive: true })
  on(window, 'resize', resize)
  function followAddress() {
    cancelAddress()
    if (map.open) map.close()
    const index = indexFromURL()
    // A history entry made while loading can restore the old scroll position
    // between popstate and hashchange, after the camera has already landed.
    if (travel || position !== index) jumpTo(index)
    else scrollToPosition()
  }
  on(window, 'popstate', followAddress)
  on(window, 'hashchange', followAddress)
  on(reduced, 'change', () => {
    arrival?.cancel()
    schedule()
  })
  // Resize schedules the first draw. Attach the opening models before that
  // frame so the initial landscape can include the landmarks and shadows.
  resize()
  if (!signal.aborted) scene.prepare(position)
}
