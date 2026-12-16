import { Group } from 'three'
import { smooth, TAU } from '../route.js'
import { craft } from './craft.js'

const straw = 0xffc566, linen = 0xffefc5, bronze = 0x873e26

// Heights and radii of the inflated gores, from the mouth to the crown.
const envelope = [
  [.239, .078], [.28, .112], [.35, .176], [.403, .223],
  [.467, .273], [.527, .309], [.58, .333], [.63, .346],
  [.68, .35], [.726, .346], [.766, .333], [.803, .31],
  [.837, .274], [.871, .222], [.903, .164], [.926, .095],
  [.937, .047], [.94, .019]
]

// Each line is a cross section of the fabric pattern at one seam or fold.
// The last band continues over the shoulder to the vent.
function bands(name, gore, u, sun) {
  const piping = sun > .4 ? 0xffdf91 : 0xffaf45
  const cream = sun > 0 ? 0xfffada : 0xffedbb
  const skirt = name === 'blue' ? 0x10536a : name === 'gold' ? 0xba4722 : 0x9d1a2c
  const rows = [[.273, skirt], [.282, piping], [.344, skirt], [.347, name === 'blue' ? 0x699c9c : 0xc56a54]]
  if (name === 'blue') {
    const crest = .58 + .105 * (gore % 2 ? 1 - u : u)
    const teal = sun > .68 ? 0x33c4b9 : sun > .05 ? 0x10a8aa : sun > -.52 ? 0x068394 : 0x105773
    const deep = sun > .5 ? 0x088c91 : sun > -.3 ? 0x09677e : 0x103c5b
    rows.push([crest - .151, deep], [crest - .12, piping], [crest - .089, deep],
      [crest, cream], [.805, teal], [.808, 0x8ecec8], [1, teal])
  } else if (name === 'red') {
    let silk = sun > .88 ? 0xff7f46 : sun > .42 ? 0xff5232 : sun > -.28 ? 0xf33832 : sun > -.78 ? 0xc52634 : 0x861e35
    rows.push([.383, skirt], [.401, piping])
    if (gore % 8 === 1 || gore % 8 === 7) {
      rows.push([.435 + .148 * Math.abs(u - .5), silk])
      silk = cream
    } else if (gore % 2 === 0) {
      const point = Math.max(0, 1 - Math.abs(u - .5) / .32)
      rows.push([.49 - .064 * point, silk], [.49 + .079 * point, piping])
    }
    rows.push([.805, silk], [.808, silk === cream ? 0xe3ba8c : 0xff9772], [1, silk])
  } else {
    // Six bias-cut ribbons meet themselves after a full turn.
    const gold = sun > .55 ? 0xffca2d : sun > -.18 ? 0xffa41a : sun > -.68 ? 0xf37b18 : 0xcb501b
    const drop = (gore + u - .5) / 2
    rows.push([.383, skirt], [.403, piping])
    const first = Math.floor(gore / 2) - 1
    for (let i = first; i <= first + 4; i++) {
      const low = .595 + (i - drop) * .325
      rows.push([Math.max(.403, low), gold], [Math.max(.403, low + .122), cream])
    }
    rows.push([2, gold])
  }
  return rows
}

// Cut the curved panel itself at a colour boundary. Both colours share the
// cut edge, even where a diagonal runs across a fold in the silk.
function splitPanel(polygon, left, right) {
  const low = [], high = []
  let previous = polygon[polygon.length - 1]
  const distance = ([u, y]) => {
    const d = y - (left + (right - left) * u)
    return Math.abs(d) < 1e-9 ? 0 : d
  }
  let before = distance(previous)
  for (const vertex of polygon) {
    const after = distance(vertex)
    if (before * after < 0) {
      const t = before / (before - after)
      const cut = [previous[0] + t * (vertex[0] - previous[0]), previous[1] + t * (vertex[1] - previous[1])]
      low.push(cut)
      high.push(cut)
    }
    if (after <= 0) low.push(vertex)
    if (after >= 0) high.push(vertex)
    previous = vertex
    before = after
  }
  return [low, high]
}

