import { TAU } from '../route.js'
import { craft } from './craft.js'

function grass(g, x, z, size, side) {
  const blades = [
    [-.15, .046, .045, 0x678650], [-.1, .158, -.036, 0x568059],
    [-.044, .128, .08, 0x28564c], [.021, .211, -.01, 0x719763],
    [.109, .174, -.044, 0x38765b], [.158, .099, .004, 0x688c58],
    [.093, .081, .092, 0x386554], [.17, .039, .065, 0x93a359]
  ]
  for (const [dx, y, dz, ink] of blades) {
    g.leaf(ink, [x + dx * size * side * .16, -.016, z],
      [x + dx * size * side, y * size, z + dz * size], .037 * size, dz * 6, .011)
  }
}

// The same little California poppy grows on either side of the lookout.
function poppy(g, x, z, side) {
  const base = [x - .078 * side, -.012, z - .034]
  const elbow = [x - .024 * side, .091, z - .018]
  g.rod(0x4a7948, base, elbow, .009, .008, 6)
  g.rod(0x5d8938, elbow, [x, .174, z], .008, .006, 6)
  g.leaf(0x487453, elbow, [x + .059 * side, .143, z - .038], .025, .16, .01)
  g.oval(0x768533, [x, .16, z], [.022, .014, .021], 7, 3)
  // Each petal flares out of the calyx, bending back over its neighbours.
  const cup = (angle, r, y) => {
    const u = Math.cos(angle) * r, v = Math.sin(angle) * r
    return [x + u + side * y * .23, .16 + y - v * .39, z + v + y * .29]
  }
  for (let i = 0; i < 5; i++) {
    const a = TAU * i / 5 + .17
    const h = i % 2 ? .076 : .069
    const petal = [
      cup(a - .77, .055, h * .69), cup(a - .43, .064, h * .95),
      cup(a, .065, h), cup(a + .49, .061, h * .91), cup(a + .89, .056, h * .65)
    ]
    const heel = cup(a, .008, -.004)
    const fold = cup(a, .048, .029)
    const orange = i % 2 ? 0xf98422 : 0xfda01c
    for (const end of [0, 4]) g.face(orange, [heel, fold, petal[end]], .59, 1.17)
    for (let j = 0; j < 4; j++) {
      g.face(j < 2 ? 0xffb926 : 0xffd253, [petal[j], petal[j + 1], fold], 1.17, .76)
    }
  }
  g.oval(0xf7a018, cup(0, 0, .046), [.026, .024, .025], 7, 4)
}

// Offset and tilt the bevels independently so the stones have a natural
// fracture line, a bedding plane, and a narrow sunlit lip on the high side.
function stone(g, x, y, z, width, height, depth, tilt, phase, ink) {
  const n = 10
  const ring = (r, h, cut, shift) => Array.from({ length: n }, (_, i) => {
    const a = TAU * i / n + phase
    const k = r * (1 + .073 * Math.sin(3 * a + phase) + .055 * Math.cos(5 * a + h))
    const u = k * Math.cos(a), v = k * Math.sin(a)
    const rise = h + cut * Math.sin(4 * a + phase + h) + tilt * u * h
    return [x + width * (u + shift), y + height * rise, z + depth * v]
  })
  const rim = [ring(.76, 0, 0, .024), ring(1, .222, .082, 0),
    ring(.914, .695, .109, -.025), ring(.693, .943, .044, tilt * 1.18)]
  const crown = [x + tilt * width, y + height, z - depth * .18]
  g.face(0x3b4c58, rim[0])
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n
    const a = TAU * (i + .5) / n + phase
    const sun = .89 - .25 * Math.cos(a) + .07 * Math.sin(5 * a)
    const edge = (row, color, dark, light) => {
      const low = rim[row], high = rim[row + 1]
      g.face(color, [low[i], low[j], high[j], high[i]], dark * sun, light * sun)
    }
    edge(0, 0x506774, .61, .92)
    edge(1, Math.cos(a) > .8 ? 0xac9084 : ink, .71, 1.05)
    edge(2, Math.cos(a) > .8 ? 0xe5bd8e : 0xc4c8bb, .94, 1.21)
    g.face(0xdadbc7, [rim[3][i], rim[3][j], crown], .99 + .085 * Math.cos(3 * a), 1.13)
    // A few slivers of quartz and fractured edges follow the two triangles
    // of the cut instead of floating on a front-facing decoration.
    if (width < .1 || i > 4) continue
    const offset = [Math.cos(a) * .0015, 0, Math.sin(a) * .0015]
    const flake = (u, v) => {
      const corner = u > v ? rim[1][j] : rim[2][i]
      return rim[1][i].map((k, axis) => k * (1 - Math.max(u, v)) + corner[axis] * Math.abs(u - v)
        + rim[2][j][axis] * Math.min(u, v) + offset[axis])
    }
    const small = width < .17, middle = phase < 0
    if ((i === 1 && !small) || (i === 3 && !middle)) {
      const v = i === 1 ? .68 : small ? .389 : .514
      g.face(0xb8c7c4, [flake(.078, v), flake(.39, v - .08), flake(.36, v - .145)])
      g.face(0xabb6b5, [flake(.39, v - .08), flake(.36, v - .145), flake(.84, v - .055)])
    } else if (i === (small ? 1 : middle ? 3 : 2)) {
      g.face(0x4f5f70, [flake(.49, 1), flake(.58, 1), flake(.688, .703)])
      g.face(0x536775, [flake(.613, .74), flake(.69, .69), flake(.515, .321)])
    } else if (i === 0 && !middle && !small) {
      g.face(0xd9bd6f, [flake(.65, .74), flake(.717, .573), flake(.838, .679), flake(.789, .799)])
      g.face(0xf0d68b, [flake(.778, .496), flake(.96, .517), flake(.831, .615)])
    }
  }
}

