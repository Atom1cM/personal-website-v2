import { Group } from 'three'
import { craft } from './craft.js'

const tau = Math.PI * 2
const clay = 0xd84f2e, persimmon = 0xf27841, oxblood = 0x852e25
const petrol = 0x124945, teal = 0x267b75, turquoise = 0x66b6a1
const gold = 0xf0ac53, ivory = 0xffedcb, milk = 0xfff9e6

// Two crossed pairs of legs fold around brass pins, like the chair frame.
// Keep the top level on the hillside and let the feet extend into the turf.
const top = .68
function sideTable(g) {
  const walnut = 0x803d25, cedar = 0xc96f36, honey = 0xf4aa52
  for (const side of [-1, 1]) {
    for (const s of [-1, 1]) {
      const z = side * (s > 0 ? .286 : .225)
      const point = y => [s * (.315 - .945 * y), y, z]
      const foot = -.042 - .082 * z + s * .017
      g.beam(s > 0 ? cedar : walnut, point(foot), point(.62), .075, .058)
      g.beam(0x3c2926, point(foot - .005), point(foot + .105), .081, .065)
      g.beam(honey, point(foot + .102), point(foot + .124), .079, .063)
    }
    const pivot = z => [0, 1 / 3, side * z]
    g.rod(walnut, pivot(.19), pivot(.327), .056, .056, 10)
    g.rod(gold, pivot(.326), pivot(.344), .042, .034, 10)
    g.rod(ivory, pivot(.343), pivot(.35), .018, .016, 7)
    g.box(walnut, -.366, .366, .552, .625, side * .254 - .067, side * .254 + .067)
    g.rod(walnut, [side * .178, .145, -.282], [side * .178, .145, .282], .024)
  }

  // Four chamfered slats, with light catching the freshly cut upper edges.
  const timbers = [0xd8843f, 0xe19443, 0xcf7c38, 0xe59343]
  for (const [i, ink] of timbers.entries()) {
    const z = (i - 1.5) * .176
    g.box(ink, -.452, .452, .619, top - .014, z - .084, z + .084)
    const ring = (y, r) => [[-.452 + r, y, z - .084 + r], [.452 - r, y, z - .084 + r],
      [.452 - r, y, z + .084 - r], [-.452 + r, y, z + .084 - r]]
    const base = ring(top - .014, 0), edge = ring(top, .013)
    for (let j = 0; j < 4; j++) {
      const k = (j + 1) % 4
      g.face(j === 1 ? cedar : honey, [base[j], base[k], edge[k], edge[j]], .86, 1.21)
    }
    g.face(ink, edge, 1.13, 1.38)
    for (const x of [-.357, .357]) {
      g.rod(walnut, [x, top - .006, z], [x, top + .003, z], .017, .015, 6)
    }
  }
}

// All the crockery shares a single scale. The saucer rests flush on the
// boards and the flared rim opens a little towards the viewer.
const unit = .367, coffee = .814, rimSlope = .267
const cx = -.036, cz = .012
function seat(x, y, z) {
  return [cx + unit * x, top + unit * (y - .205), cz + unit * z]
}

function cup(x, y, z) {
  // Deepen the bowl above its foot without changing the angle of the pour.
  const flare = Math.max(0, Math.min(1, (y - .32) / .45))
  return seat(x, y + flare * (.075 - rimSlope * z), z)
}

// Profiles run over the outside, across the lip and back into the well.
// Use stronger glancing reflections on the glaze than on the cut clay.
function wheel(g, profile, sides = 24, at = cup) {
  const facets = Array.from({ length: sides }, (_, i) => {
    const angle = tau * i / sides, mid = angle + Math.PI / sides
    const key = -.32 * Math.cos(mid) + .14 * Math.sin(mid)
    const glint = Math.max(0, Math.cos(mid - 2.28)) ** 64
    return [Math.cos(angle), Math.sin(angle), key - .14 + .34 * glint]
  })
  let last
  for (const [y, r, ink, low = 1, high = low, gloss = 1] of profile) {
    const row = facets.map(([x, z]) => at(r * x, y, r * z))
    if (last) for (let i = 0; i < sides; i++) {
      const j = (i + 1) % sides
      const shade = 1 + gloss * facets[i][2]
      const face = r ? [last[i], last[j], row[j], row[i]] : [last[i], last[j], row[i]]
      g.face(ink, face, shade * low, shade * high)
    }
    last = row
  }
}