function silk(g, name) {
  const count = name === 'gold' ? 12 : 16
  const phase = name === 'blue' ? .24 : name === 'red' ? -.2 : -.29
  const folds = [0, .18, .5, .82, 1]
  const light = [.78, 1.08, 1, .64]
  for (let i = 0; i < count; i++) {
    const angle = u => phase + TAU * (i + u - .5) / count
    const sun = -Math.sin(angle(.5))
    const point = (u, y, r) => {
      const radius = r * (1 - .032 * (2 * u - 1) ** 2)
      return [Math.sin(angle(u)) * radius, y, Math.cos(angle(u)) * radius]
    }
    const pattern = folds.map(u => bands(name, i, u, sun))
    for (let j = 0; j < folds.length - 1; j++) {
      const a = folds[j], b = folds[j + 1]
      const exposure = light[j] * (1 + .15 * sun)
      const shade = y => exposure * (.66 + .4 * smooth(y, .27, .76))
      const left = pattern[j], right = pattern[j + 1]
      for (let k = 1; k < envelope.length; k++) {
        const [y, r] = envelope[k - 1], [h, s] = envelope[k]
        const surface = ([u, v]) => point(a + u * (b - a), v, r + (s - r) * (v - y) / (h - y))
        let cloth = [[0, y], [1, y], [1, h], [0, h]]
        for (let row = 0; row < left.length && cloth.length >= 3; row++) {
          const [l, ink] = left[row], [m] = right[row]
          if (Math.max(l, m) <= y) continue
          if (Math.min(l, m) >= h) {
            g.face(ink, cloth.map(surface), shade(y), shade(h))
            break
          }
          const [lower, upper] = splitPanel(cloth, l, m)
          if (lower.length >= 3) g.face(ink, lower.map(surface), shade(y), shade(h))
          cloth = upper
        }
      }
      g.face(name === 'blue' ? 0x1f878a : 0xbe4629, [point(a, .94, .019), point(b, .94, .019), [0, .942, 0]])
    }
    // Short, pale stitches gather the skin along the sunward lip of the seam.
    for (let k = 1; k < envelope.length - 2; k++) {
      const [y, r] = envelope[k], [h, s] = envelope[k + 1]
      const stitch = (u, t) => point(u, y + (h - y) * t, r + (s - r) * t + .0016)
      g.face(name === 'blue' ? 0x9de0d8 : 0xffdb98,
        [stitch(.949, .16), stitch(.965, .16), stitch(.965, .59), stitch(.949, .59)], .76)
    }
    g.rod(0xe8a35b, point(0, .239, .079), point(0, .28, .114), .0019, .0013, 4)
  }
}

function basket(g) {
  const corners = [[-.82, 1], [.82, 1], [1, .76], [1, -.76], [.82, -1], [-.82, -1], [-1, -.76], [-1, .76]]
  const point = (i, u, y, scale = 1) => {
    const [x, z] = corners[i], [a, b] = corners[(i + 1) % 8]
    return [(x + (a - x) * u) * (.066 + .1 * y) * scale, y, (z + (b - z) * u) * (.052 + .08 * y) * scale]
  }
  g.face(0x522e24, corners.map((_, i) => point(i, 0, 0)))
  g.face(0x512924, corners.map((_, i) => point(i, 0, .1)))
  for (let i = 0; i < 8; i++) {
    const shade = [1, .77, .6, .55, .6, .73, .96, 1.14][i]
    const course = (ink, y, h, low, high) => g.face(ink, [point(i, 0, y, low), point(i, 1, y, low),
      point(i, 1, h, high), point(i, 0, h, high)], .8 * shade, shade)
    course(bronze, 0, .1, 1, 1)
    course(0x5c2c20, .1, .105, 1, 1.1)
    course(0xcc742e, .105, .116, 1.1, 1.1)
    course(straw, .116, .124, 1.1, 1.04)
    course(0xffdf98, .124, .124, 1.04, .86)
    course(0x803d22, .124, .1, .86, .86)
    if (i % 2) continue
    const n = i % 4 === 0 ? 8 : 6
    for (let row = 0; row < 6; row++) {
      const y = .014 + row * .014
      for (let j = 0; j < n; j++) {
        const a = (j + .06) / n, b = (j + .94) / n
        const ink = (row + j) % 2 ? 0xeaac61 : 0xcb7e3d
        g.face(ink, [point(i, a, y, 1.01), point(i, b, y, 1.01), point(i, b, y + .011, 1.03),
          point(i, a, y + .011, 1.03)], .63 * shade, 1.25 * shade)
      }
    }
    for (const t of [.05, .95]) g.rod(0xb36a39, point(i, t, .002, 1.02), point(i, t, .124, 1.09), .0036, .004, 5)
  }

  // Wicker corner stays, doubled suspension cords and the little burner.
  for (const side of [-1, 1]) {
    for (const end of [-1, 1]) {
      const start = [.054 * side, .12, .042 * end]
      g.rod(0x75432e, start, [.064 * side, .239, .043 * end], .006, .005, 6)
      g.rod(0xd08c46, start, [.035 * side, .239, .067 * end], .0027, .0024, 5)
      g.rod(straw, [.055 * side, .139, .042 * end], [.056 * side, .145, .042 * end], .007, .007, 6)
    }
    g.rod(0x4d3234, [.047 * side, .111, 0], [.042 * side, .163, 0], .004)
  }
  g.rod(0x5a3830, [-.045, .163, 0], [.045, .163, 0], .004)
  g.turn('y', 0, 0, 0, [[.15, 0], [.15, .014, bronze], [.175, .019, 0xc76f30],
    [.18, .021, straw], [.18, 0, 0x643027]], 8)
  g.turn('y', 0, 0, 0, [[.237, 0], [.237, .069, 0x512424], [.232, .075, 0xb7592e],
    [.236, .079, 0x622d28], [.244, .08, 0x7f4031]], 20)
}

