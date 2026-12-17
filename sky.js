import { select } from './address.js'
import { lerp, smooth, smoothBand, solarAngle, nightfall, texas } from './route.js'

// Fit the track once. The harmonic mean preserves the direction of the sun
// even at the tighter turns above the toolbar on small windows.
function track(...points) {
  const last = points.length - 1
  const slopes = points.map((p, i) => {
    if (!i || i === last) return 0
    const a = p - points[i - 1], b = points[i + 1] - p
    return a * b <= 0 ? 0 : 2 * a * b / (a + b)
  })
  return position => {
    const i = Math.min(last - 1, Math.floor(position))
    const t = position - i
    return lerp(points[i], points[i + 1], smooth(t, 0, 1)) + t * (1 - t) * (slopes[i] * (1 - t) - slopes[i + 1] * t)
  }
}

export function createSky(schedule) {
  const [skyline, peaks, divide, timber, pennant] =
    ['.skyline', '.spires', '.divide', '.timberline', '.pennant'].map(select)
  const crest = peaks.querySelector('img')
  crest.onload = crest.onerror = schedule
  const [duskSky, afterglow, night] = ['.dusk', '.afterglow', '.night'].map(select)
  // Each painting fades in over the previous one as the walk progresses.
  const paintings = [
    [select('.day'), 0, 1.85], [select('.afternoon'), 3.93, 5.03], [select('.twilight'), 4.95, 5.62],
    [duskSky, 5.28, 6.02], [afterglow, 6.05, 6.54], [night, 6.42, 6.92]
  ]
  const [weatherLayer, cloud, bank, birds] = ['.weather', '.cloud', '.cloud.right', '.birds'].map(select)
  const [hills, sun, evening] = ['.foothills', '.sun', '.evening'].map(select)
  const [map, tools] = ['.map-button', '.tools'].map(select)
  const disk = sun.firstElementChild
  let toolbar

  // Screen positions at each stop. Interpolating the neighbours keeps the
  // sun moving continuously through turns, including when walking back down.
  const sunPath = track(.872, .849, .685, .5, .361, .212, .083, .032)
  const mobilePath = track(.885, .84, .682, .5, .367, .255, .119, .057)
  const compactPath = track(.887, .855, .565, .5, .36, .193, .093, .043)
  const shortPath = track(.924, .905, .519, .477, .439, .083, .06, .03)
  const shortHeight = track(.248, .177, .075, .064, .075, .187, .397, .8)
  const sunHeight = track(.264, .191, .091, .07, .091, .212, .384, .8)

  function moveSun(position, width, height, narrow) {
    const altitude = Math.sin(solarAngle(position))
    const dusk = smooth(position, 4.18, 6)
    const short = width < 740 && height < 530
    const path = short ? shortPath : narrow ? mobilePath : width < 1120 ? compactPath : sunPath
    let x = path(position), y
    const setting = smooth(position, 5, 6)
    const scale = narrow ? .76 - .14 * altitude + .29 * setting : .95 - .41 * smooth(altitude, 0, .85) + .13 * setting
    if (narrow && !short) {
      // Keep the arc in the strip between the phone toolbar and chapter titles.
      const portraitY = height < 786
        ? Math.max(Math.min(86 / height, .145), .14 - .018 * altitude)
        : .156 - .027 * altitude
      y = lerp(portraitY, .461, smooth(position, 5.09, 6)) + .35 * smooth(position, 6, 6.5)
    } else {
      y = height < 530 ? shortHeight(position) : sunHeight(position)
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
      const midday = short ? smoothBand(position, 1.25, 2, 4, 4.75) : 0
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
    disk.style.filter = dusk ? `hue-rotate(${-22 * dusk}deg) saturate(${1 + .38 * dusk})` : ''
    evening.style.opacity = .18 * dusk * (1 - nightfall(position))
  }

  // Leave a clear window for the story. The flock crosses the sky as
  // the pass opens, while the chapter headings are off-screen.
  const leftCloud = track(.009, -.012, .032, .025, .008, -.012, .041, .022)
  const rightCloud = track(1.046, 1.007, .989, .977, .984, .963, 1.01, 1.026)
  const lowCloud = track(.399, .427, .449, .417, .413, .389, .4, .42)
  const flight = track(.171, .182, .157, .19, .806, .825, .83, .832)
  const lowFlight = track(.52, .478, .192, .232, .72, .555, .85, .808)
  const traverse = track(0, -.104, -.192, -.173, .173, .241, .25, .25)
  const ridgeLift = track(0, .053, .056, .048, .052, .042, .045, .045)
  function daylight(position, width, height, small, { arc, horizon, pan }, afternoon) {
    const aspect = width / height
    const place = (node, across, top) => {
      node.style.transform = `translate3d(${width * across}px,${height * top}px,0) translate(-50%,-50%)`
    }
    weatherLayer.style.opacity = 1 - smooth(position, 5.15, 6)
    const back = rightCloud(position) - .017 * smooth(aspect, 1.6, 2.35)
    // On phones the text fills the middle of the sky. Let the clouds drift
    // above and below it, including the rightward travel of the CSS breeze.
    place(cloud, leftCloud(position) + arc * .051, small
      ? .16 - .09 * horizon
      : .236 - .234 * horizon - .028 * smooth(position, 4.5, 6))
    place(bank, back - (small ? .036 : 0) - .042 * arc,
      (small ? lowCloud(position) : .254) - .228 * horizon)
    place(birds, small ? lowFlight(position) : flight(position), small ? .45 - .195 * arc : .164 + .017 * arc)

    // Parallax comes from both the pan at each bend and the distance walked
    // east or west of the trailhead. The nearer shelves of trees move fastest.
    const near = smooth(position, 0, 5.8)
    const east = traverse(position)
    pan *= .65 + .35 * smooth(position, .06, .395)
    // A narrow frame crops the range instead of squeezing all of its peaks
    // into view. Compensate around the flagged summit (36.59% of a 240% strip).
    const crop = Math.min(.55, Math.max(0, (small ? .72 : 1.36) * height / width - 1))
    const framing = crop * (1 - smooth(position, .5, 3)) - near * .32 * smooth(aspect, .9, 1.6)
    const zoom = 1 + near * .9 - arc * .045 + framing
    const vertical = 1 + near * (small ? .14 : .23)
    const angle = height * (horizon * (small ? .62 : .54) - ridgeLift(position) * (small ? .17 : 1))
    const panLayer = (layer, offset, y, scaleX, scaleY) => {
      layer.style.transform = `translate3d(${offset * width}px,${y}px,0) scale(${scaleX},${scaleY})`
    }
    // Separate the Space Needle from the snowcap on the approach to Seattle.
    const campus = smooth(aspect, 1, 1.55) * (1 - smooth(Math.abs(position - 1), 0, .84))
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
    if (position < 6.25 && disk.loading === 'lazy') disk.loading = 'eager'
    if (position < 6 && crest.loading === 'lazy') crest.loading = cloud.loading = bank.loading = 'eager'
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
    moveSun(position, width, height, small)
    for (const [layer, start, end] of paintings) layer.style.opacity = smooth(position, start, end)
    const afternoon = smooth(position, 4.28, 5.58)
    // Stop the cloud, wing and flag animations once their fades are complete.
    const hidden = position >= 6
    if (weatherLayer.hidden !== hidden || skyline.hidden !== hidden) weatherLayer.hidden = skyline.hidden = hidden
    if (!hidden) daylight(position, width, height, small, camera, afternoon)
    hills.style.opacity = .99 * afternoon * (1 - smooth(position, 6.17, 6.55))
    hills.style.transform = `translate3d(-50%,${vista * 50 - rise * 3.2}%,0)`
  }
  return { paint, prepare }
}