function saucer(g) {
  wheel(g, [
    [.203, .283], [.229, .317, petrol, .57, .86],
    [.235, .436, petrol], [.284, .618, teal, .58, .96],
    [.303, .658, teal, 1, 1.3], [.321, .668, petrol],
    [.332, .664, gold], [.342, .65, ivory], [.343, .63, turquoise],
    [.337, .612, teal, 1.18], [.332, .603, ivory],
    [.32, .584, turquoise], [.268, .425, teal, 1.18, .73],
    [.262, .335, petrol], [.271, .306, turquoise], [.266, .212, petrol]
  ], 20, seat)
}

const shoulder = [
  [.479, .479, 0xa33529, .62, .96], [.555, .515, clay, .62, .92],
  [.662, .541, clay, .93, 1.21], [.756, .548, clay, 1.19, 1.42]
]

function bowl(g) {
  wheel(g, [
    [.264, .228], [.273, .256, oxblood], [.292, .259, 0xcc703e],
    [.307, .255, gold], [.32, .267, oxblood], [.341, .323, petrol],
    [.378, .388, teal, .65, 1.14], [.396, .407, turquoise],
    [.408, .418, ivory], [.422, .43, oxblood], ...shoulder,
    [.778, .549, 0xbd4129], [.791, .552, gold], [.805, .557, ivory, .9, 1.09, .22],
    [.827, .56, milk, 1.04, 1.16, .22], [.844, .554, milk, 1.04, 1.1, .2],
    [1 - rimSlope * .541, .541, milk, 1, 1, .13], [.853, .52, milk, 1.03, 1, .09],
    [.843, .503, ivory, 1, .91, -.22], [.812, .493, ivory, .91, .72, -.65]
  ])
}

// Every raised stroke joins a pair of outer edges to a bright spine.
function stroke(g, ink, rows, low, high) {
  for (let i = 1; i < rows.length; i++) {
    const a = rows[i - 1], b = rows[i]
    g.face(ink, [a[0], b[0], b[1], a[1]], low, high)
    g.face(ink, [a[2], b[2], b[1], a[1]], low, high)
  }
}

// Rounded glaze highlights and a slip decoration that follows the clay.
function glaze(g) {
  const at = (a, y, lift = .003) => {
    const i = shoulder.findIndex(row => row[0] >= y)
    const [lo, inner] = shoulder[i - 1], [hi, outer] = shoulder[i]
    const r = inner + (outer - inner) * (y - lo) / (hi - lo) + lift
    return cup(r * Math.sin(a), y, r * Math.cos(a))
  }
  const brush = (ink, path) => stroke(g, ink, path.map(([a, y, w]) =>
    [at(a - w, y), at(a, y, .006), at(a + w, y)]), .8, 1.1)
  brush(0xffbf7b, [[-.72, .57, .002], [-.741, .625, .033], [-.756, .662, .046],
    [-.766, .705, .043], [-.765, .735, .029], [-.759, .743, .003]])
  brush(ivory, [[-.854, .668, .002], [-.855, .688, .017], [-.86, .716, .006]])
  brush(0xff9e59, [[.995, .587, .002], [1.015, .662, .018], [1.012, .718, .002]])

  // The small gold diamonds echo the coach trim on the railway.
  for (const [a, h] of [[-.205, .025], [-.06, .045], [.115, .072], [.29, .045], [.435, .025]]) {
    const y = .627, w = h * 1.23
    const outline = [[a - w, y], [a, y + h], [a + w, y], [a, y - h]]
    const edge = outline.map(([u, v]) => at(u, v, .005))
    const base = outline.map(([u, v]) => at(u, v, -.003))
    const ridge = at(a, y, .01)
    g.face(ivory, [edge[0], edge[1], ridge])
    g.face(gold, [edge[1], edge[2], ridge], 1, 1.24)
    g.face(0xffba61, [edge[2], edge[3], ridge], .65, 1.04)
    g.face(gold, [edge[3], edge[0], ridge], .85, 1.26)
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4
      g.face(0xb74d28, [base[i], base[j], edge[j], edge[i]], .65, 1)
    }
  }
}