function balloon(name) {
  const g = craft()
  silk(g, name)
  basket(g)
  return g.mesh()
}

// A run of elliptical sections along the length of a bird. Zero radii
// close the tips of tails and bills without pinching the broad shoulders.
function plumage(g, ink, profile, sides = 12, chin) {
  let last, lastWidth
  for (const [x, y, height, width, color = ink] of profile) {
    const row = []
    for (let i = 0; i < sides; i++) {
      const a = i * TAU / sides
      row.push([x, y + height * Math.cos(a), width * Math.sin(a)])
    }
    if (last) for (let i = 0; i < sides; i++) {
      const j = (i + 1) % sides
      const a = (i + .5) * TAU / sides
      const light = .89 + .45 * Math.cos(a) + .13 * Math.sin(a)
      const face = !lastWidth ? [last[0], row[i], row[j]]
        : !width ? [last[i], last[j], row[0]] : [last[i], last[j], row[j], row[i]]
      g.face(chin && Math.cos(a) < 0 ? chin : color, face, 1.06 * light, .94 * light)
    }
    last = row
    lastWidth = width
  }
}

// A wing's cream edging, flight feathers and blue speculum are folded
// around its own curved leading edge, on both sides of the body.
function wings(g, sections, stripes) {
  for (const side of [-1, 1]) {
    let last
    for (const [x, low, high, root, bow, top = root] of sections) {
      const row = stripes.map(([v]) => [x, low + v * (high - low), side * (root + (top - root) * v + bow * Math.sin(v * Math.PI))])
      if (last) for (let i = 1; i < stripes.length; i++) {
        const a = last[i - 1], b = row[i - 1], c = row[i], d = last[i]
        const face = a[1] === d[1] ? [a, b, c] : b[1] === c[1] ? [a, b, d] : [a, b, c, d]
        g.face(stripes[i][1], face, .74, i === stripes.length - 1 ? 1.35 : 1.12)
      }
      if (last) {
        const inset = ([x, y, z]) => [x, y + .007, z * .7]
        g.face(stripes[1][1], [inset(last[0]), inset(row[0]), row[0], last[0]], .47, .76)
      }
      last = row
    }
  }
}

// Curved cheek markings, following the contour on each side of the head.
function stripe(g, ink, sections) {
  for (const side of [-1, 1]) {
    let last
    for (const [x, y, z, width, slope = 0] of sections) {
      const edge = [[x, y - width, side * (z + slope)], [x, y + width, side * (z - slope)]]
      if (last) g.face(ink, [last[0], edge[0], edge[1], last[1]], .84, 1.2)
      last = edge
    }
  }
}

function eyes(g, x, y, z, r) {
  for (const side of [-1, 1]) {
    g.turn('z', x, y, z * side, [
      [-.6 * r * side, r], [.06 * r * side, r, 0x62351d],
      [.14 * r * side, .89 * r, 0xffda81], [.28 * r * side, .78 * r, 0x351c1c],
      [.28 * r * side, 0, 0x191622]
    ], 10)
    g.oval(0xfffcec, [x - .235 * r, y + .32 * r, (z + .31 * r) * side], [.305 * r, .3 * r, .1 * r], 6, 3)
  }
}

function bill(g, x, y, size) {
  const shape = (ink, rows) => plumage(g, ink, rows.map(([a, b, ry, rz]) =>
    [x + a * size, y + b * size, ry * size, rz * size]), 8)
  shape(0xc6561a, [[0, .02, 0, 0], [.25, -.04, .106, .34], [.67, -.092, .1, .276], [.92, -.043, .072, .19], [1, .028, 0, 0]])
  shape(0xffaa27, [[0, .083, 0, 0], [.23, .099, .144, .33], [.6, .039, .092, .34], [.94, .058, .076, .2], [1.02, .095, 0, 0]])
  for (const side of [-1, 1]) {
    g.oval(0x833924, [x + .54 * size, y + .124 * size, .218 * size * side], [.047 * size, .022 * size, .032 * size], 6, 3, -.17)
  }
}

