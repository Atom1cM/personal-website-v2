import {
  campus, campusAngle, cameraBearing, cellDepth, cellWidth, crossings, deckHeight, end, extent,
  forest, gridWidth, lakeside, length, lerp, path, sampleGrid, slope, smooth, solarAngle, TAU, trailScale
} from './route.js'

const streams = [
  { from: 19, to: 45, lake: false },
  { from: 80, to: 101, lake: true }
]

function channel(stream, distance, highWater = false) {
  const fraction = Math.min(1, Math.max(0, (distance - stream.from) / (stream.to - stream.from)))
  if (stream.lake) {
    const span = Math.sqrt(4 * fraction * (1 - fraction)) * (22 + Math.sin(distance * .91) + 1.1 * Math.cos(distance * .51))
    const middle = lakeside + Math.sin(distance * .62) * .66
    return { span, middle, edge: middle - span / 2 }
  }
  const crossing = smooth(distance, 22, 25) * (1 - smooth(distance, 29, 33))
  const span = (3.4 + crossing * 3.9 + Math.cos(distance * .8) * .7) * smooth(fraction, 0, .1) * smooth(1 - fraction, 0, .12)
  const middle = path(distance) - .8 * crossing + 7.8 * (1 - smooth(distance, 23, 31)) - 3.95
    + Math.sin(distance * .65) * .48 + 10 * (1 - smooth(distance, 19, 25)) - 12 * smooth(distance, 39, 45)
  // Give the river a broad outside bend under the bridge, then turn
  // away from its far end so both abutments meet dry land.
  const bend = 3.65 * smooth(distance, 23, 24.55) * (1 - smooth(distance, 25, 29))
  const pool = 1.8 * smooth(distance, 23.8, 26.2) * (1 - smooth(distance, 26.2, 28.6))
  const bank = 2.1 * smooth(distance, 26.5, 30.1) * (1 - smooth(distance, 30.1, 34))
  const edge = middle - span / 2 - bend
  // Keep a dry verge between the pool below the falls and the footpath.
  // Reserve the high-water line when planting so the bank stays clear.
  const inlet = smooth(distance, 34, 37.7) * (1 - smooth(distance, 39, 42))
  const width = span + bend + pool - bank + (highWater ? 1.16 : .58) * inlet
  return { span: width, middle: edge + width / 2, edge }
}

function waterAt(east, distance) {
  for (const stream of streams) {
    if (distance < stream.from || distance > stream.to) continue
    const { middle, span } = channel(stream, distance, true)
    if (Math.abs(east - middle) < .5 * span + .15) return true
  }
  return false
}

function heightAt(east, distance) {
  const side = east - path(distance)
  let hill = smooth(Math.abs(side), 2.2, 9)
  for (const stream of streams) {
    if (distance < stream.from - 1 || distance > stream.to + 1) continue
    const { middle, span } = channel(stream, distance)
    hill *= smooth(Math.abs(east - middle), span * .5 + .7, span * .5 + 2.5)
  }
  const meadow = .36 + .68 * Math.sin(east * .44 + distance * .19) + .34 * Math.sin(east * .99 - distance * .3)
  return slope(distance) + hill * (meadow + smooth(Math.abs(side), 7, 18) * (1.04 + Math.sin(distance / 6) * .68))
}

function ground(east, distance, lift = 0) {
  return [east, heightAt(east, distance) + lift, -distance]
}

function seeded(seed) {
  let state = seed
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0
    return state / 4294967296
  }
}

// Decode the small paper palette once. The vertex shader expects linear RGB.
const colors = new Map()
function pigment(hex) {
  if (!colors.has(hex)) {
    const rgb = Number.parseInt(hex.slice(1), 16)
    colors.set(hex, [rgb >> 16, (rgb >> 8) & 255, rgb & 255].map(value => {
      const c = value / 255
      return c < .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4
    }))
  }
  return colors.get(hex)
}

function tint(hex, amount = 1) {
  const [r, g, b] = pigment(hex)
  return [r * amount, g * amount, b * amount]
}

function blend(color, hex, amount) {
  if (!amount) return
  const other = pigment(hex)
  for (let i = 0; i < 3; i++) color[i] += (other[i] - color[i]) * amount
}