// Sweep an oval thumb rest into a round loop and widen both clay joints
// where they disappear into the bowl.
function handle(g) {
  const path = [
    [.505, .701, .081, .099], [.565, .718, .067, .082],
    [.633, .745, .059, .072], [.691, .75, .058, .069],
    [.744, .737, .059, .066], [.783, .708, .06, .065],
    [.808, .664, .061, .065], [.815, .617, .061, .065],
    [.805, .566, .061, .065], [.782, .523, .06, .065],
    [.747, .485, .057, .064], [.7, .455, .053, .063],
    [.637, .436, .048, .061], [.567, .43, .046, .062],
    [.511, .431, .053, .066], [.46, .44, .072, .078], [.405, .459, .068, .086]
  ]
  // Turn the loop slightly to keep the opening visible from the trail.
  const sides = 7, turn = .22
  const c = Math.cos(turn), s = Math.sin(turn)
  let last
  for (let i = 0; i < path.length; i++) {
    const [x, y, radius, depth] = path[i]
    const a = path[i - 1] ?? path[i], b = path[i + 1] ?? path[i]
    const angle = Math.atan2(b[1] - a[1], b[0] - a[0])
    const nx = -Math.sin(angle), ny = Math.cos(angle)
    const row = Array.from({ length: sides }, (_, k) => {
      const t = tau * k / sides, r = radius * Math.cos(t)
      const u = x + nx * r, v = depth * Math.sin(t)
      return cup(u * c + v * s, y + ny * r, v * c - u * s)
    })
    if (last) for (let k = 0; k < sides; k++) {
      const j = (k + 1) % sides, t = tau * (k + .5) / sides
      const key = (-.48 * nx + .8 * ny) * Math.cos(t) + .33 * Math.sin(t)
      const ink = key > .83 ? 0xffde99 : key > .44 ? persimmon : clay
      const shade = .8 + .63 * key + .1 * Math.cos(t)
      g.face(ink, [last[k], last[j], row[j], row[k]], shade, shade * .96)
    }
    last = row
  }
}

// Turn the pour a few degrees across the lip to face the incoming trail.
const pourAngle = .135
function foam(x, z, rise) {
  const c = Math.cos(pourAngle), s = Math.sin(pourAngle)
  return cup(x * c + z * s, coffee + rise, z * c - x * s)
}

// Trace a raised, domed stream of microfoam. The two edges follow the
// direction of the pour, so a stroke can double back round the heart.
function pour(g, path, ink = milk, rise = .006) {
  const rows = path.map(([x, z, width], i) => {
    const a = path[i - 1] ?? path[i], b = path[i + 1] ?? path[i]
    const angle = Math.atan2(b[1] - a[1], b[0] - a[0])
    const dx = -Math.sin(angle) * width, dz = Math.cos(angle) * width
    return [foam(x - dx, z - dz, -.0005),
      foam(x, z, Math.min(rise, width)), foam(x + dx, z + dz, -.0005)]
  })
  stroke(g, ink, rows, .86, 1.06)
}