function drakeHead() {
  const g = craft()
  // The pivot sits low in the green neck, inside the ivory collar.
  g.oval(0x064b4c, [.005, .026, 0], [.117, .118, .119], 12, 6)
  plumage(g, 0x087164, [
    [-.123, .139, 0, 0], [-.095, .146, .085, .091, 0x228c69], [-.042, .148, .139, .129, 0x13836b],
    [.009, .154, .158, .153], [.061, .159, .157, .16], [.102, .159, .144, .147], [.18, .151, .107, .109, 0x056055],
    [.217, .133, .048, .071, 0x064b4c], [.23, .114, 0, 0]
  ], 16)
  stripe(g, 0x2eaa7c, [
    [-.107, .157, .056, .003], [-.095, .164, .093, .009, .002], [-.042, .178, .131, .016, .004],
    [.009, .205, .15, .016, .005], [.061, .24, .141, .014, .008],
    [.102, .25, .119, .01, .008], [.14, .243, .097, .004, .003], [.166, .227, .088, .001]
  ])
  stripe(g, 0x0a5053, [
    [-.1, .114, .076, .003], [-.042, .114, .132, .012, -.003], [.009, .126, .156, .009, -.002], [.07, .16, .161, .002]
  ])
  eyes(g, .13, .181, .133, .039)
  bill(g, .157, .086, .255)
  return g.mesh(false)
}

function drake(g) {
  plumage(g, 0xc6b39d, [
    [.016, .34, 0, 0], [.105, .228, .096, .094], [.216, .165, .148, .159], [.342, .147, .17, .196],
    [.506, .153, .194, .224], [.655, .167, .205, .232], [.751, .189, .227, .227, 0x9a422e],
    [.853, .2, .22, .213, 0xb44b2b], [.966, .188, .18, .173, 0xc1522c],
    [1.044, .18, .106, .117, 0xb54827], [1.072, .178, .059, .072, 0xb54827], [1.083, .174, 0, 0, 0x9a412f]
  ], 16)
  g.turn('y', .822, 0, 0, [[.257, .153], [.346, .16, 0xb9542c], [.364, .155, 0x873824],
    [.375, .155, 0xe8bc86], [.422, .133, linen], [.429, .119, 0xfff9d0], [.429, 0, 0x15514b]], 16)
  wings(g, [
    [-.004, .302, .302, .03, 0], [.081, .206, .294, .107, .034, .053], [.176, .151, .3, .157, .056, .066],
    [.274, .12, .324, .189, .066, .083], [.409, .095, .369, .214, .089, .082],
    [.53, .086, .392, .221, .095, .08], [.646, .105, .377, .229, .071, .128],
    [.718, .155, .345, .23, .054, .155], [.763, .201, .303, .222, .036, .184], [.781, .247, .247, .222, 0]
  ], [[0], [.064, 0x352d31], [.128, linen], [.304, 0x142748], [.372, 0x276f85],
    [.434, 0x114653], [.64, 0xb69875], [.81, 0xd8b992], [1, 0xffe6b5]])
  // The dark, curled tail feather is visible above the folded wing.
  plumage(g, 0x0b3446, [
    [.071, .441, 0, 0], [.095, .4, .033, .023], [.16, .389, .034, .046],
    [.234, .362, .048, .068], [.358, .291, 0, 0]
  ], 8)
  g.rod(0x164b51, [.082, .415, 0], [.12, .465, 0], .022, .012, 6)
  g.rod(0x7d7541, [.118, .464, 0], [.17, .46, 0], .012, 0, 6)
  g.leaf(linen, [.005, .357, .021], [.268, .284, .044], .062)
}