function pennant(g) {
  const gold = 0xffc462
  g.rod(0xb46735, [.077, .224, -.063], [.133, .906, -.063], .024, .018, 10)
  g.rod(0xf6b760, [.088, .368, -.041], [.128, .895, -.046], .003, .0025, 5)
  g.turn('y', .133, 0, -.063, [[.889, .018], [.893, .031, 0x9a5827],
    [.9, .033, gold], [.904, .027, 0xffe49a], [.925, .025, 0xef9b38],
    [.939, .015, gold], [.945, 0, 0xffdc79]], 10)

  // Vertical ribs follow the cloth from the hoist, round the bright curl,
  // and back behind it. The two tails share a crease ending in the notch.
  const folds = [
    [.109, .631, .908, -.049], [.098, .631, .911, -.046],
    [.09, .633, .912, -.043], [.035, .649, .927, -.006],
    [-.055, .684, .939, .053], [-.12, .692, .94, .078],
    [-.183, .679, .93, .068], [-.214, .662, .91, .043],
    [-.215, .664, .904, .022], [-.183, .655, .891, -.01],
    [-.136, .641, .879, -.066], [-.134, .624, .871, -.086],
    [-.178, .617, .862, -.108], [-.244, .619, .86, -.126]
  ]
  const ribs = folds.map(([u, low, high, z]) => {
    const at = (h, bow) => [u - .019 * (1 - h), low + (high - low) * h, z + bow]
    return [at(0, 0), at(.025, 0), at(.19, .003), at(.64, .008), at(.962, .001), at(1, 0)]
  })
  const red = [0x952618, gold, 0xc72215, 0xe82a1b, 0xff3819, 0xff4523,
    0xff5426, 0xe33118, 0x7d1616, 0x941d14, 0xa61a18, 0xb71a11, 0xcb2313]
  const shade = [.76, .49, .92, .86, 1.13]
  for (let i = 0; i + 1 < ribs.length; i++) {
    const r = ribs[i], s = ribs[i + 1]
    for (let j = 0; j < 5; j++) {
      const ink = j === 4 && i !== 1 ? 0xff9753 : red[i]
      g.face(ink, [r[j], s[j], s[j + 1], r[j + 1]], shade[j], shade[j] * 1.2)
    }
  }
  const tail = ribs.at(-1)
  const notch = [-.249, .739, -.127]
  const upper = [-.368, .874, -.073], lower = [-.357, .64, -.067]
  const topFold = [-.35, .843, -.074], bottomFold = [-.331, .644, -.073]
  g.face(0xff9049, [tail[5], upper, topFold, tail[4]], 1.24, .72)
  g.face(0xe83017, [tail[4], topFold, notch], .74, 1.18)
  g.face(0xff5724, [notch, topFold, [-.316, .786, -.099]], 1.2, .78)
  g.face(0xe23518, [tail[2], notch, bottomFold, lower], .87, 1.19)
  g.face(0xb41a12, [tail[0], tail[2], lower], .61, 1.13)
  g.face(0xdd2815, [tail[2], tail[3], tail[4], notch], .82, 1.09)
  for (const [x, y] of [[.088, .658], [.104, .884]]) {
    g.turn('z', x, y, -.039, [[-.013, .015], [.002, .015, gold],
      [.005, .012, 0xffdb8c], [.005, .007, 0xa74616], [.004, 0, 0x703728]], 8)
    g.rod(0xffd68b, [x, y, -.032], [x + .029, y - .002, -.039], .0065, .0075, 7)
    g.turn('y', x + .027, y, -.063, [[-.01, .019], [-.006, .026, 0xa75f2b],
      [.005, .026, gold], [.01, .019, 0xffdf96]], 10)
  }
}

function cairn(g) {
  stone(g, .006, -.033, 0, .28, .207, .187, .055, .11, 0x87959b)
  stone(g, -.021, .139, .009, .221, .16, .153, .094, -.21, 0x758695)
  stone(g, -.022, .273, .018, .142, .15, .119, .086, .18, 0x94a1a4)
  pennant(g)
  grass(g, -.255, .123, .659, -1)
  grass(g, .261, .093, .636, 1)
  poppy(g, .285, .081, 1)
}