function rosetta(g) {
  // Dark meniscus, caramel crema, then the pulled-through tulip.
  wheel(g, [
    [.818, .496], [.82, .484, 0x6c3120, .7, 1.1, .3],
    [.816, .463, 0xe69a50, .87, 1.2, .45], [coffee, .444, 0xcb783b, 1.14, .93, .3],
    [coffee, .399, 0xa24c24, 1.13, .87, .3], [coffee, 0, 0x924223, 1, 1.29, .26]
  ])

  for (const side of [-1, 1]) {
    const petal = path => pour(g, path.map(([x, z, w]) => [side * x, z, w]))
    petal([
      [.234, -.236, .001], [.247, -.208, .014], [.256, -.166, .027],
      [.251, -.11, .037], [.226, -.05, .048], [.187, .007, .049],
      [.13, .062, .041], [.065, .115, .027], [.008, .165, .004]
    ])
    petal([
      [.329, -.195, .001], [.346, -.142, .015], [.349, -.076, .027],
      [.334, -.002, .038], [.292, .071, .049], [.232, .134, .05],
      [.155, .18, .038], [.075, .221, .022], [.008, .276, .003]
    ])
    petal([
      [.394, -.028, .001], [.385, .056, .009], [.35, .132, .016],
      [.301, .194, .021], [.235, .249, .018], [.159, .283, .012],
      [.085, .31, .001]
    ])
    // A rounded lobe on each side meets in a sharp notch at the top.
    const heart = [
      [0, -.227, .093], [.029, -.302, .062], [.073, -.342, .017],
      [.111, -.344, -.021], [.144, -.325, -.057], [.172, -.292, -.095],
      [.188, -.247, -.134], [.192, -.202, -.18]
    ]
    const lobe = heart.map(([u, back, front]) => {
      const x = side * u
      return [foam(x, back, -.0003), foam(x, (back + front) / 2, .012), foam(x, front, -.0003)]
    })
    stroke(g, milk, lobe, .89, 1.12)
  }
  pour(g, [[0, .009, .009], [0, .103, .018], [.001, .194, .016],
    [0, .3, .012], [.003, .393, .001]], milk, .009)
}

// Translucent, pinched curls of steam. Only these two small meshes move.
function steam(height, width) {
  const g = craft()
  let last
  const steps = 16
  for (let i = 0; i <= steps; i++) {
    const t = i / steps, phase = tau * t
    const x = (.45 - Math.sin(phase + .48)) * width
    const z = .021 * Math.cos(phase + .1)
    const r = .044 * Math.sin(Math.PI * t) ** .76
    const row = Array.from({ length: 5 }, (_, k) => {
      const angle = tau * k / 5
      return [x + r * Math.cos(angle), height * t, z + .63 * r * Math.sin(angle)]
    })
    if (last) for (let k = 0; k < 5; k++) {
      const j = (k + 1) % 5
      const face = [last[k], last[j], row[j], row[k]]
      if (i === 1) face.shift()
      if (i === steps) face.pop()
      g.face(milk, face, .98 - .11 * Math.cos(tau * k / 5))
    }
    last = row
  }
  const part = g.mesh(false)
  part.style.opacity = .57
  return part
}

export function create(name) {
  if (name !== 'latte') return
  const g = craft()
  sideTable(g)
  saucer(g)
  bowl(g)
  glaze(g)
  handle(g)
  rosetta(g)
  const root = new Group()
  const left = steam(.43, .055), right = steam(.325, .044)
  root.add(g.mesh(), left, right)
  left.position.fromArray(cup(-.2, .853, -.215))
  right.position.fromArray(cup(.14, .853, -.145))
  for (const curl of [left, right]) curl.scale.setScalar(unit)
  root.userData.animate = seconds => {
    left.rotation.z = .087 * Math.sin(1.63 * seconds)
    left.scale.y = unit * (1.43 + .1 * Math.sin(1.31 * seconds))
    right.rotation.z = .103 * Math.sin(1.45 * seconds + 1.2)
    right.scale.y = unit * (1.39 + .11 * Math.sin(1.68 * seconds + 2.1))
  }
  root.userData.animate(0)
  return root
}