export function buildTerrain() {
  const heights = new Float32Array((gridWidth * 2 + 1) * ((end + 22) / cellDepth + 1))
  for (let i = 0; i < heights.length; i++) {
    const col = i % (gridWidth * 2 + 1)
    const row = Math.floor(i / (gridWidth * 2 + 1))
    heights[i] = heightAt((col - gridWidth) * cellWidth, row * cellDepth - 18)
  }
  const { gridHeight, surfaceAt } = sampleGrid(heights)
  const sections = new Map()
  let random = seeded(22309399)
  const choose = options => options[Math.floor(random() * options.length)]

  const tileWidth = 14
  const tileDepth = 15
  const unit = 1024

  // Grow the typed arrays as each tile fills. Indices grow separately
  // because many of the triangles share vertices on the hillside.
  function tile(east, depth) {
    const capacity = 1024 * 3
    return {
      east, depth, vertices: 0, count: 0,
      bounds: [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity],
      positions: new Int16Array(capacity),
      colors: new Uint8Array(capacity),
      indices: new Uint16Array(capacity)
    }
  }

  function grow(buffer, required) {
    const next = new buffer.constructor(Math.max(buffer.length * 2, required))
    next.set(buffer)
    return next
  }

  // A section spans part of the trail and part of the hillside. Keeping
  // whole faces together lets the camera skip hidden sections without seams.
  function section(east, distance) {
    const column = Math.floor(east / tileWidth)
    const row = Math.floor(distance / tileDepth)
    const key = row * 32 + column
    let part = sections.get(key)
    if (!part) {
      part = tile((column + .5) * tileWidth, (row + .5) * tileDepth)
      sections.set(key, part)
    }
    return part
  }

  function face(color, ...points) {
    paint(section(points[0][0], -points[0][2]), color, points)
  }

  function spaceFor(part, more) {
    const size = part.count + more
    if (size > part.indices.length) part.indices = grow(part.indices, size)
  }

  function paint(part, color, points, fan = true) {
    const first = part.vertices
    part.vertices += points.length
    const required = part.vertices * 3
    if (required > part.positions.length) {
      part.positions = grow(part.positions, required)
      part.colors = grow(part.colors, required)
    }
    if (fan && points.length > 2) spaceFor(part, (points.length - 2) * 3)
    const { east, depth, positions, colors, indices, bounds } = part
    const flat = typeof color[0] === 'number'
    // Store signed offsets from the tile centre in six bytes per vertex.
    // Every tile uses the same grid so shared corners meet exactly.
    let cursor = first * 3
    for (let i = 0; i < points.length; i++) {
      const point = points[i]
      const ink = flat ? color : color[i]
      const x = Math.round((east - point[0]) * unit)
      const y = Math.round(point[1] * unit * 2)
      const z = Math.round((depth + point[2]) * unit)
      bounds[0] = Math.min(bounds[0], x)
      bounds[1] = Math.min(bounds[1], y)
      bounds[2] = Math.min(bounds[2], z)
      bounds[3] = Math.max(bounds[3], x)
      bounds[4] = Math.max(bounds[4], y)
      bounds[5] = Math.max(bounds[5], z)
      positions[cursor] = x
      colors[cursor++] = Math.min(255, Math.round(ink[0] * 255))
      positions[cursor] = y
      colors[cursor++] = Math.min(255, Math.round(ink[1] * 255))
      positions[cursor] = z
      colors[cursor++] = Math.min(255, Math.round(ink[2] * 255))
    }
    for (let i = 2; fan && i < points.length; i++) {
      indices[part.count++] = first
      indices[part.count++] = first + i - 1
      indices[part.count++] = first + i
    }
    return first
  }

  // Stitch successive cross sections of a wash. Reuse the last row until
  // a tile boundary, duplicating points only at a sharp paper crease.
  function ribbon(bands) {
    let previous
    return (part, points, inks) => {
      const start = paint(part, inks, points, false)
      if (previous) {
        const last = previous.part === part ? previous.start : paint(part, previous.inks, previous.points, false)
        spaceFor(part, bands.length * 6)
        for (const i of bands) {
          part.indices.set([last + i, last + i + 1, start + i + 1, last + i, start + i + 1, start + i], part.count)
          part.count += 6
        }
      }
      previous = { part, points, inks, start }
    }
  }

  function soil(east, distance) {
    const extra = smooth(distance, end - 1, end + 4) * Math.abs(east - path(end)) * .38
    return extra ? ground(east, distance - extra) : [east, gridHeight(east, distance), -distance]
  }

  const sunlight = distance => Math.cos(solarAngle(Math.max(0, distance / length)))

  // Bake the changing aspect of the hills into the wash. Use neighbouring
  // heights across tile boundaries so ridges catch the same light on both sides.
  function meadow(x, z, height = gridHeight) {
    const offset = Math.abs(x - path(z))
    const shade = tint('#8cba48')
    blend(shade, '#5c9a4c', smooth(offset, 2, 9))
    const prairie = smooth(z, 3, 9) * (1 - smooth(z, 11, 19)) * smooth(x, 6, 14)
    blend(shade, '#dcba54', prairie * (.23 + .21 * smooth(offset, 2, 7)))
    blend(shade, '#357b50', .88 * smooth(z, 34, 44) * (1 - smooth(z, 54, 62)))
    blend(shade, '#dfa144', .78 * smooth(z, 55, 64) * (1 - smooth(z, 73, 83)))
    blend(shade, '#42814a', .81 * smooth(z, 93, 107))
    blend(shade, '#a6a664', smooth(z, end - 17, end + 1) * .69)
    const dx = Math.abs(x) >= 36 ? 0
      : (height(x + cellWidth, z) - height(x - cellWidth, z)) / (2 * cellWidth * trailScale)
    const dz = z <= -18 || z >= end + 4 ? 0
      : (height(x, z + cellDepth) - height(x, z - cellDepth)) / (2 * cellDepth * trailScale)
    const side = sunlight(z)
    const exposure = (1 + .69 * side * dx - .58 * dz) / Math.sqrt(1 + dx * dx + dz * dz)
    const wash = .107 * Math.sin(z * .64 + x * .89 + .61 * Math.sin(x * 1.3))
      + .086 * Math.cos(x * .97 - z * .39) + .054 * Math.sin(x * 1.8 + z * 1.5)
    const light = .82 * (exposure - 1) + wash - .14 * (1 - smooth(offset, .7, 1.68))
    if (light < 0) blend(shade, '#1c5148', Math.min(.64, -light))
    else blend(shade, '#ffe470', light * .52)
    return shade
  }

  // Adjacent meadow cells share their corners.
  function soilIndex(part, x, z) {
    const key = (z + 18) * 2 * 128 + (x + 36) / cellWidth
    let index = part.grid.get(key)
    if (index === undefined) {
      index = part.vertices
      part.grid.set(key, index)
      paint(part, meadow(x, z), [soil(x, z)])
    }
    return index
  }

  for (let z = -18; z < end + 4; z += cellDepth) {
    for (let x = -36; x < 36; x += cellWidth) {
      const part = section(x, z)
      part.grid ??= new Map()
      const a = soilIndex(part, x, z)
      const b = soilIndex(part, x + cellWidth, z)
      const c = soilIndex(part, x + cellWidth, z + cellDepth)
      const d = soilIndex(part, x, z + cellDepth)
      spaceFor(part, 6)
      part.indices.set([a, b, c, a, c, d], part.count)
      part.count += 6
    }
  }
  // Carry the first hillside past the side camera's reach with a coarser
  // distant fold. The inner rim shares the contour and wash of the grid.
  for (const columns of [[36, 42], [42, 50, 58]]) {
    const rim = ribbon(columns.slice(1).map((_, i) => i))
    for (let z = -18; z <= 84; z += cellDepth) {
      rim(section(columns[0], z), columns.map(x => ground(x, z)),
        columns.map(x => x === 36 ? meadow(x, z) : tint('#50824d')))
    }
  }

  function trailWidth(distance, side) {
    // Leave grass for the stump, the fire ring and the coffee cart.
    const verge = side < 0
      ? .298 * (1 - smooth(Math.abs(distance - .5), 0, 3.2))
        + .195 * (1 - smooth(Math.abs(distance - 108), 1, 3.9))
      : .37 * (1 - smooth(Math.abs(distance - 110.5), .9, 5.3))
    const nick = .012 * Math.sin(3.6 * distance + side) + .006 * Math.cos(8.2 * distance - side)
    return (extent(distance) - verge) / 1.17 * (1 + nick)
  }

  // Carry a pale, worn centre around the bends, with a narrow turned lip
  // and ochre cut faces. Keep the washes continuous across the tile edges.
  let trail
  function trailRow(distance, taper = 1) {
    trail ??= ribbon([0, 2, 4, 5, 6, 7, 8, 9, 11, 13])
    const mid = path(distance)
    const left = mid - trailWidth(distance, -1) * taper
    const right = mid + trailWidth(distance, 1) * taper
    const point = (u, y = .063) => ground(lerp(left, right, u), distance, y)
    const sun = sunlight(distance)
    const fleck = .5 + .5 * Math.cos(7.4 * distance)
    const wash = 1 + .04 * Math.sin(1.91 * distance) + .023 * Math.cos(3.52 * distance)
    const worn = tint('#f4cb90', wash)
    blend(worn, '#f3bc78', smooth(distance, 57, 62) * (1 - smooth(distance, 70, 79)))
    const dawn = 1 - smooth(distance, 4, 11)
    blend(worn, '#ffdfa0', .33 * dawn)
    const side = sign => tint('#eebc7a', wash - sign * (.052 * sun + .046 * Math.sin(distance * 2.4))
      - dawn * (.056 + .037 * Math.cos(4.1 * distance + sign)))
    const lip = sign => tint('#f6d398', .94 + fleck * .09 - sign * sun * .11)
    const edge = tint('#dba166', wash + fleck * .06)
    const underside = tint('#7f462e')
    const cut = sign => tint('#bc7443', .91 - sign * sun * .25)
    // At this low viewing angle the narrow contact line would flicker
    // between shadow texels. Feather it into the adjacent grass instead.
    const verge = (x, sign) => {
      const shade = Math.max(0, sign * sun)
      const outer = x + sign * (.034 + .068 * shade) * taper
      const contact = meadow(x, distance, surfaceAt)
      blend(contact, '#1d3132', .33 + .28 * shade)
      const base = x => [x, surfaceAt(x, distance) + .004, -distance]
      return { foot: base(x), rim: base(outer), contact, grass: meadow(outer, distance, surfaceAt) }
    }
    const a = verge(left, -1)
    const b = verge(right, 1)
    trail(section(mid, distance), [
      a.rim, a.foot, a.foot, point(0), point(0), point(.016), point(.15 + .041 * Math.sin(distance * 3)),
      point(.49 + .07 * Math.sin(distance)), point(.86 + .043 * Math.cos(distance * 3)),
      point(.984), point(1), point(1), b.foot, b.foot, b.rim
    ], [a.grass, a.contact, underside, cut(-1), lip(-1), edge, side(-1), worn, side(1), edge,
      lip(1), cut(1), underside, b.contact, b.grass])
  }

  for (let mark = -50; mark < end * 3 + 4; mark++) {
    const distance = mark / 3
    if (crossings.some(({ start, finish }) => distance > start && distance < finish)) {
      trail = null
      continue
    }
    trailRow(distance)
  }
  const finish = end + 8 / 6
  for (let i = 0; i <= 8; i++) {
    const angle = Math.PI * i / 16
    trailRow(finish + .72 * Math.sin(angle), Math.cos(angle))
  }
  for (const part of sections.values()) {
    part.firstCaster = part.count
    part.grid = null
  }

  function oval(east, distance, radius, depth, color, lift, sides = 10, draw = face) {
    const points = []
    for (let mark = 0; mark < sides; mark++) {
      const angle = mark * TAU / sides
      points.push(ground(east + radius * Math.cos(angle), distance + depth * Math.sin(angle), lift))
    }
    draw(color, ...points)
  }

  function post(east, distance, radius, height, color) {
    for (let mark = 0; mark < 6; mark++) {
      const point = (angle, lift) => ground(east + radius * Math.sin(angle), distance + radius * Math.cos(angle), lift)
      const start = mark * TAU / 6
      const stop = (mark + 1) * TAU / 6
      const strength = .84 - .32 * Math.sin(start + Math.PI / 6) * sunlight(distance)
      const foot = tint(color, strength * .44)
      const edge = tint(color, strength * 1.31)
      face([foot, foot, edge, edge], point(start, -.06), point(stop, -.06), point(stop, height), point(start, height))
    }
  }

  function pine(east, distance, size, forest = false) {
    if (waterAt(east, distance)) return
    const origin = heightAt(east, distance)
    for (let sample = distance; sample <= distance + 13; sample += .5) {
      const sightline = path(sample) - (sample - distance) * Math.tan(cameraBearing(sample / length))
      if (Math.abs(east - sightline) < 2.05 + size * .28) return
    }
    for (let stop = 0; stop < 7; stop++) {
      const depth = distance - stop * length + 9
      if (depth < 1 || depth > 44) continue
      const angle = Math.abs(east - path(stop * length)) / depth
      const limit = forest && angle > .54 ? .215 : angle < .33 ? .049 : angle < .54 ? .09 : .20
      size = Math.min(size, slope(stop * length) + 1.64 + depth * limit - origin)
    }
    if (size < .83) return
    foldedTree(east, distance, size)
  }

  function scrubOak(east, distance, size, paper) {
    const level = surfaceAt(east, distance)
    const near = Math.abs(east - path(distance)) < 7
    const angle = .29 + .66 * paper[1]
    const cos = Math.cos(angle), sin = Math.sin(angle)
    const point = (x, y, z) => [east - size * (x * cos + z * sin),
      level + size * y, -distance + size * (z * cos - x * sin)]
    oval(east, distance, size * .31, size * .21, tint('#62773e'), .014, 6)

    // Pin the splayed roots to the sloping pasture. Each bough bends out
    // from the low fork and turns up through a separate fan of leaves.
    const bark = tint('#62372c'), light = tint('#894c31')
    const bend = (paper[2] - .5) * .19
    const foot = (x, z) => {
      const p = point(x, 0, z)
      p[1] = surfaceAt(p[0], -p[2]) - .036
      return p
    }
    const root = [foot(-.14, -.075), foot(0, .126), foot(.124, -.061)]
    const fork = [
      point(bend - .066, .225, -.014), point(bend, .237, .092), point(bend + .061, .204, -.014)
    ]
    function trunk([a, b, c], [left, ridge, right]) {
      face(bark, a, b, ridge, left)
      face(light, b, c, right, ridge)
      face(bark, c, a, left, right)
    }
    trunk(root, fork)
    let top = fork
    if (near) {
      top = [point(-.047, .386, -.042), point(.012, .393, .045), point(.066, .365, -.042)]
      trunk(fork, top)
      const spur = foot(-.202, .066)
      const knot = point(-.091, .119, .045)
      face(bark, root[0], spur, knot)
      face([bark, bark, light], root[1], spur, knot)
    }
    const tip = point(near ? bend * .58 : .027 - bend * .64, .646, -.049)
    face(bark, top[0], top[1], tip)
    face(light, top[1], top[2], tip)
    face(bark, top[2], top[0], tip)

    // Alternate low and high cuts across the distant fans. Only the oak
    // by the trail needs a second fold at the shoulder and small leaf tips.
    const green = paper[0] < .45 ? '#6b8b3d' : '#527d42'
    const shadow = tint('#234837')
    function crown(n, x, y, z, width, height, lift) {
      const phase = paper[6 + n] * TAU
      const p = (a, r, v) => point(x + width * r * Math.cos(a),
        y + height * v + lift * r * Math.cos(a), z + .89 * width * r * Math.sin(a))
      const crest = p(phase, .23, 1), heel = p(phase + 2, .18, -.92)
      const ring = []
      for (let i = 0; i < 6; i++) {
        const a = phase + i * TAU / 6
        const cut = paper[11 + 4 * n + i]
        const high = near ? 0 : i % 2
        const edge = p(a, .82 + cut * .32 - .12 * high, -.46 + cut * .56 + .69 * high)
        const shoulder = near && p(a + .21, .63 + .21 * cut, .52 + .22 * Math.sin(3 * a))
        ring.push({ a, cut, edge, shoulder })
      }
      for (let i = 0; i < 6; i++) {
        const { a, cut, edge, shoulder } = ring[i], next = ring[(i + 1) % 6]
        const glow = .75 + .47 * cut + .18 * Math.cos(a + .3)
        const glint = tint(n === 1 || n === 3 ? '#829845' : '#a8b34b', glow)
        const middle = tint(green, glow)
        const shade = tint('#315f3b', glow)
        face([shadow, near ? shade : middle, shade], heel, edge, next.edge)
        if (!near) {
          face([i % 2 ? glint : shade, middle, glint], edge, next.edge, crest)
          continue
        }
        face([shade, middle, middle], edge, next.edge, shoulder)
        face([middle, tint(green, glow * 1.37), glint], next.edge, next.shoulder, shoulder)
        face(glint, shoulder, next.shoulder, crest)
        if (i % 2 && Math.sin(a) > -.3) {
          const leaf = p(a + .28, .966 + .238 * cut, .32 + cut * .29)
          face(middle, edge, p(a + .079, .87, .161), leaf)
          face(glint, edge, p(a + .38, .91, .018), leaf)
        }
      }
    }

    for (const side of [-1, 1]) {
      const rise = .129 * paper[4 + side]
      const reach = .368 + .077 * paper[58 + side]
      const joint = (x, y, z) => point(x * side, y + rise, z * side)
      const knee = joint(.175 + side * bend * .47, .273, .08)
      const crook = joint(.305, .27, .128)
      const inside = joint(.157 + side * bend * .46, .338, .064)
      const outside = joint(.285, .313, .115)
      face(bark, fork[1 + side], knee, inside, fork[1])
      face([bark, light, light, bark], knee, crook, outside, inside)
      face([light, bark, bark], crook, joint(.404, .483, .13), outside)
      face(bark, knee, inside, joint(.257, .533, .047))
      crown(2 + side, side * reach, .473 + rise, .127 * side, .215, .175, -.053 * side)
      crown(3 + side, side * .184, .611 + rise, .021, .317, .224, -.072 * side)
    }
    if (near) {
      crown(0, bend * .81, .705 + paper[4] * .13, -.032, .293, .194, bend * .54)
      crown(5, -.048, .658, .228, .144, .114, -.038)
    }
  }

  function foldedTree(east, distance, size) {
    // Clear the trail sign and the railway, then plant the two slopes
    // behind the exposed strata.
    for (const [stop, side] of [[0, 1], [3, -1]]) {
      const depth = distance - stop * length
      const offset = side * (east - path(stop * length))
      if (depth > (stop === 3 ? -5 : -7) && depth < 2.7 && offset > .3 && offset < 5.6) {
        east = path(stop * length) + side * (6 + .3 * offset)
      }
    }
    if (distance > 56 && distance < 58 && east > -13 && east < -11) {
      distance += 2.8
      east -= 2.55
    } else if (distance > 58 && distance < 62 && east > -11 && east < -9) {
      east -= 3.5
    }
    const autumn = distance > 49 && distance < 72
    if (distance > 68 && distance < 70 && east > -4.4 && east < -.3) {
      const lakesideTree = east > -1.1
      distance += lakesideTree ? 4.26 : 2.26
      east += lakesideTree ? -.75 : .7
    }
    const origin = heightAt(east, distance)
    const amber = autumn && random() > .47
    const green = choose(amber ? ['#e88c2e', '#de562f', '#ffc342'] : ['#196349', '#29754c', '#397f47', '#26745b', '#51883b'])
    // Reserve the original four sets of sixteen draws, even on the far bank.
    const paper = Array.from({ length: 64 }, random)
    if (distance > 6 && distance < 23 && east > 12) {
      // Keep the fan clear against the sky. Low, broad crowns dot the
      // pasture on either side of the windmill.
      if ((distance > 9 && distance < 14) || (east < 15 && distance < 17)) return
      return scrubOak(east, distance, size * .56, paper)
    }
    oval(east, distance, size * .18, size * .145, tint('#4c713a'), .018)
    const hem = .184 + .039 * Math.min(...paper.slice(0, 16))
    const near = size > 1.55 && Math.abs(east - path(distance)) < 10
    const sun = sunlight(distance)
    const part = section(east, distance)
    const fold = (ink, ...points) => paint(part, ink, points)

    // Taper the trunk above the six original ground contacts.
    const bark = (angle, top) => {
      const radius = size * (top ? .012 : .053)
      const x = east + radius * Math.sin(angle)
      const z = distance + radius * Math.cos(angle)
      return top ? [x, origin + size * .56, -z] : ground(x, z, -.06)
    }
    for (let i = 0; i < 6; i++) {
      const a = i * TAU / 6
      const b = (i + 1) * TAU / 6
      const color = tint(i % 2 ? '#8f512d' : '#77402b', .91 - .38 * Math.sin((a + b) / 2) * sun)
      const left = bark(a, false)
      const right = bark(b, false)
      const top = bark(a, true)
      if (near && i > 0 && i < 5) {
        const slit = left.map((v, c) => lerp(v, right[c], .15 + .17 * paper[i]))
        fold(color, top, bark(b, true), right, slit)
        fold(tint(i % 2 ? '#693d29' : '#ab6731'), top, slit, left)
      } else fold(color, top, bark(b, true), right, left)
    }

    // The last corner of each fan tucks into the dark overlap at the stem.
    const tuck = (ink, ...points) => {
      paint(part, ink, points)
      const last = part.vertices * 3
      for (let c = last - 3; c < last; c++) part.colors[c] = Math.round(part.colors[c] * .45)
    }
    const lean = (paper[4] - .5) * .053
    const sweep = .029 + paper[3] * .036
    const counts = near ? [8, 7, 6, 6, 5] : [4, 5, 5, 4, 4]
    let at = 0
    for (let tier = 0; tier < counts.length; tier++) {
      const count = counts[tier]
      const step = TAU / count
      const phase = tier ? paper[60 - tier] * step : 0
      const t = tier / (counts.length - 1)
      const width = (1 - t * (.17 + .11 * paper[5] + .36 * t)) * .285 / 1.19
      const bottom = tier ? .18 + t * .54 + .037 * (paper[tier] - .5) : hem
      const point = (angle, radius, h) => [
        east + size * (width * radius * Math.sin(angle) + (tier ? lean * h * h : 0)),
        origin + size * h,
        -distance + size * width * radius * Math.cos(angle)
      ]
      const stem = point(0, 0, t === 1 ? 1.005 : bottom + .293)
      const join = i => point(phase + (i - .5) * step, .61, bottom + .057 + .03 * paper[47 + i])
      let left = join(0)
      for (let i = 0; i < count; i++) {
        const a = paper[at++]
        const b = paper[at++]
        // Four long lower branches pin the old silhouette on both axes.
        const fixed = tier === 0 && (!near || i % 2 === 0)
        const angle = phase + step * (i + (fixed ? 0 : (a - .5) * .29))
        const reach = fixed ? 1 : .825 + .175 * a
        const low = bottom + (tier || i ? b * .063 : 0)
        const detailed = near && Math.cos(angle + .34) > -.2
        const tip = point(angle, reach, low + (detailed ? sweep : 0))
        const right = join((i + 1) % count)
        const side = .69 + .49 * t - .37 * Math.sin(angle) * sun + .11 * a
        const shadow = tint(green, side * .81)
        blend(shadow, amber ? '#903031' : '#123957', .23)
        const light = tint(green, side * 1.27)
        blend(light, amber ? '#ffc554' : '#a2bd4c', .016 + .067 * Math.max(0, side - .63))

        // Only the near, trail-facing boughs need the second snip and turned lip.
        if (detailed) {
          const ridge = point(angle - .044, reach * .58, low + .104)
          const cut = point(angle + .09 * step, reach * .71, low + .068)
          const spur = point(angle + .237 * step, reach * .889, low)
          const edge = tint(green, side * 1.27)
          blend(edge, amber ? '#ffd983' : '#c7be58', .23)
          let corner = left
          if (a > .44) {
            corner = point(angle - .11 * step, reach * .73, low + .073)
            const tine = point(angle - .218 * step, reach * .84, low + .013)
            tuck(shadow, ridge, tip, corner, tine, left, stem)
          } else tuck(shadow, ridge, tip, left, stem)
          fold(edge, ridge, tip, cut)
          tuck(light, ridge, cut, spur, right, stem)
          if (Math.cos(angle) > .08) {
            const rim = tint(amber ? '#ffc272' : '#c6af62', side * .68)
            fold(rim, tip, cut, [tip[0], tip[1] - size * .0065, tip[2]], corner)
          }
        } else {
          fold(shadow, stem, left, tip)
          fold(light, stem, tip, right)
        }
        left = right
      }
    }
  }

  function stone(east, distance, size) {
    if (distance > 53.5 && distance < 55.65 && east > forest - 3.2 && east < forest - 1.1) east -= 2.2
    // Keep the approach to the hall open at both camera widths.
    const along = (campus - east + distance - length) * Math.SQRT1_2
    const behind = (east - campus + distance - length) * Math.SQRT1_2
    if (Math.abs(along) < 5.85 && behind > -1.38 && behind < 3.2) {
      const shift = (behind + 1.62 + size) * Math.SQRT1_2
      east -= shift
      distance -= shift
      size *= .56
    }
    if (size > 1 && distance < 72 && (distance > 63 || east > path(distance))) size *= .4
    if (size > 1 && distance >= 72) size *= .68
    const slab = size > 1
    const shade = choose(slab ? ['#bd8b69', '#ad816a', '#b67655'] : ['#b7a18b', '#a09577', '#827c68'])
    // Leave the valley behind the train open, keeping the other stones seeded.
    if (size > .62 && distance > 57 && distance < 63 && east < path(distance)) {
      for (let i = 0; i < 6; i++) random()
      return
    }
    const level = surfaceAt(east, distance)
    if (!waterAt(east, distance) && distance < end) {
      oval(east + size * .06 * sunlight(distance), distance - size * .05, size, size * .75,
        tint(distance > 55 && distance < 77 ? '#9d8649' : '#587734'), .013, 8)
    }
    const rim = []
    const cap = []
    for (let mark = 0; mark < 6; mark++) {
      const theta = TAU * mark / 6
      const across = size * Math.cos(theta)
      const front = size * Math.sin(theta) * .79
      rim.push([east + across, surfaceAt(east + across, distance - front) - size * .25, -distance + front])
      cap.push([east + across * .72 - size * .13, level + size * (.54 + .21 * random()), -distance + front * .67])
    }
    const sun = sunlight(distance)
    face(cap.map((_, i) => tint(shade, 1.28 - .24 * sun * Math.cos(i * TAU / 6))), ...cap)
    for (let mark = 0; mark < 6; mark++) {
      const next = (mark + 1) % 6
      const light = .78 - .26 * Math.cos((mark + .5) * TAU / 6) * sun + .08 * Math.sin(mark)
      if (!slab) {
        const foot = tint(shade, light * .45)
        blend(foot, '#374452', .3)
        const edge = tint(shade, light * 1.17)
        face([foot, foot, edge, edge], rim[mark], rim[next], cap[next], cap[mark])
        continue
      }
      const layer = (index, amount) => rim[index].map((value, axis) => lerp(value, cap[index][axis], amount))
      let bottom = 0
      for (const [top, color] of [[.48, shade], [.52, '#e9ae78'], [.56, '#7d513a'], [.89, shade], [.92, '#e6bf91'], [1, '#cea37d']]) {
        face(tint(color, light), layer(mark, bottom), layer(next, bottom), layer(next, top), layer(mark, top))
        bottom = top
      }
    }
  }

  function bloom(east, distance, size) {
    if (waterAt(east, distance)) return
    const base = surfaceAt(east, distance)
    const turn = random() // Keep the original draw even where a cutout clears the bed.
    if (distance > 57.8 && distance < 63.1 && east > -10.5 && east < -7) return
    // Clear the bases of the cutouts without disturbing the seeded flower beds.
    const side = east - path(distance)
    if (distance > -2.55 && distance < .26 && side < -.7 && side > -3.32) {
      if (distance > -1.14) return
      size = Math.min(size, .28)
    }
    if (distance > -.5 && distance < 1.8 && side > 1 && side < 2.9) size *= .52
    if ((distance > 70 && distance < 76.6 && side < -.68 && side > -2.9)
      || (distance > 106 && distance < 109 && side > .7 && side < 2.16)
      || (distance > 34.5 && distance < 38.5 && side > .65 && side < 3.18)
      || (distance > 53.4 && distance < 57.6 && side < -.4 && side > -3.7)) return
    if ((distance > 34 && distance < 38 && side > 0 && side < 3.5)
      || (distance > 52 && distance < 56 && side < 0 && side > -3.8)
      || (distance > 70 && distance < 74 && side > 0 && side < 3.8)) size *= .48
    if (distance > 106 && distance < 111.6 && side < 0 && side > -3.1) return
    // Leave an opening in the near flower bed for the side view of campus.
    const front = (campus - east + length - distance) * Math.SQRT1_2
    const acrossTrail = Math.abs(campus - east - length + distance) * Math.SQRT1_2
    if (front < 0 && front > -3.07 && acrossTrail < 3.84) return
    if (front > 0 && front < 6 && acrossTrail < 5.7) {
      if (acrossTrail < 1.13 || front < 1.52) return
      size *= .54
    }
    // Let nearby stems share a species, with softer boundaries between patches.
    const drift = Math.sin(east * 1.11 + distance * .83)
      + .67 * Math.cos(distance * 1.31 - east * .64) + .34 * (turn - .5)
    // Blue camas, coral poppies, cream saxifrage and golden poppies.
    const [count, sun, shade, throat] = drift < -1.22 ? [6, '#bfc8ff', '#7874bb', '#4f527e']
      : drift < -.42 ? [4, '#ff7845', '#db3b2d', '#962f2d']
      : drift < .54 ? [5, '#fffde1', '#f0d2aa', '#c78345']
      : [4, '#ffda53', '#fc9023', '#ae3b1d']
    const camas = count === 6
    const poppy = count === 4
    const nod = Math.sin(east * 7 + distance + turn * 8)
    const yaw = campusAngle * smooth(distance, 8, 15) * (1 - smooth(distance, 27, 35))
    const cos = Math.cos(yaw)
    const sin = Math.sin(yaw)
    const point = (across, up, depth = 0) => [
      east + (across * cos - depth * sin) * size, base + up * size,
      -distance + (across * sin + depth * cos) * size
    ]

    // Share the root of each fold, duplicating the crease for its two paper tones.
    const part = section(east, distance)
    const light = sunlight(distance)
    function pin(color, p) {
      const index = part.vertices
      paint(part, color, [p])
      return index
    }
    function fan(root, ...rim) {
      spaceFor(part, 3 * (rim.length - 1))
      for (let i = 1; i < rim.length; i++) {
        part.indices[part.count++] = root
        part.indices[part.count++] = rim[i - 1]
        part.indices[part.count++] = rim[i]
      }
    }

    paint(part, tint('#345c35'), [point(-.036, -.015), point(.036, -.015), point(.019, 1), point(-.019, 1)])
    for (const sign of [-1, 1]) {
      // Keep the sun-facing poppy leaf at the original spread.
      const width = poppy && sign * light < 0 ? sign * .47 : sign * (camas ? .283 : .39) + .074 * nod
      const joint = camas ? .04 : .165 - .128 * sign * nod
      const rise = (camas ? .596 : .384) + .136 * sign * Math.cos(turn * 8)
      const tip = point(width, joint + rise, .06 * sign * (1 - Math.abs(nod)))
      const stalk = pin(tint('#224e36'), point(0, joint))
      fan(stalk, pin(tint('#387340'), point(width * .68, joint + rise * .36, .034)), pin(tint('#5d9237'), tip))
      fan(stalk, pin(tint('#a9c54d'), tip), pin(tint('#63953d'), point(width * .30, joint + rise * .81, -.082)))
    }

    // Shape the cut edges in flower coordinates, then fit the crown to its original height.
    const step = TAU / count
    const pitch = (poppy ? .382 : .246) + .132 * nod
    const petals = []
    let top = 0
    for (let i = 0; i < count; i++) {
      const angle = (i + turn) * step
      const reach = .354 + .025 * Math.sin(i * 4 + east + turn * 19)
      const cup = (poppy ? .113 : .065) + .032 * Math.cos(angle * 3 + distance)
      const cut = (offset, radius, lift) => {
        const a = angle + offset * step
        const v = Math.cos(a) * reach * radius + (poppy ? .31 : .11) * lift
        top = Math.max(top, v)
        return [Math.sin(a) * reach * radius, v, lift]
      }
      const left = cut(-.515, poppy ? .53 : .622, cup * .75)
      const lip = (poppy || count === 5 && size > .25) && cut(-.26, .916, cup)
      const rim = poppy && size > .31 && cut(.267, .89, cup + .012)
      const ridge = cut(lip && !rim ? .13 : -.027, 1, cup - .065)
      const right = cut(.521, poppy ? .504 : .626, cup * .7)
      petals.push({ angle, left, lip, ridge, rim, right })
    }
    // The old top edge was cut at +/- .23 radians on a radius of .41.
    const height = .41 * Math.cos(.23) / top
    const head = ([x, y, z]) => point(x, 1 + y * height, z - y * pitch + x * .089 * nod)
    const root = pin(tint(throat), point(0, 1))
    const pollen = []
    for (const { angle, left, lip, ridge, rim, right } of petals) {
      const glow = 1.04 + .18 * (Math.cos(angle) - light * Math.sin(angle))
      const leftLit = Math.sin(angle) + light * Math.cos(angle) < 0
      const wing = (hue, shoulder, edge) => {
        const paper = tint(hue, glow)
        const a = pin(paper, head(shoulder))
        const b = pin(paper, head(ridge))
        if (edge) fan(root, a, pin(tint(hue, glow * 1.14), head(edge)), b)
        else fan(root, a, b)
      }
      wing(leftLit ? sun : shade, left, lip)
      wing(leftLit ? shade : sun, right, rim)
      // Pin the lower edge of the yellow centre to a crease and lift the lit edge.
      const [x, y, z] = ridge
      const high = y > 0
      const gold = tint(high ? '#ffdb59' : '#913517', glow)
      pollen.push(pin(gold, head([x * .32, y * .32, z * .32 + (high ? .056 : 0)])))
    }
    fan(...pollen)
  }

  // Keep both planting passes clear of the mill and the diagonal channel
  // as the building moves between its phone and desktop positions.
  function millBank(east, distance) {
    const across = east - forest
    if (across < 1.6 || across > 5.3) return distance
    const bend = 41.5 - 1.35 * across
    if (Math.abs(distance - bend) > 1.6) return distance
    return distance < bend ? distance - 2 : distance + 2
  }

  for (let sample = 0; sample < 2150; sample++) {
    let distance = random() * (end + 8) - 7
    let east = path(distance) + (random() * 2 - 1) * 7.5
    distance = millBank(east, distance)
    // Edge the grass and stones around the chair and table at both camera widths.
    if (distance > 107.7 && distance < 111.2 && east < lakeside - 1.4 && east > lakeside - 4.6) {
      east = lakeside - 3.5 - .45 * (lakeside - 1.4 - east)
    }
    if (waterAt(east, distance)) continue
    const lateral = Math.abs(east - path(distance))
    if (lateral < extent(distance)) {
      if (deckHeight(distance)) continue
      const size = .018 + random() * .06
      const pebble = tint(choose(['#d8a56a', '#ffe0a2', '#dfb374']))
      if (lateral > .27 && lateral < extent(distance) * .77) {
        oval(east, distance, size * .76, size * .51, pebble, .07, 5)
      }
    } else if (sample % 6 === 0) {
      bloom(east, distance, random() * .25 + .16)
    } else if (sample % 13 === 0) {
      stone(east, distance, .11 + random() * .28)
    } else {
      const grass = choose(['#96b641', '#c1d756', '#80ab38'])
      // Leave the walk to Foster clear as the hall shifts across narrower screens.
      // Keep the three blade draws so the rest of the meadow stays in place.
      const along = (campus - east + distance - length) * Math.SQRT1_2
      const behind = (east - campus + distance - length) * Math.SQRT1_2
      if (along > .9 && along < 3 && behind > .6 && behind < 2.3) {
        for (let i = 0; i < 3; i++) random()
        continue
      }
      const base = surfaceAt(east, distance)
      const lean = .038 * Math.sin(east * 3 + distance * .4)
      const root = tint('#49652d')
      for (let blade = -1; blade <= 1; blade++) {
        const tip = tint(grass, 1 - blade * sunlight(distance) * .31)
        blend(tip, '#f1c55c', .65 * smooth(distance, 55, 64) * (1 - smooth(distance, 73, 83)))
        face([root, root, tip], [east - .035, base - .009, -distance], [east + .035, base - .009, -distance],
          [east + blade * .108 + lean, base + .05 + random() * .13, -distance + blade * .034])
      }
    }
  }

  // Each grove has its own seed. Reshaping a riverbank or moving a tree
  // must not reshuffle every later chapter.
  const groves = [3526093223, 2154861686, 4010322492, 4192898807, 4225873579, 508588676, 1744998472]
  for (let order = 0; order < groves.length; order++) {
    random = seeded(groves[order])
    const distance = order * length
    for (const side of [-1, 1]) {
      for (let item = 0; item < 4; item++) {
        const depth = distance + 1.6 + random() * 4.9
        const east = path(distance) + side * (5.75 + random() * 3.8)
        if (Math.abs(east - path(depth)) > 3.8) pine(east, depth, 2.1 + random() * 2.2)
      }
      for (let item = 0; item < 8; item++) {
        const depth = distance + 6 + random() * 10
        const east = path(depth) + side * (4.2 + random() * 7.7)
        if (depth < end - 5) pine(east, depth, 2.2 + random() * 3.3)
      }
      for (let item = 0; item < 11; item++) {
        const depth = distance + random() * 18
        const east = side * (13 + random() * 8)
        if (depth < end - 3) pine(east, depth, 2.8 + random() * 5.1)
      }
      for (let item = 0; item < 17; item++) {
        const depth = distance - 1.85 + random() * 3
        const east = path(depth) + side * (1.45 + random() * 3.5)
        bloom(east, millBank(east, depth), .15 + random() * .3)
      }
    }
  }
  for (const [east, distance, size] of [[-.7, .6, 3.44], [9.8, .8, 4.06], [9, 3.4, 3], [-2.2, 3.8, 2.51], [5.3, 10, 2.41]]) {
    pine(east, distance, size)
  }
  for (let mark = 0; mark < 25; mark++) {
    const offset = (mark - 12) * .42
    if (Math.abs(offset) > 1.3) stone(path(end) + offset, end + 2.8 - .17 * Math.abs(offset), .28 + random() * .4)
  }

  for (const stream of streams) {
    const { lake } = stream
    const sand = lake ? .01 : .036
    const foam = lake ? .014 : .036
    const water = ribbon(lake
      ? [0, 2, 4, 6, 7, 8, 9, 10, 11, 13, 15, 17]
      : [0, 2, 4, 6, 7, 8, 10, 12, 14])
    // Lay the shallows beside the channel, not on top of it. The duplicated
    // banks give the wash a clean cut without overlapping depth layers.
    for (let mark = stream.from * 4; mark <= stream.to * 4; mark++) {
      const d = mark / 4
      const { edge, middle, span } = channel(stream, d)
      const bank = (u, y = .093) => [edge + span * u, slope(d) + y, -d]
      const lip = lake ? .14 : .21
      const near = lip + .028 * Math.sin(1.24 * d) + .014 * Math.cos(2.7 * d)
      const far = 1 - lip + .038 * Math.cos(1.46 * d) - .012 * Math.sin(2.1 * d)
      const swell = 1 + .077 * Math.sin(d * 1.82) + .045 * Math.cos(d * 4.71)
      const shoal = tint('#63c6c0', swell)
      const current = tint('#288fa8', swell)
      const deep = tint(lake ? '#1c7598' : '#2186a2', swell)
      const centre = tint(lake ? '#1d678a' : '#217398', 2 - swell)
      const reflection = tint('#2f99ae', swell)
      if (lake) blend(reflection, '#ffd288', .072 + .03 * Math.sin(d * 5.23 + Math.sin(d * 1.71)))
      const bankFoot = tint('#978351')
      const bankTop = tint('#e1c386')
      // Tuck the sandy lip into the grass around the pool below the falls.
      const moss = smooth(d, 31, 34) * (1 - smooth(d, 40, 43))
      const fringe = sand * (1 - moss * (.29 + .32 * Math.sin(d * 5.6)))
      blend(bankFoot, '#78a943', moss)
      blend(bankTop, '#6a743c', moss * (.71 + .27 * Math.cos(d * 5.6)))
      const foamEdge = tint('#b4e6d1')
      const foamLip = tint('#86d6ca')
      const gleam = .65 + .024 * Math.sin(2.96 * d)
      // Feather the boardwalk's shadow into the lake itself. Pin both
      // edges to the planks, clamping to the wash as the shore closes in.
      let middleRow, tones
      if (lake) {
        const deck = x => bank(Math.max(near, Math.min(gleam, (lakeside - edge + x) / Math.max(.01, span))))
        const shade = tint('#123d56', swell)
        middleRow = [
          deck(-1.62 + .076 * Math.sin(d * 7.2)), deck(-1.08), deck(1.07), deck(1.49 + .07 * Math.cos(d * 6.3))
        ]
        tones = [centre, shade, shade, tint('#237a96', swell)]
      } else {
        middleRow = [bank(.49)]
        tones = [centre]
      }
      water(section(middle, d), [
        bank(-sand, .007), bank(0), bank(0), bank(foam), bank(foam), bank(near), bank(near), ...middleRow,
        bank(gleam), bank(far), bank(far), bank(1 - foam),
        bank(1 - foam), bank(1), bank(1), bank(1 + fringe, .007 - .012 * moss)
      ], [bankFoot, bankTop, foamEdge, foamLip, shoal, current, deep, ...tones,
        reflection, deep, current, shoal, foamLip, foamEdge, bankTop, bankFoot])
    }
    for (let mark = stream.from * 8; mark < stream.to * 8; mark++) {
      const distance = mark / 8
      const { edge, span } = channel(stream, distance)
      if (mark % 3 === 0) {
        const start = random() * .7 + .04
        const dash = span * (lake ? .023 : .042 + .012 * Math.sin(mark * .68))
        const glint = (x, z) => [edge + span * start + dash * x, slope(distance + z) + .098, -distance - z]
        face(tint(lake && start > .57 ? '#f5dda0' : '#95d9d5'),
          glint(0, 0), glint(.68, .005), glint(1, .039), glint(.17, .031))
      }
      if (mark % 11 === 0) {
        const east = edge + span * choose([0, 1])
        if (Math.abs(east - path(distance)) > 1.6) stone(east, distance, .19 + random() * .31)
      }
    }
  }

  function fence(distance, side, count) {
    let previous
    for (let index = 0; index <= count; index++) {
      const depth = distance + index * .94
      const east = path(depth) + side * 1.84
      post(east, depth, .073, .62, '#965332')
      oval(east, depth, .073, .073, tint('#f5b66b'), .625, 6)
      if (previous) {
        for (const lift of [.17, .42]) {
          const start = ground(previous.east, previous.depth, lift)
          const stop = ground(east, depth, lift)
          const high = point => [point[0], point[1] + .11, point[2]]
          face(tint('#ac6939'), start, stop, high(stop), high(start))
          const rim = point => [point[0] + .065, point[1] + .115, point[2]]
          face(tint('#eda452'), high(start), high(stop), rim(stop), rim(start))
        }
      }
      previous = { east, depth }
    }
  }

  fence(.7, -1, 3)
  fence(42, 1, 5)
  fence(112, 1, 5)
  fence(112, -1, 5)

  function waterline(east, depth, side) {
    const water = (x, z) => [east + x, slope(depth + z) + .128, -depth - z]
    // Only the outside arc is visible past the low boardwalk.
    if (side) {
      const reach = .352 + .054 * Math.cos(depth * 4.71 + side)
      const arc = (t, width) => water(side * (reach * (1 - t * t) + width), t * .26)
      for (let i = -3; i < 3; i++) {
        const a = i * .27, b = a + .27
        face(tint('#7cc2bc'), arc(a, 0), arc(b, 0), arc(b, .022), arc(a, .022))
      }
      return
    }
    // The arched bridge reveals both the ripples and the reflected post.
    for (const [width, y, hue] of [[.115, -.17, '#245967'], [.084, -.29, '#3a737c'], [.056, -.39, '#75b9bb']]) {
      face(tint(hue), water(-width, y), water(width, y), water(width + .05, y + .08), water(-width + .03, y + .08))
    }
    for (const [r, hue] of [[.183, '#bbe5d2'], [.291, '#64bfc5']]) {
      const ring = (angle, radius) => water(radius * Math.cos(angle), radius * .88 * Math.sin(angle))
      for (let i = 0; i < 11; i++) {
        if (i === 3 || i === 7 || (r > .2 && i % 4 === 1)) continue
        const a = i * TAU / 11
        const b = (i + 1) * TAU / 11
        face(tint(hue), ring(a, r), ring(b, r), ring(b, r + .02), ring(a, r + .018))
      }
    }
  }

  function crossing({ start, finish, rails }) {
    const count = Math.round((finish - start) * 2.75)
    const step = (finish - start) / count
    const widthScale = rails ? 1.23 : .9
    const plank = (depth, offset, lift = 0) => [path(depth) + offset * widthScale, slope(depth) + .065 + deckHeight(depth) + lift, -depth]
    function beam(first, second, width, depth, hue) {
      const side = point => [point[0] + width, point[1], point[2]]
      const lower = point => [point[0], point[1] - depth, point[2]]
      face(tint(hue), first, second, side(second), side(first))
      const shade = tint('#623322')
      const outer = tint('#915332')
      const inner = tint('#b36c3a')
      face([outer, outer, shade, shade], first, second, lower(second), lower(first))
      face([inner, inner, shade, shade], side(first), side(second), lower(side(second)), lower(side(first)))
    }
    for (let index = 0; index < count; index++) {
      const front = start + index * step
      const back = front + step
      const radius = (rails ? 1.23 : 1.11) + random() * .065
      const hue = choose(['#d28b4c', '#dfa562', '#edb569', '#da9955'])
      // A separate bevel avoids coplanar highlights flashing on the climb.
      const turn = front + .037
      const light = .14 * sunlight(front)
      const edge = tint('#f8ce85')
      const lip = tint('#c48044')
      face(tint('#74432b'), plank(front, -radius, -.025), plank(front, radius, -.025),
        plank(back, radius, -.025), plank(back, -radius, -.025))
      face([tint(hue, .87 + light), tint(hue, .87 - light), tint(hue, 1.1 - light), tint(hue, 1.1 + light)],
        plank(turn, -radius), plank(turn, radius), plank(back - .024, radius), plank(back - .024, -radius))
      face([lip, lip, edge, edge], plank(front, -radius, -.006), plank(front, radius, -.006),
        plank(turn, radius), plank(turn, -radius))
      for (const side of [-1, 1]) {
        const edge = depth => plank(depth, side * radius)
        const low = depth => plank(depth, side * radius, -.135)
        face(tint('#884327'), edge(front), edge(back), low(back), low(front))
        const offset = side * .87
        const center = front + .15
        face(tint('#733d2a'), plank(center, offset - .038, .008), plank(center - .05, offset, .008),
          plank(center, offset + .038, .008), plank(center + .05, offset, .008))
        if (!rails) beam(plank(front, side * 1.02 - .06, .12), plank(back, side * 1.02 - .06, .12), .12 * widthScale, .13, '#eabb71')
      }
    }
    for (const side of [-1, 1]) {
      const intervals = rails ? 8 : 13
      const spacing = (finish - start) / intervals
      const offset = side * (rails ? 1.12 : 1.025)
      for (let index = 0; index <= intervals; index++) {
        const distance = start + index * spacing
        const lowRail = rails && side < 0
        const height = (lowRail ? .32 : rails ? .97 : .48) + deckHeight(distance)
        const east = path(distance) + offset * widthScale
        post(east, distance, .118, height, '#8c5132')
        if (waterAt(east, distance)) waterline(east, distance, rails ? 0 : side)
        oval(east, distance, .12, .12, tint('#ffd995'), height + .004, 6)
        oval(east, distance, .07, .07, tint('#c98545'), height + .009, 6)
        if (rails && index < intervals) {
          const next = distance + spacing
          for (const lift of lowRail ? [.2] : [.33, .76]) {
            beam(plank(distance, offset - .064, lift), plank(next, offset - .064, lift), .128, .115, '#f9c56d')
          }
        }
      }
    }
  }
  random = seeded(4238742750)
  crossings.forEach(crossing)
  // A shadow follows the curved decking between the two banks.
  const river = streams[0]
  const shadeEdge = (depth, edge) => {
    const { middle, span } = channel(river, depth)
    const x = Math.min(middle + span * .5, Math.max(middle - span * .5, path(depth) + edge))
    return [x, slope(depth) + .116, -depth]
  }
  for (let n = 94; n < 117; n++) {
    const a = n / 4, b = a + .25
    for (const [front, back, hue] of [[-2.22, -2.04, '#267995'], [-2.04, 1, '#256681']]) {
      face(tint(hue), shadeEdge(a, front), shadeEdge(a, back), shadeEdge(b, back), shadeEdge(b, front))
    }
  }

  function sailboat(east, distance, size, hull, stripe, draw = face) {
    const level = slope(distance)
    const p = (x, y, z = 0) => [east - x * size, level + .085 + y * size, -distance + z * size]
    const cut = (ink, ...corners) => draw(tint(ink), ...corners)

    // The contact, wake and broken reflection sit above the water but below the lily pads.
    const wet = (x, z, lift = .115) => [east - x * size, level + lift, -distance + z * size]
    oval(east, distance, size * .84, size * .4, tint('#1b5874'), .113, 10, draw)
    cut('#183c57', wet(-.66, .06), wet(.67, .02), wet(.51, .29), wet(-.43, .34))
    cut('#fae4a2', wet(-.68, .204, .118), wet(-.289, .284, .118), wet(-.43, .321, .118))
    for (const side of [-1, 1]) {
      const wave = (x, z) => wet(side * x, z, .119)
      cut('#e6f6da', wave(.42, .09), wave(.7, .235), wave(1.29, .6), wave(.75, .395))
      cut('#87d6d0', wave(.68, -.026), wave(1.06, .12), wave(1.3, .31))
    }
    // Keep the taper of the reflected sails under each hull in perspective.
    const lean = east > lakeside ? .24 : -.16
    const glints = ['#7ebac2', '#eed3a4', '#adddd6']
    for (let i = 0; i < 11; i++) {
      const z = .37 + .17 * i + .015 * i * i
      const x = lean * z + .17 * Math.sin(4 * i)
      const span = (.54 - i * .04) * (i % 3 ? .62 : 1)
      const ink = i === 0 ? '#254f69' : i === 4 ? stripe[2] : glints[i % 3]
      cut(ink, wet(x - span, z), wet(x + span, z + .055), wet(x + span * .4, z + .164), wet(x - span * .68, z + .111))
    }

    // Forestay, mainsheet and the sunlit edge of the mast.
    cut('#784526', p(.77, .372), p(.788, .372), p(.006, 1.91), p(-.006, 1.91))
    cut('#784526', p(-.805, .335), p(-.783, .335), p(-.676, .532), p(-.697, .532))
    cut('#683d2b', p(-.024, .25), p(.026, .25), p(.018, 1.98), p(-.018, 1.98))
    cut('#da9550', p(-.024, .25, .01), p(-.008, .25, .01), p(-.01, 1.98, .01), p(-.018, 1.98, .01))
    cut('#ff592b', p(0, 2, .02), p(.19, 1.955, .05), p(.226, 1.822, .05), p(0, 1.78, .02))
    cut('#b33022', p(.19, 1.955, .05), p(.28, 1.916), p(.226, 1.822, .05))
    cut('#ec4826', p(.28, 1.916), p(.49, 1.942), p(.226, 1.822, .05))

    // The stripe bends at the same crease as the canvas.
    const head = p(-.059, 1.685)
    const upper = [p(-.541, .956), p(-.307, .871, .056), p(-.048, .858)]
    const lower = [p(-.634, .749), p(-.355, .672, .068), p(-.05, .668)]
    const foot = [p(-.705, .54), p(-.411, .453, .078), p(-.05, .42)]
    for (let i = 0; i < 2; i++) {
      const cream = i ? '#f6e1ae' : '#fffde0'
      cut(cream, head, upper[i], upper[i + 1])
      cut(stripe[i], upper[i], upper[i + 1], lower[i + 1], lower[i])
      cut(cream, lower[i], lower[i + 1], foot[i + 1], foot[i])
    }
    cut('#fffde0', head, p(-.322, 1.36, .018), upper[0])
    cut('#a76a35', foot[0], foot[1], p(-.411, .426, .078), p(-.718, .512))
    cut('#824328', foot[1], foot[2], p(0, .409), p(0, .38), p(-.411, .426, .078))

    const peak = p(.064, 1.758)
    const fold = p(.292, .413, .084)
    const tip = p(.685, .505)
    const pleat = p(.612, .451, .022)
    cut('#80512c', p(0, 1.87), head, p(0, 1.812), peak)
    cut('#fffde0', peak, p(.052, .438), fold)
    cut('#f7e3b4', peak, fold, pleat)
    cut('#dfba80', peak, pleat, tip)
    cut('#d6a25c', fold, pleat, p(.628, .43, .03))

    // A raked bow, inset deck and curved rail. The chine pierces the water.
    const rim = [p(-.84, .351), p(-.39, .29, .135), p(.39, .31, .122), p(.83, .396)]
    const rail = [p(-.8, .29), p(-.39, .229, .135), p(.39, .249, .122), p(.77, .344)]
    const chine = [p(-.58, .086), p(-.33, .068, .12), p(.29, .069, .116), p(.533, .119)]
    const keel = [p(-.487, 0), p(-.3, 0, .09), p(.26, 0, .09), p(.367, 0)]
    cut('#c68545', ...rim, p(.36, .345, -.073), p(-.34, .345, -.073))
    cut('#6d3221', p(-.67, .35), p(.62, .356), p(.32, .342, .075), p(-.36, .342, .075))
    for (let i = 0; i < 3; i++) {
      cut(i === 2 ? '#ecc181' : '#fff4c4', rim[i], rim[i + 1], rail[i + 1], rail[i])
      cut(hull[i], rail[i], rail[i + 1], chine[i + 1], chine[i])
      draw(tint(hull[i], .47), chine[i], chine[i + 1], keel[i + 1], keel[i])
    }
  }
  // The red sloop, its wake and its reflected light travel together. On a
  // wide screen they can tack farther out, clear of the distant campsite.
  const sloop = tile(lakeside + 2.22, 98.48)
  sloop.drift = [-1.61 * trailScale, 0, 3.92 * trailScale]
  sections.set('sloop', sloop)
  const onSloop = (color, ...points) => paint(sloop, color, points)
  sailboat(sloop.east, sloop.depth, .808, ['#ed592a', '#bf3b24', '#782727'], ['#fe592b', '#ce4026', '#cb896e'], onSloop)
  sailboat(lakeside - 2.03, 94.5, .46, ['#35758b', '#164a6a', '#173653'], ['#239f9b', '#146575', '#519e9f'])

  for (let index = 0; index < 95; index++) {
    const distance = 82 + random() * 17
    const east = path(distance) + choose([-1, 1]) * (1.65 + random() * 3.3)
    if (!waterAt(east, distance)) continue
    const radius = .08 + random() * .21
    oval(east, distance, radius, radius * .77, tint(choose(['#6d9e48', '#91bd4e', '#51955a'])), .123, 7)
    if (index % 4 === 0) {
      oval(east, distance, radius * .55, radius * .36, tint('#ffecdd'), .151, 6)
      oval(east, distance, radius * .27, radius * .18, tint('#ffa336'), .159, 6)
    }
  }

  // The narrow saddle lies on the inside of the left turn. Surrounding
  // peaks can rise above it without the camera ever crossing a rock face.
  const chisels = seeded(211)
  function peak(east, distance, width, depth, top, snowy = true) {
    const apex = [east + width * .045, top, -distance]
    const base = slope(distance) - .57
    const ribs = []
    for (let i = 0; i < 16; i++) {
      const a = (i + .16) * TAU / 16
      const r = (i % 2 ? .72 : .93) + chisels() * .11
      const x = east + width * r * Math.sin(a)
      const z = distance - depth * r * Math.cos(a)
      const foot = [x, Math.min(base, heightAt(x, z) - .38), -z]
      const part = (i % 2 ? .69 : .57) + chisels() * .13
      const line = foot.map((v, j) => lerp(v, apex[j], part))
      const rim = [line[0], line[1] - .062, line[2]]
      const ledge = foot.map((v, j) => lerp(v, line[j], .43 + chisels() * .19))
      ledge[0] -= Math.sin(a) * width * .036
      ledge[2] -= Math.cos(a) * depth * .036
      ribs.push({ foot, ledge, line, rim })
    }
    for (let i = 0; i < ribs.length; i++) {
      const left = ribs[i], right = ribs[(i + 1) % ribs.length]
      const exposure = (i % 2 ? .68 : 1.12) * (1 - .33 * Math.sin((i + .5) * TAU / ribs.length))
      face(tint('#717777', exposure), left.foot, right.foot, right.ledge, left.ledge)
      face(tint('#748489', exposure), left.ledge, right.ledge, right.rim, left.rim)
      face(tint(snowy ? '#aac5bf' : '#b69f87', exposure), left.rim, right.rim, right.line, left.line)
      face(tint(snowy ? '#fff6dc' : '#929089', exposure), left.line, right.line, apex)
    }
  }

  // Keep the near snowfields behind the west tunnel as the camera turns.
  for (const mountain of [
    [1.25, 57.38, 5, 4.72, 5.77], [2.84, 60.16, 3.85, 3.4, 3.96, false],
    [2.61, 62.05, 3.9, 2.78, 3.79, false], [6.48, 63.88, 2.47, 3.34, 4.35, false],
    [7.4, 60.96, 5.4, 4.82, 7.27], [10.9, 58.3, 5, 6, 6.48], [4.7, 54.5, 6.4, 6, 5.83],
    [11, 65, 5.6, 4.2, 5.58], [18, 75, 6.4, 5.2, 7.22],
    [-16, 61, 6, 5.2, 4.35, false], [-14.6, 68.3, 7.4, 7.4, 5.9],
    [-18.5, 73, 5.5, 6.5, 6.97], [-8.6, 70.54, 4.7, 5.8, 4.42, false],
    [-17, 86, 6.3, 7, 6.1], [20, 91, 6, 5.8, 7.2], [-18, 95, 7.5, 6, 8.15],
    [18, 105, 5, 6.4, 6.81], [-16, 112, 6.3, 5.1, 7.8]
  ]) peak(...mountain)

  random = seeded(1184193581)

  for (let index = 0; index < 56; index++) {
    const distance = 57 + random() * 18
    const side = choose([-1, 1])
    const offset = 2.05 + random() * 3.85
    const east = path(distance) + side * offset
    if (distance > 70 && side > 0) continue
    if (offset > 3.8) stone(east, distance, 1.13 + random() * 1.09)
    else stone(east, distance, .24 + random() * .57)
  }

  for (let index = 0; index < 122; index++) {
    const distance = 38 + random() * 21
    const side = index % 2 ? 1 : -1
    const offset = 3.45 + random() * 6.5
    if (side < 0 && distance > 49 && distance < 57 && path(distance) - offset > -10.1) continue
    if (side > 0 && distance < 41 && path(distance) + offset < 10.35) continue
    pine(path(distance) + side * offset, distance, 2.3 + random() * 3.9, true)
  }

  for (let patch = 0; patch < 53; patch++) {
    const center = 4 + random() * 12
    const side = patch % 2 ? 1 : -1
    const offset = 1.92 + random() * 6.4
    for (let index = 0; index < 8; index++) {
      const distance = center + random() * 1.6
      const east = path(distance) + side * (offset + random() * 1.3 - .55)
      bloom(east, distance, .16 + random() * .29)
    }
  }

  for (const [distance, offset, size] of [
    [41.9, -3.4, 2.3], [42.7, -2.5, 2.2], [43.4, -4.6, 2.4],
    [44.3, -3.2, 1.95], [46.5, -2.6, 1.05], [48, -5.4, 1.10],
    [44.8, 2.95, 2.55], [47, 2.4, 2.3], [48.5, 3.4, 2.32]
  ]) {
    const east = path(distance) + offset
    if (!waterAt(east, distance)) foldedTree(east, distance, size)
  }

  random = seeded(1549430990)
  for (const distance of [19.35, 44.65]) {
    const { middle } = channel(streams[0], distance)
    for (let index = 0; index < 7; index++) {
      stone(middle + random() * 2.8 - 1.4, distance + random() - .5, .4 + random() * .65)
    }
    for (const side of [-1, 1]) {
      const east = middle + side * 1.65
      foldedTree(east, distance, 2.22)
    }
  }

  // Low-detail evergreens soften the distant edge of the meadow during the
  // side-on view. Folded faces share the ground mesh and its distance fog.
  for (let row = 0; row < 3; row++) {
    for (let depth = -5; depth < 77; depth += .45 + random() * 1.3) {
      const distance = depth + random() * 1.8
      const east = 33 - row * 4 + 1.8 * Math.sin(depth / 5) + random() * 2
      const height = (.58 + random() * 2.18) * (.26 + .74 * smooth(Math.abs(depth - 19), 6, 16))
      const radius = .26 * height
      const color = choose(['#196349', '#296d54', '#397f47', '#3c775c'])
      const base = heightAt(east, distance)
      for (let tier = 0; tier < 2; tier++) {
        const top = [east, base + height * (.75 + tier * .25), -distance]
        const corners = [0, 1, 2, 3].map(index => {
          const angle = index * Math.PI / 2 + .33
          const span = radius * (1 - tier * .28)
          return [east + Math.cos(angle) * span, base - .08 + height * tier * .41, -distance + Math.sin(angle) * span]
        })
        corners.forEach((point, index) => face(tint(color, (index < 2 ? .8 : 1.1) + tier * .16), point, corners[(index + 1) % 4], top))
      }
    }
  }
  for (const [side, depth, size] of [[-4.4, 119, 2.6], [-3.2, 120, 1.6], [5.17, 121, 1.72], [6.8, 122, 2.86]]) {
    const east = path(depth) + side
    foldedTree(east, depth, size)
  }
  // Give the near shore a folded leaf with a dark root in the water.
  // Keep one random draw per blade so the distant beds stay in place.
  function bankReeds(east, depth, size) {
    const lean = .056 * Math.cos(depth * 8.6)
    for (let blade = -1; blade <= 1; blade++) {
      const spread = random()
      const reach = lean + blade * (.195 - .109 * spread)
      const height = .195 + spread * .17 - .05 * Math.abs(blade)
      const leaf = (x, y) => ground(east - .019 + (x + reach * y) * size, depth + blade * .044 * y, .09 + height * size * y)
      face([tint('#345331'), tint('#496b34'), tint('#bcca4d', .94 + .21 * blade), tint('#87a237')],
        leaf(0, 0), leaf(-.031, .37), leaf(0, 1), leaf(.029, .51))
    }
  }
  for (const stream of streams) {
    for (let i = 0; i < 80; i++) {
      const depth = stream.from + 2 + random() * (stream.to - stream.from - 4)
      const { edge, span } = channel(stream, depth)
      const east = edge + (i % 2 ? .032 : .968) * span
      if (Math.abs(east - path(depth)) < 2) continue
      if (stream === river && i % 2 === 0 && depth > 32 && depth < 41) {
        bankReeds(edge + span, depth, .86 + .18 * Math.cos(4.8 * depth))
        continue
      }
      for (let blade = -1; blade <= 1; blade++) {
        const root = east + blade * .06
        face(tint(blade === 0 ? '#527f3a' : '#86a23a'), ground(root - .043, depth, .073),
          ground(root + .03, depth, .073), ground(root + blade * .11, depth, .23 + random() * .22))
      }
    }
  }
  for (let n = 0; n < 72; n++) {
    const depth = 83 + random() * 15
    const east = lakeside - 2.5 - random() * (depth < 92 ? 3 : 2)
    if (!waterAt(east, depth)) continue
    const len = random() * .41 + .12
    face(tint(choose(['#ffd276', '#9edcd6', '#fff2b8'])), ground(east, depth, .14),
      ground(east + len, depth + .022, .14), ground(east + len * .71, depth + .08, .14))
  }

  for (const d of [38.12, 38.25, 38.78, 39.04]) {
    const { edge, span } = channel(river, d)
    bankReeds(edge + span, d, .49 + random() * .28)
  }
  random = seeded(2205501914)
  // Bracket the entrance and the campus with small wildflower patches.
  for (const side of [-1, 1]) {
    for (let n = 0; n < 9; n++) {
      const depth = -2.45 + random() * .98
      bloom(path(depth) + side * (1.36 + random() * 1.5), depth, .18 + random() * .31)
    }
    for (let n = 0; n < 15; n++) {
      const along = side * (1.24 + random() * 2.9)
      const near = 1.58 + random() * 1.58
      bloom(campus - (near + along) * Math.SQRT1_2, length + (along - near) * Math.SQRT1_2, .23 + random() * .32)
    }
  }
  for (let n = 0; n < 62; n++) {
    const along = (n % 2 ? 4.6 : -3.4) + random() * 3 - 1.5
    const behind = random() * 2.4 + .95
    const east = campus + (behind - along) * Math.SQRT1_2
    const depth = length + (behind + along) * Math.SQRT1_2
    oval(east, depth, .055, .032, tint(choose(['#ffc1ad', '#ffe2d5', '#f3908d'])), .074, 5)
  }

  // Broken red and amber reflections stretch below the nearest balloon.
  random = seeded(2019657844)
  const balloonInk = ['#de9572', '#ffc685', '#67b1ba', '#5e9fac']
  for (let i = 0; i < 32; i++) {
    const t = i / 32
    const depth = 92.1 - .32 - 4.9 * t
    const x = lakeside - 2.62 + (random() - .5) * (.36 + t)
    const size = .05 + .19 * random()
    oval(x, depth, size, .019 + random() * .034, tint(choose(balloonInk)), .111 + .003 * (i % 3), 5)
  }
  // A few folded lilies reach the near side of the dock.
  for (const [side, distance] of [[1.69, 88.1], [-1.54, 87.7], [-2.3, 89], [1.67, 89.35], [-1.68, 96.1], [1.49, 96.85], [-1.91, 100.25], [1.39, 82.74], [-1.73, 83.6]]) {
    const x = lakeside + side
    oval(x, distance, .225, .176, tint('#659453'), .122)
    for (let leaf = -2; leaf <= 2; leaf++) {
      const tip = x + leaf * .072
      face(tint(leaf % 2 ? '#f9a49c' : '#ffefd2'), ground(x, distance, .124),
        ground(tip - .03, distance, .26 - .031 * Math.abs(leaf)), ground(tip + .032, distance, .248 - .03 * Math.abs(leaf)))
    }
    oval(x, distance, .042, .037, tint('#ffcc4c'), .202, 6)
  }
  // Framing plants stay to the sides of the fire and the final lookout.
  for (const side of [-1, 1]) {
    for (const [distance, start] of [[106.55, 1.13], [124.6, 1.08]]) {
      for (let i = 0; i < 8; i++) {
        bloom(lakeside + side * (start + random() * .87), distance - random() * .91, .14 + random() * .21)
      }
    }
  }

  // Riverbank pines frame the skyline. Keep the saddle in front of the
  // Needle low, with a deep bank of spruce either side of the buildings.
  random = seeded(9141)
  for (const [x, z, size] of [
    [6.4, 28.1, 2.35], [4.32, 28.44, 2.46], [5.96, 29.1, 1.4], [3.43, 28.47, 1.42],
    [4.65, 30.95, 1.63], [6.24, 31.8, 1.11], [10.54, 34.1, 2.1],
    [9.6, 35, 1.37], [8.8, 34.4, 1.56], [3.65, 35.6, 1.24], [2.7, 35.48, 1.55],
    [4.5, 36.3, .97], [1.42, 36.52, 1.83], [-1.6, 33.9, 1.76], [-1.9, 33.2, 1.13]
  ]) foldedTree(x, z, size)
  for (let i = 0; i < 53; i++) {
    const z = 27.6 + random() * 2.6
    const x = .97 + random() * 4.61
    bloom(x, z, .16 + random() * .34)
  }
  for (const [x, z, size] of [[4.74, 25.8, .55], [4.3, 25.92, .28], [1.88, 26.26, .4], [2.56, 26.45, .28],
    [-3.56, 23.9, .38], [-3.98, 24.02, .18], [-6.1, 24.45, .27]]) stone(x, z, size)

  // Cattails sit at the water's edge, with the paper leaves folded out
  // at different angles to catch the light through the curve.
  function cattail(x, d, yaw, size = 1) {
    const y = slope(d) + .07
    const tip = (u, v) => [x - u * Math.cos(yaw) * size, y + v * size, -d - u * Math.sin(yaw) * size]
    const h = .32 + random() * .37
    for (const sign of [-1, 1]) {
      const shift = sign * (.09 + random() * .14)
      face(tint('#66813b'), tip(-.05, 0), tip(0, .07), tip(shift, h * .6))
      face(tint('#aabe44'), tip(.05, 0), tip(0, .07), tip(shift, h * .6))
    }
    face(tint('#577438'), tip(-.009, 0), tip(.009, 0), tip(.045, h), tip(.031, h))
    face(tint('#954e23'), tip(.01, h - .13), tip(.065, h - .13), tip(.07, h + .02), tip(.026, h + .02))
    face(tint('#dd9642'), tip(.01, h - .13), tip(.032, h - .13), tip(.044, h + .02), tip(.026, h + .02))
  }

  for (const d of [24.05, 24.12, 24.14, 24.5, 24.55, 24.62, 25.2, 25.25, 25.33]) {
    const { edge } = channel(river, d)
    cattail(edge - .16 + random() * .18, d, campusAngle)
  }

  // Clusters at the foot of the pass give the high ridge its scale.
  for (const [x, z, size] of [[-3.64, 57.34, 2.22], [-3.53, 56.32, 1.48], [-3.91, 55.53, 1.98],
    [-2.32, 58.65, 1.74], [-1.87, 59.4, 1.16], [1.05, 63.81, 1.01],
    [-4.02, 66.31, 1.82], [-4.65, 66.24, 1.21], [-5.97, 64.26, 2.28]]) {
    foldedTree(x, z, size)
  }

  // Let the trees close in during the straight forest walk. A break on
  // the right opens out to the fox and the first view of the railway.
  random = seeded(68135)
  for (const [across, z, size] of [
    [2.76, 42.25, 2.69], [2.32, 45.42, 3.08], [1.92, 47.72, 2.98],
    [2.5, 49.25, 3.47], [2.44, 49.95, 1.42],
    [-2.86, 41.45, 2.99], [-2.52, 43.9, 3.08], [-2.88, 45.2, 2.03],
    [-2.93, 47.46, 2.69], [-3.37, 49.02, 3.52]
  ]) foldedTree(forest + across, z, size)

  function bracken(offset, depth, size) {
    const east = forest + offset
    const base = surfaceAt(east, depth)
    for (let n = -2; n < 3; n++) {
      const height = size * (.86 + random() * .32 - .14 * Math.abs(n))
      const span = size * (n * .44 + .11)
      const at = (t, blade = 0) => [east + span * t + blade * height,
        base + height * (t * (1.66 - .66 * t) + .4 * Math.abs(blade)) - .012,
        -depth + height * t * (n % 2 ? .27 : -.28)]
      face(tint('#507337'), at(0, -.044), at(0, .044), at(1.08))
      for (let i = 0; i < 4; i++) {
        const t = .21 + .185 * i
        const w = .29 - i * .048
        face(tint('#9dae36'), at(t), at(t + .09, w), at(t + .22))
        face(tint('#72952c'), at(t), at(t + .14, -w), at(t + .22))
      }
    }
  }
  for (const [offset, z, size] of [
    [-1.61, 42.7, .41], [-1.24, 43, .28], [-1.51, 44.35, .43],
    [-2.24, 45.17, .35], [-1.37, 47.23, .39], [-1.81, 47.36, .69],
    [-2.27, 50.21, .48], [1.41, 43.23, .45], [1.31, 45.77, .28],
    [1.35, 47.63, .48], [1.78, 49.22, .53], [1.34, 49.4, .27], [1.78, 51.36, .41]
  ]) bracken(offset, z, size)

  // Banks of rushes at the two ends of the boardwalk. Leave the landing open.
  random = seeded(3912)
  const lake = streams[1]
  for (const side of [-1, 1]) {
    for (const depth of [80.23, 80.65, 81.4, 82.8, 98.85, 99.86, 100.46, 100.79]) {
      const { edge, span } = channel(lake, depth)
      const start = side > 0 ? edge + span : edge
      for (let i = 0; i < 5; i++) {
        const x = start - side * (i * .148 - .14)
        if (Math.abs(x - lakeside) > 1.36) cattail(x, depth + random() * .19 - .095, random() - .5, .82 + .62 * random())
      }
    }
    // Lay small broken highlights just above the water, angled across the grain.
    for (let i = 0; i < 198; i++) {
      const z = 80.72 + 19.7 * random()
      const x = lakeside + side * (1.11 + random() ** 2 * 6.9)
      if (!waterAt(x, z)) continue
      const width = .11 + random() * .37
      const hue = choose(side > 0 ? ['#92d4d0', '#f3dd9f', '#5bb3c3', '#6cbdbe'] : ['#5fb3c9', '#70bacc', '#97cec6'])
      face(tint(hue), ground(x, z, .112), ground(x + width, z + .018, .112),
        ground(x + width * .75, z + .059, .112), ground(x - .06, z + .035, .112))
    }
  }

  const tiles = []
  const scale = [trailScale / unit, 1 / (2 * unit), trailScale / unit]

  // Bound contiguous groups of indexed faces, including shared meadow and
  // ribbon vertices. Never mix the ground and the first shadow caster.
  function packIndices(part, origin) {
    const { positions, indices, count, firstCaster = 0, drift = [0, 0, 0] } = part
    const reach = 1.5 * unit
    const bounds = []
    for (let start = 0, end; start < count; start = end) {
      const limit = Math.min(start + 144 * 3, start < firstCaster ? firstCaster : count)
      let minX = Infinity, minY = Infinity, minZ = Infinity
      let maxX = -Infinity, maxY = -Infinity, maxZ = -Infinity
      for (end = start; end < limit; end += 3) {
        // Split early when the next face jumps to a different grove.
        const v = indices[end] * 3
        if (end - start >= 8 * 3 && (positions[v] < minX - reach || positions[v] > maxX + reach
          || positions[v + 2] < minZ - reach || positions[v + 2] > maxZ + reach)) break
        for (let i = end; i < end + 3; i++) {
          const point = indices[i] * 3
          const x = positions[point], y = positions[point + 1], z = positions[point + 2]
          if (x < minX) minX = x
          if (y < minY) minY = y
          if (z < minZ) minZ = z
          if (x > maxX) maxX = x
          if (y > maxY) maxY = y
          if (z > maxZ) maxZ = z
        }
      }
      // Exclusive end followed by the world-space box. Include both ends
      // of the boat's slide and allow for shader matrix precision.
      bounds.push(end,
        origin[0] + minX * scale[0] + Math.min(0, drift[0]) - .002,
        origin[1] + minY * scale[1] + Math.min(0, drift[1]) - .002,
        origin[2] + minZ * scale[2] + Math.min(0, drift[2]) - .002,
        origin[0] + maxX * scale[0] + Math.max(0, drift[0]) + .002,
        origin[1] + maxY * scale[1] + Math.max(0, drift[1]) + .002,
        origin[2] + maxZ * scale[2] + Math.max(0, drift[2]) + .002)
    }
    // Transfer both views in the worker's index buffer. Only the Uint16
    // view is uploaded to WebGL, with the original triangle order intact.
    const buffer = new ArrayBuffer(bounds.length * Float32Array.BYTES_PER_ELEMENT + count * indices.BYTES_PER_ELEMENT)
    const ranges = new Float32Array(buffer, 0, bounds.length)
    ranges.set(bounds)
    const faces = new Uint16Array(buffer, ranges.byteLength)
    faces.set(indices.subarray(0, count))
    return { ranges, indices: faces }
  }

  for (const part of sections.values()) {
    const { east, depth, positions, colors, vertices, bounds, drift, firstCaster = 0 } = part
    if (vertices > 65536) throw new RangeError('Terrain exceeds the 16-bit tile index range')
    if (bounds.some(value => !(Math.abs(value) < 32768))) throw new RangeError('Terrain extends beyond the tile grid')
    const origin = [-east * trailScale, 0, -depth * trailScale]
    tiles.push({
      bounds, drift, firstCaster, origin,
      positions: positions.slice(0, vertices * 3),
      colors: colors.slice(0, vertices * 3),
      ...packIndices(part, origin)
    })
  }
  return { tiles, heights, scale }
}