// Loft one continuous breast, curved neck and crown. The cross sections
// are measured from the perch, with the head leaning out over the toes.
function plumage(g) {
  const sections = [
    [.429, -.093, .037, .051, 0xaaa7a6],
    [.447, -.17, .099, .089, 0xb5b4b1],
    [.485, -.227, .177, .124, 0xd1d1d0],
    [.539, -.276, .245, .144, 0xe5e5de],
    [.607, -.294, .282, .15, 0xfff8e4],
    [.668, -.289, .228, .138, 0xfff9e9],
    [.733, -.267, .129, .126, 0xfff9e9],
    [.777, -.264, .032, .111, 0xfff8e6],
    [.816, -.279, -.023, .104, 0xfffaed],
    [.861, -.268, -.059, .098, 0xfffbed],
    [.897, -.241, -.085, .078, 0xfffaef],
    [.922, -.21, -.117, .045, 0xfffdf3],
    [.931, -.181, -.147, .019, 0xfff5dd]
  ]
  const sides = 16
  let prev
  for (const [y, left, right, r, ink] of sections) {
    const loop = Array.from({ length: sides }, (_, i) => {
      const a = TAU * i / sides
      return [(left + right + (right - left) * Math.cos(a)) / 2, y, r * Math.sin(a)]
    })
    if (!prev) g.face(ink, loop)
    else for (let i = 0; i < sides; i++) {
      const j = (i + 1) % sides
      const k = Math.cos(TAU * (i + .5) / sides)
      const light = .947 - k * .135 + (k > .86 ? .2 : 0)
      g.face(ink, [prev[i], prev[j], loop[j], loop[i]], light * .944, light)
    }
    prev = loop
  }
  g.face(0xfff9dd, prev)
}

function bill(g) {
  // A yellow hook overhangs the dark gape and the red spot underneath.
  const stations = [
    [-.243, .84, .79, .766, .043], [-.283, .836, .794, .772, .042],
    [-.333, .827, .795, .762, .033], [-.358, .819, .79, .768, .026],
    [-.378, .805, .786, .777, .017], [-.388, .791, .777, .77, .009]
  ]
  let prev
  for (const [x, high, bite, low, r] of stations) {
    const loop = [[x, high, 0]]
    for (const s of [1, -1]) {
      const half = [[x, high * .74 + bite * .26, s * r * .81], [x, bite, s * r],
        [x, bite - .006, s * r], [x, low, s * r * .67]]
      loop.push(...(s === 1 ? half : half.reverse()))
    }
    if (prev) {
      const bands = [0xffdc51, 0xffa614, 0x863915, x === -.358 ? 0xe63a17 : 0xf68414, 0xbb4d14]
      for (let i = 0; i < 9; i++) {
        const j = (i + 1) % 9
        g.face(bands[Math.min(i, 8 - i)], [prev[i], loop[i], loop[j], prev[j]], i < 4 ? 1.07 : .87, i < 4 ? .84 : 1.05)
      }
    }
    prev = loop
  }
  const hook = [-.393, .772, 0]
  for (let i = 0; i < 9; i++) g.face(0xffbd1f, [prev[i], prev[(i + 1) % 9], hook], 1.08, .73)
  for (const s of [-1, 1]) {
    g.oval(0x913f10, [-.311, .814, s * .034], [.014, .0037, .0027], 7, 3, .13)
    g.turn('z', -.193, .846, .089 * s, [[-.006 * s, .025], [.007 * s, .029, 0xb98442],
      [.011 * s, .025, 0xffca5b], [.012 * s, .022, 0x603924],
      [.017 * s, .017, 0x182738], [.019 * s, .01, 0x071623], [.019 * s, 0, 0x081324]], 12)
    g.oval(0xffffef, [-.2, .854, .108 * s], [.0078, .0078, .0038], 8, 4)
  }
}

// A folded feather has a deep central rib and two bevels. The pale
// markings on the outer primaries cross the entire vane at the tip.
const featherProfile = [[0, .08], [.16, .73], [.327, .965], [.51, 1], [.71, .848], [.866, .565], [.95, .31]]
const under = [.62, 1, .96, .57], over = [1, 1.23, .52, .45]
function feather(g, side, from, to, width, camber, ink, whiteTip = false) {
  const [x, y, z] = from
  const u = to[0]
  const v = to[1] - (whiteTip && side < 0 ? .025 : 0)
  const w = to[2] * (whiteTip ? .27 : 1)
  let prev
  for (const [t, breadth] of featherProfile) {
    const a = x + (u - x) * t
    const curve = camber * t * (1 - t) * 4
    const b = y + (v - y) * t - curve
    // The long primaries sweep round the body and close over the tail.
    const c = z + (w - z) * t + curve * (whiteTip ? 1.335 : .77)
    const r = width * breadth
    const slant = whiteTip && t === .866 ? .58 * r : 0
    const section = [[a + slant, b - r, c * side], [a, b - r * .11, (c + r * .49) * side],
      [a - slant, b + r, c * side], [a, b, (c - r * .52) * side]]
    if (!prev) g.face(ink, section, .82)
    else for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4
      const color = whiteTip && t > .866 ? 0xfff7dc : ink
      g.face(color, [prev[i], section[i], section[j], prev[j]], under[i], over[i])
    }
    prev = section
  }
  const tip = [u, v, side * w]
  for (let i = 0; i < 4; i++) g.face(whiteTip ? 0xfff8e9 : ink, [prev[i], prev[(i + 1) % 4], tip], .92, 1.14)
}

