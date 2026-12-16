export const length = 18
export const end = length * 7
export const trailScale = 1.35

export function smooth(value, start, finish) {
  if (value <= start) return 0
  if (value >= finish) return 1
  const t = (value - start) / (finish - start)
  return t * t * (3 - 2 * t)
}

// Ease into and out of a range along the trail or across screen sizes.
export const smoothBand = (value, start, full, fade, end) =>
  smooth(value, start, full) * (1 - smooth(value, fade, end))

export const lerp = (from, to, part) => (1 - part) * from + part * to
export const TAU = Math.PI * 2

// The terrain and independently loaded scenery must repeat the same sequences.
export function seeded(seed) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
}

// Chapters are equally spaced for scrolling. The terrain is continuous,
// with a stop on the first bend and an uninterrupted walk from TD to the lake.
export const texas = .5
const stops = [0, texas, 1, 2, 3, 5, 6, 7]
export function trailPosition(chapter) {
  const i = Math.floor(chapter)
  return lerp(stops[i], stops[Math.ceil(chapter)], chapter - i)
}

// Invert the uneven spacing for a continuous trip across multiple stops.
export function chapterAt(point) {
  const to = stops.findIndex(stop => stop >= point)
  if (to <= 0) return to === 0 ? 0 : stops.length - 1
  const from = to - 1
  return from + (point - stops[from]) / (stops[to] - stops[from])
}

// Durations are in milliseconds. At peak easing speed, 4.4 seconds per
// terrain unit keeps the hiker's stride below 30 fps on the long lake pass.
export function walkDuration(from, to) {
  const span = Math.abs(to - from)
  if (!span) return 0
  // A step taken as scrolling settles can be slightly longer than one
  // chapter. Only an explicit second input should shorten that walk.
  const distance = Math.abs(trailPosition(to) - trailPosition(from))
  return Math.max(4400 * distance, 5200 * Math.sqrt(distance / span) * span ** .72)
}

// A step near a stop can cross the boundary between short and long legs.
// Ease over ground distance there so the hiker keeps a continuous pace.
export function walkPosition(from, to, t) {
  const progress = smooth(t, 0, 1) * .72 + t * .28
  if (Math.abs(to - from) <= 1) return lerp(from, to, progress)
  return chapterAt(lerp(trailPosition(from), trailPosition(to), progress))
}

// The sun reaches its highest point at TD, then sets at the campsite.
export const solarAngle = position => Math.min(1, position / 6) * Math.PI
export const nightfall = position => smooth(position, 6.08, 6.8)
export const campusAngle = Math.PI / 4
export const campus = 5
export const forest = -7.8
export const lakeside = 4.4

export function path(distance) {
  if (distance < 0) return 17 - 7 * smooth(-distance, 0, length)
  if (distance < 14) {
    const part = distance / 14
    return 17 - part * part * (10 - 2 * part)
  }
  if (distance <= 22) return campus + length - distance
  if (distance < 36) {
    const part = (36 - distance) / 14
    return forest + part * part * (12.4 - 3.6 * part)
  }
  return lerp(forest, lakeside, smooth(distance, 54, 72))
}

export function routeDirection(position) {
  if (position < 2) return 1
  if (position >= 3 && position < 4) return -1
  return 0
}

export function cameraBearing(position) {
  const campusView = smoothBand(position, 0, .92, 1.08, 2)
  const rightSweep = .42 * Math.sin(position * Math.PI) ** 2 * (1 - smooth(position, 1.6, 2))
  const mountain = smoothBand(position, 3, 3.34, 3.33, 3.82)
  const leftSweep = position > 3 && position < 4
    ? Math.sin(position * Math.PI) * (1 - smooth(position, 3.91, 4)) : 0
  return campusAngle * campusView + rightSweep * (1 - campusView)
    + .37 * leftSweep + .96 * mountain + .12 * (1 - smooth(position, 0, .38))
}

function heading(distance) {
  return (path(distance - 1.5) - path(distance + 1.5)) / 3
}
// Ease the grade to zero at Foster so the side-on trail is level in the frame.
export const slope = distance => .016 * (Math.min(distance, 80) - 8 * smooth(distance, 12, 24)) + 1.58 * smooth(distance, 55, 72)
  + 2.15 * smooth(distance, 102, 124)
export const extent = distance => .98 + .13 * Math.cos(distance / 4.5) + .26 * Math.abs(heading(distance))
export const crossings = [{ start: 23, finish: 31, rails: true }, { start: 79, finish: 102, rails: false }]

export function deckHeight(distance) {
  for (const { start, finish, rails } of crossings) {
    if (distance < start || distance > finish) continue
    const rise = rails ? .4 : .19
    return rise * smooth(distance, start, start + 2) * smooth(finish - distance, 0, 2)
  }
  return 0
}

// The landscape builder and the camera sample the same two triangles in
// each grid cell. Paper props pivot on this surface as the trail bends.
export const cellWidth = .75
export const cellDepth = .5
export const gridWidth = 36 / cellWidth

export function sampleGrid(heights) {
  function gridHeight(x, z) {
    return heights[(z + 18) / cellDepth * (2 * gridWidth + 1) + gridWidth + x / cellWidth]
  }

  function surfaceAt(east, distance) {
    const x = Math.floor(east / cellWidth) * cellWidth
    const z = Math.floor(distance / cellDepth) * cellDepth
    const u = (east - x) / cellWidth
    const v = (distance - z) / cellDepth
    const corner = u > v ? gridHeight(x + cellWidth, z) : gridHeight(x, z + cellDepth)
    return (1 - Math.max(u, v)) * gridHeight(x, z) + Math.abs(u - v) * corner
      + Math.min(u, v) * gridHeight(x + cellWidth, z + cellDepth)
  }
  return { gridHeight, surfaceAt }
}