function duckling(tuft) {
  const g = craft()
  plumage(g, 0xffdf75, [
    [-.219, .101, 0, 0], [-.179, .028, .061, .054], [-.12, -.003, .095, .097],
    [-.031, -.018, .13, .115], [.069, -.017, .12, .104], [.141, .012, .094, .09],
    [.174, .006, 0, 0]
  ])
  wings(g, [
    [-.207, .092, .092, .017, 0], [-.132, -.016, .096, .102, .028, .043],
    [-.05, -.04, .104, .12, .052, .059], [.023, -.024, .088, .117, .05, .058], [.055, .037, .037, .112, 0]
  ], [[0], [.09, 0xb46426], [.28, linen], [.61, 0xe48a2e], [1, 0xffc653]])
  const y = tuft ? .186 : .151
  g.oval(0xffe185, [.091, .09, 0], [.081, .112, .09], 10, 6, -.35)
  plumage(g, 0xffbe3a, [
    [.002, y - .01, 0, 0], [.021, y - .01, .059, .052], [.05, y - .004, .093, .091],
    [.095, y - .003, .113, .109], [.14, y - .004, .109, .105],
    [.183, y - .002, .089, .083], [.207, y - .009, .062, .059], [.222, y - .014, 0, 0]
  ], 16, 0xffef9f)
  if (tuft) {
    g.leaf(0xffd752, [.127, .259, 0], [.018, .297, -.015], .047)
    g.leaf(0xffe078, [.15, .258, 0], [.071, .32, .016], .046)
  }
  stripe(g, 0x974e21, [
    [.014, y - .009, .042, .004], [.036, y - .012, .08, .011], [.056, y - .008, .099, .019],
    [.095, y + .002, .114, .019], [.132, y + .016, .103, .014, .002], [.174, y + .016, .086, .002]
  ])
  stripe(g, linen, [
    [.022, y + .011, .058, .002], [.05, y + .015, .095, .005, .001],
    [.095, y + .028, .11, .008, .002], [.14, y + .043, .098, .005, .003], [.176, y + .04, .082, .002]
  ])
  eyes(g, .151, y + .014, .1, .033)
  bill(g, .176, y - .038, .126)
  if (!tuft) for (const side of [-1, 1]) {
    const z = .053 * side
    g.rod(0xe57921, [-.064, -.082, z], [-.139, -.126, z], .012, .009, 5)
    g.face(0xff971b, [[-.129, -.114, z], [-.202, -.127, z - .031], [-.188, -.144, z], [-.212, -.133, z + .037]], .69, 1.23)
  }
  return g.mesh(false)
}

// Vary the width and depth of the broken reflections in the evening light.
function glint(g, ink, x, z, width, depth, y = .009) {
  g.face(ink, [[x - width * .56, y, z], [x - width * .28, y, z - depth * .46],
    [x + width * .54, y, z], [x + width * .16, y, z + depth * .54]], 1.12, .87)
}

function wake(g, x, z, size, duck) {
  const at = (a, w) => [x + size * (.58 + w) * Math.cos(a), .005, z + size * (.29 + w) * Math.sin(a)]
  for (const [start, end, ink] of [[-.49, .78, 0xffe6a8], [.96, 2.34, 0xb1e2cd], [2.51, 4.21, 0x82ccc5]]) {
    for (let i = 0; i < 9; i++) {
      const a = start + (end - start) * i / 9, b = a + (end - start) / 9
      const width = i => .004 + .028 * Math.sin(Math.PI * i / 9)
      g.face(ink, [at(a, 0), at(b, 0), at(b, width(i + 1)), at(a, width(i))], .87, 1.08)
    }
  }
  const dash = (ink, u, v, w, h, y) => glint(g, ink, x + size * u, z + size * v, size * w, size * h, y)
  dash(0x134555, .06, .194, .84, .16, .007)
  dash(duck ? 0xb56944 : 0xffac38, .29, .299, .235, .09)
  dash(duck ? 0x1c5967 : 0xffc05e, .34, .445, .167, .07)
  dash(0xffe49c, .099, .417, .11, .034)
  dash(0x72c7c9, -.192, .393, .274, .044)
  dash(0x9eded3, -.46, .284, .209, .034)
  if (duck) {
    dash(0x134557, .399, .536, .183, .055)
    dash(0xffca6e, .636, .432, .11, .045)
  }
}