function wing(g, side) {
  feather(g, side, [.076, .548, .035], [.365, .586, .049], .041, .011, 0xdecfbe)
  feather(g, side, [.115, .585, .069], [.39, .621, .079], .035, .016, 0xfff6e3)
  feather(g, side, [-.096, .609, .129], [.301, .594, .093], .043, .043, 0x20354a, true)
  feather(g, side, [-.08, .628, .148], [.358, .645, .113], .044, .042, 0x15263b, true)
  feather(g, side, [-.023, .679, .162], [.39, .707, .121], .04, .047, 0x2a4058, true)
  feather(g, side, [-.124, .638, .123], [.142, .578, .184], .017, .042, 0xfff6de)
  feather(g, side, [-.058, .659, .16], [.231, .633, .16], .016, .046, 0xf9f5e8)
  feather(g, side, [.021, .707, .166], [.296, .693, .152], .016, .045, 0xfff9e6)

  // A single arched shoulder sweeps over the rows of flight feathers.
  const cover = [
    [-.139, .636, .668, .129], [-.12, .604, .714, .154],
    [-.073, .583, .756, .185], [-.006, .575, .773, .205],
    [.069, .591, .765, .207], [.136, .628, .746, .193],
    [.202, .661, .721, .168], [.265, .691, .699, .131]
  ]
  let prev
  for (const [x, low, high, z] of cover) {
    const d = high - low
    const section = [[x, low + d * .45, (z - .09) * side],
      [x, low, (z - .025) * side], [x, low + d * .14, (z - .006) * side],
      [x, low + d * .41, z * side], [x, low + d * .75, (z - .013) * side],
      [x, high - d * .059, (z - .043) * side], [x, high, (z - .066) * side]]
    if (!prev) g.face(0x9db8c7, section)
    else for (let i = 0; i < section.length; i++) {
      const j = (i + 1) % section.length
      const ink = [0x344c64, 0x4d6780, 0x6d8da8, 0x88a5bc, 0xabc4cc, 0xf9f4df, 0xdadacb][i]
      g.face(ink, [prev[i], section[i], section[j], prev[j]], .8 - x, 1.16 - x)
    }
    prev = section
  }
  g.face(0x849aaa, prev)
  feather(g, side, [-.095, .657, .175], [.083, .614, .212], .016, .021, 0x6e8fa7)
  feather(g, side, [-.032, .679, .199], [.159, .655, .198], .018, .014, 0x7c9bb3)
  feather(g, side, [.002, .713, .199], [.213, .688, .171], .015, .013, 0x93acc1)
}

function foot(g, x, z) {
  g.oval(0xe9e4d6, [x, .463, z], [.048, .049, .04], 9, 5, .17)
  g.rod(0xe79d53, [x, .441, z], [x - .008, .409, z], .018, .014)
  g.rod(0xed9852, [x - .008, .409, z], [x + .002, .348, z], .013, .015)
  g.oval(0xffb451, [x - .008, .403, z], [.02, .013, .019], 8, 4)
  const heel = [x + .008, .353, z]
  const toes = [[x - .06, .347, z - .028], [x - .074, .347, z], [x - .058, .347, z + .03]]
  for (const toe of toes) g.rod(0xfca74b, heel, toe, .011, .004, 6)
  g.face(0xffb740, [heel, toes[0], toes[1]], .96, 1.18)
  g.face(0xf99438, [heel, toes[1], toes[2]], .85, 1.19)
}

// Strands cross the round hawser on the bias. Sharing the edge between
// each pair of fibres keeps both turns inexpensive even at close range.
function rope(g, x, y) {
  const count = 56
  const shine = [.99, 1.21, .84, .58, .45, .67]
  const section = i => shine.map((_, j) => {
    const b = TAU * j / 6
    const a = TAU * (i - .665 * Math.sin(b)) / count
    const r = .173 + Math.cos(b) * (i % 2 ? .021 : .015)
    return [x + r * Math.cos(a), y + .02 * Math.sin(b) + .008 * Math.cos(a + 1), r * Math.sin(a)]
  })
  const first = section(0)
  let prev = first
  for (let i = 0; i < count; i++) {
    const next = i + 1 === count ? first : section(i + 1)
    for (let j = 0; j < 6; j++) {
      const k = (j + 1) % 6
      g.face(i % 2 ? 0xe9ba73 : 0xa27248, [prev[j], prev[k], next[k], next[j]], shine[j] * .79, shine[j] * 1.15)
    }
    prev = next
  }
}

