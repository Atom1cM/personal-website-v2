import { sources } from './art.js'
import { select, last } from './address.js'
import { makeWelcome } from './welcome.js'
import { trailPosition } from './route.js'

const descriptions = [
  'Lucas waving at the trailhead beside a squirrel on a stump',
  'Lucas beside a ranch windmill and the Texas flag, with bluebonnets along the trail',
  'Lucas between a parked bicycle and a brick campus building framed by cherry trees',
  'Lucas by a watermill and a forest waterfall',
  'Lucas below an arched railway bridge among autumn trees',
  'Lucas on the boardwalk with ducks on the lake and hot-air balloons overhead',
  'Lucas by the campfire, with a steaming latte on a side table beside the chair and a coffee cart under string lights',
  'Lucas beside the red summit flag and a perched gull, looking out over the Golden Gate Bridge at night'
]

// The railway camera looks along the path through the arch. Wait for
// the bend towards the lake before showing the left profile.
const passStart = 3.72
const passEnd = 3.93
function direction(position) {
  if (position < 2) return 1
  return position > passStart && position < passEnd ? -1 : 0
}

export function createHiker(openingPose, schedule, reduced) {
  const hiker = select('.hiker')
  const shadow = select('.hiker .shadow')
  const figure = select('.figure')
  const poses = { [openingPose]: select('.pose') }
  const strips = {}
  for (const name of Object.keys(sources)) {
    if (name === openingPose) continue
    const standing = ['hello', 'walk', 'summit'].includes(name)
    const image = new Image()
    image.className = standing ? 'pose' : 'stride ' + name
    image.alt = ''
    image.hidden = true
    figure.append(image)
    if (standing) poses[name] = image
    else strips[name] = image
  }
  const welcome = makeWelcome(figure, poses, reduced, select('#map'))
  function request(name) {
    const image = poses[name] || strips[name]
    if (!image.src) image.src = sources[name]
  }
  // Keep each decoded pose in the page so a new direction never resets
  // an image URL. Preserve the last drawn pose while waiting for another.
  for (const [name, image] of Object.entries(poses)) {
    let retried = false
    image.onload = schedule
    image.onerror = () => {
      request(name === 'walk' ? 'hello' : 'walk')
      if (retried) return
      retried = true
      setTimeout(() => { image.src = sources[name] }, 350)
    }
    if (image.src && image.complete && !image.naturalWidth) image.onerror()
  }

  function prepare(to, from = to) {
    if (to < 1) request('hello')
    if (to > 0 && to < last) request('walk')
    if (to === last) request('summit')
    if (to === from || reduced.matches) return
    const low = trailPosition(Math.min(to, from))
    const high = trailPosition(Math.max(to, from))
    if (low < 2 || (low < passEnd && high > passStart)) request('sidewalk')
    if (high > 2 && (low < passStart || high > passEnd)) request(to > from ? 'ascent' : 'stride')
  }

  // A progressive image can have dimensions before the person is visible.
  // Keep both the painted footprint and the sun shadow with the portrait.
  const ready = image => image.complete && image.naturalWidth > 0
  let uphill = true
  let cycle, sampled, spare
  let current, sheet, scale, originX, originY
  // First three cells in the silhouette strip are the standing portraits.
  // The walking sets follow in the same order as in prepare-art.py.
  const offsets = { stride: 3, ascent: 15, sidewalk: 27 }
  const boots = [0, 5, 5, 4, 0, 1]
  function step(position, previous) {
    const index = Math.round(position)
    const point = trailPosition(position)
    const distance = Math.abs(point - trailPosition(previous))
    const moved = distance > .00002
    if (moved) uphill = position > previous
    const along = Math.abs(position - index) > .035
    const side = direction(point)
    const climbing = !side && uphill
    const name = along ? (climbing ? 'summit' : 'walk')
      : index === 0 ? 'hello' : index === last ? 'summit' : 'walk'
    const gait = side ? 'sidewalk' : climbing ? 'ascent' : 'stride'
    if (!poses[name].src) request(name)
    const standing = ready(poses[name]) ? poses[name] : [poses.walk, poses.hello, poses.summit].find(ready)
    if (standing !== current) {
      for (const layer of Object.values(poses)) layer.hidden = layer !== standing
      current = standing
    }
    // The map or a second keypress can redraw the same point mid-step.
    // Keep the planted foot and facing until the camera moves again.
    const walking = !document.hidden && !reduced.matches && !Number.isInteger(position)
      && ready(strips[gait]) && (moved || sheet === strips[gait])
    const hideShadow = !standing && !walking
    if (shadow.hidden !== hideShadow) shadow.hidden = hideShadow
    // A slow connection may leave the previous portrait in this landscape.
    const alt = walking ? 'Lucas walking along the trail' : along ? 'Lucas on the trail'
      : index === 0 && current !== poses.hello ? 'Lucas at the trailhead beside a squirrel on a stump'
      : index === last && current !== poses.summit ? 'Lucas by a red flag and a gull beside the Golden Gate Bridge at night'
      : descriptions[index]
    if (current && current.alt !== alt) current.alt = alt
    const active = walking ? strips[gait] : null
    if (sheet !== active) {
      if (sheet) sheet.hidden = true
      if (active) active.hidden = false
      sheet = active
      figure.classList.toggle('walking', walking)
    }
    welcome(!walking && position === index ? index : -1)
    if (!walking) {
      sampled = null
      if (figure.style.transform) figure.style.transform = ''
      const cell = !current ? -1 : current === poses.hello ? 0 : current === poses.walk ? 1 : 2
      return { cell, facing: 1, scale }
    }
    const facing = side ? (uphill ? side : -side) : 1
    // Play each strip forwards, including on the way down. Eight strides
    // per terrain unit line up with the footfalls. Cap returns at 30 frames/s,
    // allowing one spare frame so uneven render times don't slow a walk.
    const now = performance.now()
    if (sampled == null) {
      cycle = (uphill ? point : last - point) * 96
      spare = 1
    } else {
      const frames = distance * 96
      const available = spare + (now - sampled) * .03
      cycle += Math.min(frames, available)
      spare = Math.min(1, Math.max(0, available - frames))
    }
    sampled = now
    const phase = (Math.floor(cycle) + (side ? 3 : 0)) % 12
    const lift = gait === 'stride' ? boots[phase % 6] / 284 : 0
    active.style.transform = `translate3d(${-phase * 100 / 12}%,0,0)`
    figure.style.transform = `scaleX(${facing}) translateY(${-lift * 100}%)`
    return { cell: offsets[gait] + phase, facing, scale }
  }

  function resize(height) {
    scale = hiker.offsetHeight / height
    const size = getComputedStyle(hiker)
    originX = parseFloat(size.width) * .5
    originY = parseFloat(size.height) * .947
  }
  function place({ across, down, arc }, width, height) {
    let x = width * across - originX
    let y = height * down - originY
    // Avoid filtering the stationary portrait a second time between device
    // pixels. Keep the camera's full subpixel motion throughout each walk.
    if (!arc) {
      x = Math.round(x * devicePixelRatio) / devicePixelRatio
      y = Math.round(y * devicePixelRatio) / devicePixelRatio
    }
    hiker.style.transform = `translate3d(${x}px,${y}px,0) scale(${1 - arc * .13})`
  }
  return { prepare, resize, step, place }
}