function ducks() {
  const root = new Group(), family = new Group()
  const g = craft()
  drake(g)
  wake(g, .55, 0, 1, true)
  wake(g, -.42, -.225, .484, false)
  wake(g, -.957, .053, .449, false)
  const head = drakeHead(), middle = duckling(true), rear = duckling(false)
  head.position.set(.822, .434, 0)
  family.add(g.mesh(false), head, middle, rear)
  root.add(family)
  root.userData.duration = 3.2
  root.userData.animate = seconds => {
    const t = seconds / root.userData.duration
    const pulse = (a, b, c) => smooth(t, a, b) - smooth(t, b, c)
    const glide = pulse(.01, .53, 1)
    const nod = pulse(.024, .128, .23) + .66 * pulse(.672, .79, .913)
    const dip = smooth(t, .206, .342) - smooth(t, .55, .684)
    const rise = pulse(.58, .69, .77)
    const kick = dip * Math.sin(56 * t)
    const bob = pulse(.26, .35, .46) + pulse(.59, .68, .771)
    family.position.x = .071 * glide
    head.rotation.z = -.45 * nod + .086 * pulse(.32, .48, .601)
    head.rotation.y = .21 * glide
    middle.position.set(-.42 + .017 * bob, .091 + .024 * bob, -.225)
    middle.rotation.z = .136 * bob - .105 * pulse(.063, .18, .27)
    rear.position.set(-.957 + .016 * dip, .087 - .114 * dip + .027 * rise, .053)
    rear.rotation.z = -1.49 * dip + .093 * kick + .237 * (rise + pulse(.08, .194, .265))
    rear.rotation.y = .108 * kick
  }
  root.userData.animate(0)
  return root
}

const barn = 0xbc3c26, oxblood = 0x702922, jamb = 0xffdf9a
const slate = 0x234950, copper = 0x56847d, timber = 0x83422d

function boathouseRoof(g) {
  for (const side of [-1, 1]) {
    const edge = side * .456
    // Vertical mitres at the ridge let the two slopes share one crisp peak.
    const strip = (ink, y, thickness, z, depth) => {
      const h = thickness / 2
      const rim = v => [[0, y + h, v], [edge, y + h - .456, v], [edge, y - h - .456, v], [0, y - h, v]]
      const front = rim(z + depth / 2), back = rim(z - depth / 2)
      g.face(ink, front, 1.12, .87)
      g.face(ink, back, .74, .56)
      const light = side > 0 ? 1.01 : 1.34
      g.face(ink, [front[0], back[0], back[1], front[1]], light, light * .82)
      g.face(ink, [front[1], back[1], back[2], front[2]], .71)
      g.face(ink, [front[2], back[2], back[3], front[3]], .45)
    }
    strip(0x192f33, .887, .064, 0, 1.294)
    for (let j = 0; j < 10; j++) {
      const z = -.647 + .1294 * j
      strip(j % 3 ? slate : 0x2a5558, .901, .045, z + .0647, .127)
      strip(copper, .925, .019, z, .012)
    }
    g.beam(0x173a40, [edge, .437, -.655], [edge, .437, .655], .031, .052)
    g.beam(0x5d9187, [edge, .464, -.66], [edge, .464, .66], .036, .012)
    for (const end of [-1, 1]) {
      strip(oxblood, .864, .09, end * .644, .038)
      strip(jamb, .896, .062, end * .661, .031)
      strip(linen, .92, .017, end * .673, .014)
    }
  }
  g.beam(0x789383, [0, .918, -.667], [0, .918, .667], .044, .044, Math.PI / 4)
  g.beam(0xf3d597, [0, .946, -.666], [0, .946, .666], .022, .008)

  // Two elevated panes and their own flashings sit above the standing seams.
  const roof = (x, z, rise = 0) => [x, .966 - x + rise, z]
  for (const z of [-.27, 0, .27]) g.beam(copper, roof(.089, z), roof(.319, z), .037, .022)
  for (const x of [.092, .316]) {
    g.beam(0x8aa78b, roof(x, -.284), roof(x, .284), .027, .041, -Math.PI / 4)
  }
  for (const z of [-.27, 0]) {
    g.face(0x82baba, [roof(.31, z), roof(.31, z + .27), roof(.1, z + .27), roof(.1, z)], .59, 1.25)
    g.face(0xd9efe0, [roof(.31, z + .133, .002), roof(.31, z + .21, .002),
      roof(.1, z + .106, .002), roof(.1, z + .034, .002)], .54, .96)
  }
  g.face(0xffc978, [roof(.31, .022, .004), roof(.31, .255, .004), roof(.207, .154, .004)], .74, 1.3)
}

function roundWindow(g) {
  g.turn('z', 0, .634, .605, [
    [0, 0], [0, .092, oxblood], [.012, .092, 0x7e2d1d], [.025, .078, straw],
    [.025, .062, linen], [.014, .057, bronze], [.014, 0, 0x163d4b]
  ], 20)
  g.face(0x73a9a5, [[-.056, .636, .62], [-.03, .681, .62], [.016, .684, .62], [-.035, .603, .62]])
  g.box(jamb, -.061, .061, .628, .64, .622, .633)
  g.box(jamb, -.006, .006, .574, .694, .621, .634)
}