function post(g) {
  const x = -.014
  const timber = [0x815338, 0x955c3c, 0xb97241, 0xab6a42, 0x9f5c34, 0xbe7d4d, 0xd5985b]
  const wood = (n, r, y) => [x + r * Math.cos(TAU * n / 16), y, r * Math.sin(TAU * n / 16)]
  for (let i = 0; i < 16; i++) {
    const ink = timber[i % timber.length]
    const a = wood(i, .168, -.041), b = wood(i + 1, .168, -.041)
    const c = wood(i, .165, .332), d = wood(i + 1, .165, .332)
    g.face(ink, [a, b, d, c], .68, 1.21)
    const y = .145 + .067 * Math.sin(i * 7)
    const cut = wood(i + .37, .166, y)
    g.face(0x74452f, [a, wood(i + .19, .168, -.03), cut], .59, 1.02)
    g.face(0xe7a66d, [cut, wood(i + .66, .168, y - .064), d], .77, .92)
  }
  const knot = [[-.077, .115, .155], [-.054, .172, .161], [-.035, .128, .167], [-.055, .08, .161]]
  const center = [-.054, .123, .176]
  for (let i = 0; i < knot.length; i++) {
    g.face(i < 2 ? 0x663923 : 0xc78a51, [knot[i], knot[(i + 1) % 4], center], 1.15, .62)
  }
  g.turn('y', x, 0, 0, [[.31, .164], [.326, .171, 0x804128], [.339, .171, 0xbc7843],
    [.345, .163, 0xf3b965], [.345, .134, 0xc58646], [.345, .128, 0x92512e],
    [.345, .092, 0xd4965c], [.345, .087, 0xa0603c], [.345, .049, 0xbe7841],
    [.345, .043, 0x9b502e], [.345, 0, 0xd3995c]], 16)
  rope(g, x, .241)
  rope(g, x, .28)
}

function gull(g) {
  post(g)
  plumage(g)
  bill(g)
  for (const side of [-1, 1]) wing(g, side)
  foot(g, -.084, -.044)
  foot(g, .022, .065)
  stone(g, -.18, -.021, .031, .066, .074, .062, .17, .06, 0x8f9893)
  stone(g, .173, -.025, .065, .094, .081, .077, .07, -.1, 0x969e91)
  poppy(g, -.289, .054, -1)
  grass(g, -.226, .082, .756, -1)
  grass(g, .188, .105, 1.04, 1)
}

// Seattle is measured in Space Needles. The tip is at (0, 1, 0), and
// y = 0 is the far waterline. Afternoon light hits the right-hand edges.
const ivory = 0xffebba, mist = 0xabc5c7, slate = 0x517385

function needle(g) {
  // Turn the saucer and its copper roof together. A narrow strip of warm
  // reflected light wraps around the otherwise cool metal and glass.
  function lathe(profile, sides) {
    let prev
    for (const [y, radius, ink] of profile) {
      const ring = radius ? Array.from({ length: sides }, (_, i) => {
        const a = TAU * i / sides
        return [Math.cos(a) * radius, y, Math.sin(a) * radius]
      }) : Array(sides).fill([0, y, 0])
      if (prev) for (let i = 0; i < sides; i++) {
        const j = (i + 1) % sides
        const k = Math.cos(TAU * (i + .5) / sides)
        const sun = .968 + k * .257
        const color = k > .9 && ink !== ivory ? 0xe9c593 : ink
        const band = [prev[i], prev[j], ring[j]]
        if (radius) band.push(ring[i])
        g.face(color, band, sun * .92, sun * 1.08)
      }
      prev = ring
    }
  }

  // Solid fluted legs curve in at the waist and flare below the deck.
  for (let leg = 0; leg < 3; leg++) {
    const a = leg * TAU / 3 + Math.PI / 6
    let prev
    for (const [y, reach, radius] of [[.018, .124, .018], [.128, .09, .015],
      [.28, .054, .013], [.417, .035, .012], [.504, .042, .012],
      [.608, .059, .013], [.698, .082, .016]]) {
      const loop = Array.from({ length: 6 }, (_, i) => {
        const b = TAU * i / 6
        return [reach * Math.cos(a) + radius * Math.cos(b), y, reach * Math.sin(a) + radius * Math.sin(b)]
      })
      if (prev) for (let i = 0; i < 6; i++) {
        const j = (i + 1) % 6
        const tone = [ivory, 0xe8d6b6, 0x668096, slate, mist, 0xf3cc91][i]
        g.face(tone, [prev[i], prev[j], loop[j], loop[i]], .88, 1.11)
      }
      prev = loop
    }
  }
  lathe([[.021, .025], [.055, .024, slate], [.386, .018, 0x426779],
    [.64, .017, 0x456278], [.678, .034, slate]], 10)
  g.box(0xffd78f, .009, .017, .047, .68, .002, .016)
  for (const y of [.236, .497]) {
    g.box(0xd56838, -.014, -.001, y, y + .063, .009, .023)
    g.box(0xffbd56, -.014, -.001, y + .059, y + .076, .009, .024)
  }
  lathe([[.095, .028], [.099, .087, 0x66929f], [.108, .094, ivory],
    [.144, .103, 0x658da0], [.148, .11, 0xd9a36c], [.155, .108, ivory],
    [.16, .076, 0xfff3ce], [.16, 0, 0xe8d399]], 14)
  lathe([[.387, .04], [.393, .052, slate], [.403, .053, ivory], [.406, .041, 0xfed892]], 12)
  lathe([[.657, .019], [.662, .059, slate], [.67, .073, ivory],
    [.679, .086, 0x698493], [.708, .124, 0x7797a4], [.714, .141, 0x426371],
    [.727, .147, ivory], [.73, .13, 0xc09a71], [.762, .146, 0x47758b],
    [.781, .154, 0x628c9a], [.784, .172, 0x375769], [.794, .178, ivory],
    [.802, .151, 0xf69644], [.828, .065, 0xe68945], [.834, .059, ivory],
    [.839, .05, 0xcc8f4b], [.848, .031, 0xc7b994], [.849, 0, 0xffdfa2]], 20)
  lathe([[.847, .022], [.866, .019, 0x466878], [.877, .012, slate],
    [.991, .003, 0x527278], [1, 0, 0xffb04a]], 8)
  for (const [count, y, h, r, top] of [[20, .724, .782, .132, .156], [12, .105, .146, .093, .103]]) {
    for (let i = 0; i < count; i++) {
      const a = TAU * i / count, u = Math.cos(a), v = Math.sin(a)
      g.rod(0xffeacc, [r * u, y, r * v], [top * u, h, top * v], .0029, .0025, 4)
    }
  }
}

