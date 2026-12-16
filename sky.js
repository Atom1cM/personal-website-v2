import { last, select } from './address.js'
import { lerp, smooth, solarAngle, nightfall, texas } from './route.js'

export function createSky(schedule) {
  const skyline = select('.skyline')
  const peaks = select('.spires')
  const divide = select('.divide')
  const timber = select('.timberline')
  const noonSky = select('.day')
  const afternoonSky = select('.afternoon')
  const pennant = select('.pennant')
  const crest = peaks.querySelector('img')
  crest.onload = crest.onerror = schedule
  const twilight = select('.twilight')
  const duskSky = select('.dusk')
  const afterglow = select('.afterglow')
  const night = select('.night')
  const weatherLayer = select('.weather')
  const hills = select('.foothills')
  const cloud = select('.cloud')
  const bank = select('.cloud.right')
  const sun = select('.sun')
  const evening = select('.evening')
  const birds = select('.birds')
  const map = select('.map-button')
  const tools = select('.tools')
  let needSun = sun.firstElementChild.loading === 'lazy'
  let needDaylight = crest.loading === 'lazy'
  let toolbar
  const ease = value => smooth(value, 0, 1)

  // Screen positions at each stop. Interpolating the neighbours keeps the
  // sun moving continuously through turns, including when walking back down.
  const sunPath = [.872, .849, .685, .5, .361, .212, .083, .032]
  const mobilePath = [.885, .84, .682, .5, .367, .255, .119, .057]
  const compactPath = [.887, .855, .565, .5, .36, .193, .093, .043]
  const shortPath = [.924, .905, .519, .477, .439, .083, .06, .03]
  const shortHeight = [.248, .177, .075, .064, .075, .187, .397, .8]
  const sunHeight = [.264, .191, .091, .07, .091, .212, .384, .8]
  // A harmonic mean preserves the direction of the sun even at the
  // tighter turns above the toolbar on small windows.
  const tangent = (a, b) => a * b <= 0 ? 0 : 2 * a * b / (a + b)
  function onArc(points, position) {
    const index = Math.min(last - 1, Math.floor(position))
    const t = position - index
    const start = points[index]
    const end = points[index + 1]
    const incoming = tangent(start - points[Math.max(index - 1, 0)], end - start)
    const outgoing = tangent(end - start, points[Math.min(index + 2, last)] - end)
    return lerp(start, end, ease(t)) + t * (1 - t) * (incoming * (1 - t) - outgoing * t)
  }

  function moveSun(position, width, height, narrow) {
    const altitude = Math.sin(solarAngle(position))
    const dusk = smooth(position, 4.18, 6)
    const short = width < 565 && height < 530
    const track = short ? shortPath : narrow ? mobilePath : width < 970 ? compactPath : sunPath
    let x = onArc(track, position)
    // Keep the arc in the strip between the phone toolbar and chapter titles.
    const portraitY = height < 786
      ? Math.max(Math.min(86 / height, .145), .14 - .018 * altitude)
      : Math.max(81 / height, .156 - .027 * altitude)
    let y = narrow && !short
      ? lerp(portraitY, .461, smooth(position, 5.09, 6)) + .35 * smooth(position, 6, 6.5)
      : onArc(height < 530 ? shortHeight : sunHeight, position)
    const setting = smooth(position, 5, 6)
    const scale = narrow ? .76 - .14 * altitude + .29 * setting : .95 - .41 * ease(altitude / .85) + .13 * setting
    if (!narrow || short) {
      // On the two approaches to midday the rays can slip under a button
      // between stops. Measure once per viewport, after the controls appear.
      if (!toolbar?.size || toolbar.width !== width || toolbar.height !== height) {
        const left = map.getBoundingClientRect()
        const right = tools.getBoundingClientRect()
        toolbar = {
          width, height, size: sun.offsetWidth,
          left: left.right, right: right.left, bottom: Math.max(left.bottom, right.bottom)
        }
      }
      const radius = toolbar.size * scale / 2
      // At high zoom there is no vertical space below the controls.
      // Fit the three midday stops into the actual gap between the tickets.
      const midday = short ? smooth(position, 1.25, 2) * (1 - smooth(position, 4, 4.75)) : 0
      if (midday) {
        const middle = (toolbar.left + toolbar.right) / 2
        const step = Math.min(width * .04, Math.max(0, middle - toolbar.left - radius - 3))
        x = lerp(x, (middle + (3 - position) * step) / width, midday)
      }
      const gap = Math.min(width * x - toolbar.left, toolbar.right - width * x)
      const outside = 1 - smooth(gap, radius * .3, radius * 1.9 + 6)
      y += (1 - midday) * outside * Math.max(0, (toolbar.bottom + 7 + radius) / height - y)
    }
    // The safe area can change without a resize. Keep the sun anchored
    // to the same strip of clear sky as the copy until it reaches camp.
    const rise = `calc(${height * y}px + var(--sky-offset, 0px) * ${1 - setting})`
    sun.style.transform = `translate3d(${width * x}px,${rise},0) translate(-50%,-50%) scale(${scale})`
    sun.style.opacity = 1 - smooth(position, 6.02, 6.25)
    sun.classList.toggle('warm', dusk > 0 && position < 6.25)
    if (dusk) sun.style.setProperty('--dusk', dusk)
    sun.firstElementChild.style.filter = dusk ? `hue-rotate(${-22 * dusk}deg) saturate(${1 + .38 * dusk})` : ''
    evening.style.opacity = .18 * dusk * (1 - nightfall(position))
  }

  // Leave a clear window for the story. The flock crosses the sky as
  // the pass opens, while the chapter headings are off-screen.
  const leftCloud = [.009, -.012, .032, .025, .008, -.012, .041, .022]
  const rightCloud = [1.046, 1.007, .989, .977, .984, .963, 1.01, 1.026]
  const lowCloud = [.399, .427, .449, .417, .413, .389, .4, .42]
  const flight = [.171, .182, .157, .19, .806, .825, .83, .832]
  const lowFlight = [.52, .478, .192, .232, .72, .555, .85, .808]
  function weather(position, width, height, small, { arc, horizon }) {
    // Stop the cloud and wing animations once their fade is complete.
    if (weatherLayer.hidden !== (position >= 6)) weatherLayer.hidden = position >= 6
    if (weatherLayer.hidden) return
    const x = onArc(small ? lowFlight : flight, position)
    const y = small ? .45 - .195 * arc : .164 + .017 * arc
    const place = (node, across, top) => {
      node.style.transform = `translate3d(${width * across}px,${height * top}px,0) translate(-50%,-50%)`
    }
    const end = smooth(position, 4.5, 6)
    weatherLayer.style.opacity = 1 - smooth(position, 5.15, 6)
    const forward = onArc(leftCloud, position)
    const back = onArc(rightCloud, position) - .017 * smooth(width / height, 1.6, 2.35)
    // On phones the text fills the middle of the sky. Let the clouds drift
    // above and below it, including the rightward travel of the CSS breeze.
    place(cloud, forward + arc * .051, small
      ? .16 - .09 * horizon
      : .236 - .234 * horizon - .028 * end)
    place(bank, back - (small ? .036 : 0) - .042 * arc,
      (small ? onArc(lowCloud, position) : .254) - .228 * horizon)
    place(birds, x, y)
  }

  // Parallax comes from both the pan at each bend and the distance walked
  // east or west of the trailhead. The nearer shelves of trees move fastest.
  const traverse = [0, -.104, -.192, -.173, .173, .241, .25, .25]
  const altitude = [0, .053, .056, .048, .052, .042, .045, .045]
  function ranges(position, width, height, small, { pan, horizon, arc }, afternoon) {
    if (skyline.hidden !== (position >= 6)) skyline.hidden = position >= 6
    if (skyline.hidden) return
    const near = ease(position / 5.8)
    const east = onArc(traverse, position)
    pan *= .65 + .35 * smooth(position, .06, .395)
    const lift = onArc(altitude, position)
    // A narrow frame crops the range instead of squeezing all of its peaks
    // into view. Compensate around the flagged summit (36.59% of a 240% strip).
    const crop = Math.min(.55, Math.max(0, (small ? .72 : 1.36) * height / width - 1))
    const framing = crop * (1 - smooth(position, .5, 3)) - near * .32 * smooth(width / height, .9, 1.6)
    const zoom = 1 + near * .9 - arc * .045 + framing
    const vertical = 1 + near * (small ? .14 : .23)
    const angle = height * (horizon * (small ? .62 : .54) - lift * (small ? .17 : 1))
    const panLayer = (layer, offset, y, scaleX, scaleY) => {
      layer.style.transform = `translate3d(${offset * width}px,${y}px,0) scale(${scaleX},${scaleY})`
    }
    // Separate the Space Needle from the snowcap on the approach to Seattle.
    const campus = smooth(width / height, 1, 1.55) * (1 - smooth(Math.abs(position - 1), 0, .84))
    panLayer(divide, pan * .75 + east * .28, -angle * .82 + .017 * height, 1 + crop + near * .21, 1)
    panLayer(peaks, pan + east + .322 * framing - .065 * campus, -angle, zoom, vertical)
    panLayer(timber, pan + east * 1.15, -angle * 1.1 + .021 * height, zoom + .085, 1.04)
    // An incomplete or missing ridgeline must never leave a flag in midair.
    const hideFlag = crest.hidden || !crest.naturalWidth || position > .38
    if (pennant.hidden !== hideFlag) pennant.hidden = hideFlag
    if (!hideFlag) {
      pennant.style.opacity = 1 - smooth(position, .06, .38)
      pennant.style.setProperty('--flag-aspect', vertical / zoom)
    }
    // Open up the prairie horizon before the Cascades rise behind Seattle.
    skyline.style.opacity = (1 - afternoon) * smooth(Math.abs(position - texas), .045, .36)
  }

  function prepare(position) {
    // Start loading on departure even if the next layer is still hidden.
    if (needSun && position < 6.25) {
      sun.firstElementChild.loading = 'eager'
      needSun = false
    }
    if (needDaylight && position < 6) {
      crest.loading = cloud.loading = bank.loading = 'eager'
      needDaylight = false
    }
    if (position > 4 && position < 6.95) hills.classList.add('nearby')
    if (position > 5 && position < 7) duskSky.classList.add('nearby')
    // Walks prepare their destination before the first step. A direct visit
    // to camp can leave the night paintings unloaded until departure.
    if (position > 6 && !night.classList.contains('nearby')) {
      night.classList.add('nearby')
      afterglow.classList.add('nearby')
    }
  }

  function paint(position, width, height, small, camera) {
    const { horizon } = camera
    const vista = smooth(position, 6.24, small ? 6.6 : 6.66)
    const rise = horizon * (39 + 16 * vista)
    weather(position, width, height, small, camera)
    moveSun(position, width, height, small)
    const afternoon = smooth(position, 4.28, 5.58)
    const dark = smooth(position, 6.42, 6.92)
    noonSky.style.opacity = ease(position / 1.85)
    afternoonSky.style.opacity = smooth(position, 3.93, 5.03)
    twilight.style.opacity = smooth(position, 4.95, 5.62)
    duskSky.style.opacity = smooth(position, 5.28, 6.02)
    afterglow.style.opacity = smooth(position, 6.05, 6.54)
    night.style.opacity = dark
    ranges(position, width, height, small, camera, afternoon)
    hills.style.opacity = .99 * afternoon * (1 - smooth(position, 6.17, 6.55))
    hills.style.transform = `translate3d(-50%,${vista * 50 - rise * 3.2}%,0)`
  }
  return { paint, prepare }
}