function lifeRing(g) {
  const x = .267, y = .29
  g.rod(0xcca05a, [x, y + .057, .631], [x, .404, .615], .004)
  const point = (i, j) => {
    const a = i * TAU / 24, b = j * TAU / 8
    const r = .055 + Math.cos(b) * .018
    return [x + Math.cos(a) * r, y + Math.sin(a) * r, .641 + Math.sin(b) * .018]
  }
  for (let i = 0; i < 24; i++) {
    const ink = i % 6 === 2 || i % 6 === 3 ? linen : 0xf05524
    for (let j = 0; j < 8; j++) {
      const light = .84 + .41 * Math.sin((j + .5) * TAU / 8)
      g.face(ink, [point(i, j), point(i + 1, j), point(i + 1, j + 1), point(i, j + 1)], light, light * 1.08)
    }
  }
}

function boathouseWalls(g) {
  // Leave the boat bay open all the way to the shadowed rear wall.
  g.box(0x241d24, -.37, .37, .008, .492, -.593, -.55)
  g.panel(0x122c36, -.342, .342, .009, .466, -.543, 1.06, .52)
  for (const side of [-1, 1]) {
    const a = side === -1 ? -.379 : .337
    g.box(oxblood, a, a + .042, .075, .49, -.59, .589)
    const inner = (y, z) => [side * .335, y, z]
    g.face(0x162f39, [inner(.003, -.56), inner(.003, .557), inner(.48, .557), inner(.48, -.56)], 1, .61)
    for (let i = 0; i < 12; i++) {
      const z = -.589 + i * .098
      g.box(i % 3 === 1 ? 0xaf3729 : barn, side * .383 - .005, side * .383 + .005, .097, .483, z, z + .096)
    }
    for (const z of [-.564, -.238, .14, .538]) {
      g.box(0x2c2830, side * .321 - .022, side * .321 + .022, .004, .458, z - .018, z + .018)
    }
    for (const z of [-.567, .563]) {
      g.box(jamb, side * .381 - .017, side * .381 + .017, .081, .5, z - .028, z + .028)
    }
    g.box(0x803724, .367 * side - .04, .367 * side + .04, .057, .108, -.606, .598)
    g.box(0xc07643, .372 * side - .039, .372 * side + .039, .09, .105, -.611, .601)
    for (const z of [-.454, .051]) {
      const glass = (v, h, layer = 0) => [(.397 + layer) * side, h, z + v]
      g.face(0x497784, [glass(0, .233), glass(.417, .233), glass(.417, .438), glass(0, .438)], .47, 1.33)
      g.face(0xb7e2cf, [glass(.014, .238, .002), glass(.077, .238, .002), glass(.24, .427, .002), glass(.169, .427, .002)], .61, 1.05)
      g.face(0xf1bd73, [glass(.128, .235, .003), glass(.406, .235, .003), glass(.406, .333, .003)], .56, .99)
      for (const u of [0, .208, .417]) g.beam(jamb, glass(u, .224, .009), glass(u, .44, .009), .024, .021)
      for (const h of [.224, .435]) g.beam(jamb, glass(-.02, h, .01), glass(.44, h, .01), .037, .021)
    }
  }
  for (const [a, b] of [[-.38, -.262], [.152, .38]]) {
    g.box(barn, a, b, .06, .486, .552, .603)
    g.box(0x773622, a - .009, b + .009, .047, .101, .548, .615)
  }
  for (const x of [-.36, -.269, .159, .36]) {
    g.box(jamb, x - .017, x + .017, .068, .461, .588, .627)
  }
  g.box(barn, -.36, .36, .414, .493, .549, .606)
  g.box(0x713224, -.284, .177, .406, .448, .526, .61)
  g.box(linen, -.301, .191, .415, .447, .596, .644)
  g.box(0xa6562d, -.391, .391, .455, .492, .578, .623)
  g.box(jamb, -.379, .379, .466, .481, .604, .633)
  for (const side of [-1, 1]) {
    g.face(oxblood, [[-.382, .478, .583 * side], [.382, .478, .583 * side], [0, .876, .583 * side]])
    for (let i = 0; i < 7; i++) {
      const r = .383 - i * .055, y = .484 + i * .055, z = .597 * side
      g.face(i % 2 ? 0xc74527 : barn, [[-r, y, z], [r, y, z], [r - .051, y + .052, z], [.051 - r, y + .052, z]], .83, 1.14)
    }
  }
  roundWindow(g)
  lifeRing(g)
}