// Each tower has a broad glass face, a narrow return, and a sunlit edge.
// The panes follow the actual corners, including the swept roof to the east.
function tower(g, x, z, w, h, ink, trim = '', slope = 0) {
  const d = w * .75
  const plan = [[-.5, -.18], [-.27, 0], [.209, -.035], [.5, -.37], [.5, -1], [-.5, -1]]
  const rounded = trim === 'bands' && h > .43
  const height = t => h + slope * (t - .5) - (rounded ? .064 * t * t : 0)
  const ring = (k, lift) => plan.map(([a, b]) => [x + a * w * k, lift === undefined ? .007 : height(a) + lift, z + b * d * k])
  const base = ring(1), eave = ring(1, -.007), roof = ring(.94, 0)
  for (let i = 0; i < plan.length; i++) {
    const j = (i + 1) % plan.length
    const light = [.74, .97, 1.06, .85, .82, .66][i]
    const side = i === 2 ? 0xf1cc99 : i === 3 ? 0xc5b599 : ink
    g.face(side, [base[i], base[j], eave[j], eave[i]], light * .74, light * 1.1)
    g.face(ivory, [eave[i], eave[j], roof[j], roof[i]], .81 + i * .046, 1.19)
    if (i > 1 || !trim) continue
    const edge = (t, y) => [base[i][0] + (base[j][0] - base[i][0]) * t, y,
      base[i][2] + (base[j][2] - base[i][2]) * t + .002]
    const pane = (a, b, y, top, color, k = 1) => {
      g.face(color, [edge(a, y), edge(b, y), edge(b, top), edge(a, top)], k * .91, k)
    }
    if (trim === 'bands') {
      for (let level = h - .027; level > .055; level -= .023) {
        const a = level + eave[i][1] - h, b = level + eave[j][1] - h
        g.face(0x95b4c1, [edge(0, a - .004), edge(1, b - .004), edge(1, b), edge(0, a)], i ? .63 : .51, i ? .72 : .58)
      }
    } else if (trim === 'ribs') {
      const n = i === 0 ? 2 : 4
      for (let k = 0; k < n; k++) {
        const a = k / n, b = a + .25 / n
        const top = t => eave[i][1] + t * (eave[j][1] - eave[i][1])
        g.face(k === 0 && i ? ivory : 0xbcd1ce,
          [edge(a, .022), edge(b, .022), edge(b, top(b)), edge(a, top(a))], .64, 1.07)
      }
    } else if (trim === 'glass') {
      for (let y = h - .03; y > .032; y -= .031) {
        pane(.16, .48, y, y + .014, slate, .93)
        if (i) pane(.64, .898, y, y + .014, slate, .87)
      }
    }
  }
  g.face(ivory, roof, .97, 1.14)
  g.face(ink, base, .61)
}

function downtown(g) {
  // The three nested, dark glass volumes of Columbia Center, behind the
  // lighter arc of offices between the Space Needle and Pioneer Square.
  tower(g, .918, -.27, .167, .583, 0x496d84, 'bands')
  tower(g, .997, -.203, .151, .534, 0x51788d, 'bands')
  tower(g, 1.081, -.127, .134, .469, 0x5d8291, 'bands')
  tower(g, 1.218, -.28, .189, .479, 0x75a0ac, 'ribs', .111)
  tower(g, .763, -.212, .143, .428, 0x90abb6)
  tower(g, .628, -.187, .119, .472, 0x4d778d, 'ribs', .021)
  tower(g, .575, -.139, .088, .405, 0x6c8d9a, 'ribs', .028)
  tower(g, .515, -.207, .113, .367, 0x93aeb5, 'bands')
  tower(g, .796, -.114, .133, .323, 0x779299, 'ribs')
  g.turn('y', .798, .318, -.162, [[0, .061], [.028, .061, mist], [.032, .062, ivory],
    [.061, .039, slate], [.073, .015, 0x658799], [.073, 0, ivory]], 8)
  tower(g, 1.49, -.226, .094, .224, 0xcac1a9, 'ribs')
  g.turn('y', 1.49, .217, -.257, [[0, .046], [.01, .05, ivory], [.011, .033, slate],
    [.029, .03, slate], [.057, .012, 0x597889], [.067, .009, slate], [.106, 0, slate]], 6)
  const offices = [
    [-.406, .069, .14], [-.356, .072, .161], [-.302, .062, .18], [-.235, .094, .217],
    [-.153, .051, .111], [.167, .083, .141], [.255, .094, .249], [.364, .153, .278],
    [.406, .083, .259], [.477, .102, .211], [.533, .061, .186], [.693, .066, .146],
    [.918, .109, .218], [1.002, .096, .27], [1.193, .106, .324], [1.27, .082, .236],
    [1.331, .08, .214], [1.376, .087, .278], [1.588, .149, .175], [1.732, .084, .112]
  ]
  const colors = [0x9fb5b6, 0x86a2aa, 0xabc0bc, 0x759499, 0xb8b29d]
  offices.forEach(([x, w, h], i) => {
    const z = x < 0 || x > 1.35 ? -.186 : -.075
    tower(g, x, z - i % 3 * .025, w, h, colors[i % colors.length], h > .2 ? (i % 2 ? 'bands' : 'ribs') : '')
  })
  for (const [i, h] of [.164, .115, .103, .149, .119, .183, .176, .124, .172, .102, .119,
    .184, .143, .126, .089, .133, .114, .099].entries()) {
    const x = .246 + i * .081
    tower(g, x, .009 + (i % 3) * .018, .083 + .014 * Math.cos(i * 4.1), h,
      [0x829ea5, 0xa79d90, 0x78969b, 0xcfb595][i % 4], i % 3 ? 'glass' : 'bands')
  }
}

function hills(g) {
  const ridge = (points, z, front, ink) => {
    let prev
    for (const [i, [x, y]] of points.entries()) {
      const d = z + .024 * Math.cos(i * 1.72)
      const crest = [x, y, d]
      const lip = [x, y * .93, d + .027]
      const foot = [x, -.002, front - .015 * Math.sin(i * 1.38)]
      const back = [x, -.003, d - .134]
      if (prev) {
        g.face(ink, [prev.back, back, crest, prev.crest], .77, 1.02)
        g.face(0xe6dfa7, [prev.lip, lip, crest, prev.crest], .84, 1.17)
        g.face(ink, [prev.foot, foot, lip], .68, 1.13)
        g.face(ink, [prev.foot, lip, prev.lip], .81, .96 + i % 3 * .087)
      }
      prev = { crest, lip, foot, back }
    }
  }
  ridge([[-.694, .01], [-.64, .047], [-.594, .071], [-.45, .104], [-.32, .107],
    [-.227, .085], [-.08, .072], [.183, .072], [.383, .131], [.91, .185], [1.425, .146],
    [1.63, .193], [1.76, .185], [1.903, .143], [2.01, .091], [2.12, .013]], -.433, -.24, 0xb6c6ad)
  ridge([[-.702, .004], [-.633, .018], [-.416, .041], [-.248, .044], [-.017, .032],
    [.25, .046], [.46, .038], [.824, .024], [1.209, .042], [1.393, .039],
    [1.697, .058], [1.869, .033], [2.036, .006], [2.108, .002]], -.092, .084, 0x829e87)
  for (const [start, count, step] of [[-.53, 14, .028], [.097, 8, .029], [1.337, 15, .028]]) {
    for (let i = 0; i < count; i++) {
      const x = start + i * step + .007 * Math.sin(i * 7)
      const y = .069 + .018 * Math.cos(x * 75) + .012 * Math.cos(x * 181)
      const z = .054 + .016 * Math.sin(i * 4)
      const r = step * (i % 2 ? .71 : .95)
      g.rod([0x718e7f, 0x6a8e8a, 0x93a37f][i % 3], [x, .018, z], [x + .004, y, z], r, 0, 4)
    }
  }
}

function waterfront(g) {
  g.box(0x7e9592, .304, 1.385, -.008, .027, .036, .104)
  for (const [x, w, h] of [[.413, .112, .033], [.624, .075, .041], [.714, .142, .049],
    [.88, .111, .04], [1.034, .178, .055], [1.228, .102, .038]]) {
    const a = .132, b = .069, peak = h + .018
    g.box(0xa58e76, x, x + w, .006, h, b, a)
    g.panel(0x667e86, x, x + w, .008, h, a + .002)
    g.face(0xffd694, [[x, h, a], [x + w, h, a], [x + w, peak, .1], [x, peak, .1]], .77, 1.12)
    g.face(0xd99261, [[x, h, b], [x + w, h, b], [x + w, peak, .1], [x, peak, .1]])
    for (const end of [x, x + w]) g.face(0xefae77, [[end, h, b], [end, h, a], [end, peak, .1]])
    // Small gabled loading bays face the water, out beyond the sea wall.
    const u = x + w - .017
    g.box(0xe7ac88, u - .016, u + .016, .005, h, a - .003, a + .021)
    g.face(0xf1bd92, [[u - .016, h, a + .021], [u + .016, h, a + .021], [u, peak, a + .021]])
    for (const e of [u - .018, u + .018]) {
      g.face(0xd58759, [[e, h, a + .024], [e, h, .1], [u, peak, .1], [u, peak, a + .024]])
    }
  }
}

// The foreground of the bay slopes down toward the viewer, like the
// folded shore. It remains visible even when the camera is at the horizon.
const water = (x, y, lift = 0) => [x, y + lift, .085 - 2.07 * y + lift]