function rowboat(g) {
  // A rising stem and stern, dark keel, planked sides and two thwarts.
  const frames = [[-.239, .103, .08, 0], [-.201, .081, .034, .044],
    [-.142, .073, -.008, .069], [-.075, .07, -.019, .073],
    [.001, .079, .008, .063], [.052, .105, .049, .037], [.084, .143, .115, 0]]
  const planks = [0x6a2921, 0xdc7325, straw, linen, 0x904824]
  for (const side of [-1, 1]) {
    let last
    for (const [x, rim, keel, width] of frames) {
      const point = (w, h) => [x, h, .525 + side * width * w]
      const row = width ? [point(0, keel), point(.75, .64 * keel + .36 * rim), point(1, rim - .011),
        point(1, rim), point(.83, rim), point(0, keel + .01)] : Array(6).fill(point(0, rim))
      if (last) for (let i = 1; i < row.length; i++) {
        const a = last[i - 1], b = row[i - 1], c = row[i], d = last[i]
        g.face(planks[i - 1], a === d ? [a, b, c] : b === c ? [a, b, d] : [a, b, c, d], .66, 1.19)
      }
      last = row
    }
  }
  for (const x of [-.153, -.005]) g.box(0xe89944, x - .016, x + .016, .057, .067, .481, .569)
}

function landing(g) {
  function pile(x, z, h) {
    g.turn('y', x, 0, z, [[-.057, .026], [.027, .025, 0x493733], [h, .024, timber],
      [h + .005, .022, 0xb87947], [h + .005, 0, 0xffca81]], 8)
  }
  for (const x of [-.36, .36]) {
    for (const z of [-.558, -.016, .556]) pile(x, z, .089)
  }
  for (const z of [-.57, .535]) pile(.425, z, .182)
  pile(.279, .646, .171)
  for (const x of [-.554, -.334]) {
    g.box(timber, x - .019, x + .019, .024, .062, .501, 1.069)
    for (const z of [.556, .812, 1.063]) pile(x, z, x < -.5 ? .172 : .194)
  }
  for (let j = 0; j < 8; j++) {
    const z = .53 + j * .069
    g.box(j % 3 ? 0xcf8346 : 0xe4994c, -.576, -.313, .049, .083, z, z + .066)
  }
  for (const [a, b] of [[.556, .812], [.812, 1.063]]) {
    const knot = t => [-.334, .166 - .138 * t * (1 - t), a + (b - a) * t]
    for (let j = 0; j < 6; j++) g.rod(0xc88445, knot(j / 6), knot((j + 1) / 6), .0065, .0065, 6)
  }
}

function boathouse() {
  const root = new Group(), g = craft()
  landing(g)
  boathouseWalls(g)
  boathouseRoof(g)
  rowboat(g)
  // The dock projects toward the trail, with the long windowed wall
  // receding to the right behind the gable.
  const house = g.mesh()
  house.rotation.y = -.44
  house.position.x = .149

  const water = craft()
  for (const [x, z, width] of [[-.697, .809, .414], [-.426, .536, .407], [-.093, .527, .34],
    [.216, .706, .448], [.449, .348, .311], [.723, -.169, .342]]) {
    glint(water, 0x154358, x, z, width, .149, .005)
    glint(water, 0x8accbe, x - .06, z + .093, width * .58, .045)
    // Leave a depth gap where these streaks cross the lake's fixed glints.
    glint(water, 0x366779, x + .063, z + .187, width * .74, .084, .006)
  }
  glint(water, 0xffc15d, -.14, .564, .246, .058, .012)
  glint(water, 0xec9954, -.115, .664, .154, .041, .012)
  glint(water, 0xcd6951, .1, .855, .21, .058, .012)
  glint(water, 0xffd48b, -.487, .716, .149, .043, .012)
  glint(water, 0xf7d898, .32, .812, .214, .044, .012)
  const reflections = water.mesh(false)
  root.add(house, reflections)
  root.userData.animate = seconds => {
    const t = (seconds % 16) * TAU / 16
    // Interpolate two drifts across one mesh, from the dock to the far wall.
    const dock = .032 * Math.sin(4 * t)
    const wall = .032 * Math.sin(3 * t)
    reflections.position.x = (dock + wall) * .5
    reflections.scale.x = 1 + (wall - dock) * .5
    // Spread the ripples about the rowboat without lifting them off the lake.
    reflections.scale.z = 1 + .06 * Math.sin(5 * t)
    reflections.position.z = .525 * (1 - reflections.scale.z)
  }
  root.userData.animate(0)
  return root
}

export function create(name) {
  if (name === 'red' || name === 'blue' || name === 'gold') return balloon(name)
  if (name === 'ducks') return ducks()
  if (name === 'boathouse') return boathouse()
}