function bay(g) {
  const cross = [
    [0, -.699, .619, 1.127, 1.692, 2.115],
    [-.053, -.74, .725, 1.212, 1.52, 2.139],
    [-.102, -.756, .571, .934, 1.403, 2.153],
    [-.176, -.755, .28, .766, 1.676, 2.177],
    [-.243, -.735, .09, .57, 1.461, 2.17]
  ]
  const waterInks = [
    [0x68a8ad, 0x568b9d, 0x9ac1ad, 0x6babb2],
    [0x69aab4, 0x568a9b, 0x70adb2, 0x64a3ae],
    [0x639fae, 0x609fb1, 0x62a3af, 0x65a6a9],
    [0x548fa2, 0x538ea3, 0x599bad, 0x538ea3]
  ]
  for (let i = 0; i < 4; i++) {
    const [y, ...a] = cross[i], [h, ...b] = cross[i + 1]
    for (let j = 0; j < 4; j++) {
      g.face(waterInks[i][j], [water(a[j], y), water(a[j + 1], y),
        water(b[j + 1], h), water(b[j], h)], 1.13, .94)
    }
  }
  const glints = [
    [-.43, -.019, .273], [-.497, -.043, .083], [-.24, -.051, .123], [-.161, -.021, .235],
    [-.011, -.036, .126], [.005, -.059, .055], [.038, -.104, .101], [.145, -.072, .064],
    [.508, -.03, .149], [.674, -.012, .254], [.613, -.076, .136], [.743, -.111, .049],
    [.902, -.039, .102], [.993, -.068, .193], [1.108, -.018, .273], [1.247, -.089, .063],
    [1.362, -.04, .168], [1.516, -.015, .236], [1.673, -.059, .14], [1.82, -.034, .127]
  ]
  for (const [i, [x, y, w]] of glints.entries()) {
    const k = .0024 + w * .011
    g.face(i % 3 ? 0xffeab1 : 0xf9face, [water(x - w * .55, y, .003), water(x - w * .23, y - k, .003),
      water(x + w * .54, y + k * .42, .003), water(x + w * .28, y + k, .003)], .77, 1.16)
  }
  for (const side of [-1, 1]) {
    const point = (x, y, lift) => water(.711 + side * x, y, lift)
    const shore = [point(1.411, 0, .009), point(1.469, -.158, .028), point(1.458, -.249, .004),
      point(1.284, -.245, .002), point(1.162, -.16, .004), point(.921 + side * .039, -.124, .003),
      point(1.221, -.101, .006), point(1.33, -.055, .017)]
    const high = point(1.379, -.116, .046)
    for (let i = 0; i < shore.length; i++) {
      g.face(0x8faa96, [shore[i], shore[(i + 1) % shore.length], high], .79 + i * .034, 1.06)
    }
    for (let i = 0; i < 3; i++) {
      const a = point(1.289 + i * .041, -.1, .03)
      g.rod(0x829e83, a, [a[0], a[1] + (i === 1 ? .072 : .043), a[2]], .019, 0, 4)
    }
  }
}

function ferry(g) {
  const [, y, z] = water(.344, -.081)
  // The bow, low car deck, wheelhouse and pair of funnels read as a
  // single cream-and-teal ferry against the darker reflection of town.
  const deck = [[.208, 0], [.227, .031], [.433, .031], [.471, 0], [.433, -.031], [.227, -.031]]
  const top = deck.map(([x, dz]) => [x, y + .026, z + dz])
  const keel = deck.map(([x, dz]) => [.339 + .853 * (x - .339), y - .005, z + dz * .81])
  g.face(0xffedbf, top, 1.12)
  g.face(0x305c64, keel, .71)
  for (let i = 0; i < deck.length; i++) {
    const j = (i + 1) % deck.length
    g.face(i === 2 ? 0x528382 : 0x305c64, [keel[i], keel[j], top[j], top[i]], .76, 1.16)
  }
  g.panel(0xffdf9e, .228, .433, y + .021, y + .027, z + .032)
  g.box(0xffe4b4, .25, .423, y + .023, y + .051, z - .024, z + .024)
  g.panel(0x456b7c, .259, .41, y + .033, y + .046, z + .026)
  for (const x of [.284, .311, .339, .369, .396]) g.panel(ivory, x, x + .005, y + .032, y + .048, z + .028)
  g.box(0x5b8580, .243, .43, y + .049, y + .056, z - .026, z + .027)
  g.box(ivory, .347, .401, y + .056, y + .078, z - .018, z + .017)
  g.panel(slate, .355, .394, y + .061, y + .071, z + .019)
  for (const x of [.275, .306]) {
    g.box(0xd57950, x, x + .015, y + .055, y + .079, z - .01, z + .009)
    g.box(0x4d6771, x, x + .015, y + .075, y + .084, z - .011, z + .01)
  }
  g.face(0xfff4c5, [water(.141, -.086, .003), water(.326, -.08, .003),
    water(.478, -.084, .003), water(.334, -.094, .003)], .79, 1.12)
}

function seattle(g) {
  hills(g)
  downtown(g)
  needle(g)
  waterfront(g)
  bay(g)
  ferry(g)
}

export function create(name) {
  const g = craft()
  const build = { cairn, gull, seattle }[name]
  build(g)
  return g.mesh(name !== 'seattle')
}
