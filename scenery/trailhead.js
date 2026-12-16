import { Group } from 'three'
import { craft } from './craft.js'
import { smooth, TAU } from '../route.js'

// Work in each drawing's original units, measuring up from the soil line.
// Only the moving parts need separate objects, with their own local pivots.
function model(width, height, ...parts) {
  const root = new Group()
  for (const part of parts) {
    part.position.x -= width / 2
    part.position.multiplyScalar(1 / height)
    part.scale.multiplyScalar(1 / height)
    root.add(part)
  }
  return root
}

function pivot(g, x, y, z) {
  const part = g.mesh()
  part.geometry.translate(-x, -y, -z)
  part.position.set(x, y, z)
  return part
}

// Join successive pairs of cut edges. Single points make tapered ends.
function strip(g, ink, rows, light = 1, top = light) {
  for (let i = 1; i < rows.length; i++) {
    const [a, b] = rows[i - 1], [c, d] = rows[i]
    if (!b) g.face(ink, [a, c, d], light, top)
    else if (!d) g.face(ink, [a, b, c], light, top)
    else g.face(ink, [a, b, d, c], light, top)
  }
}

function fan(g, ink, center, edge, light = 1, top = light) {
  for (let i = 0; i < edge.length; i++) {
    g.face(ink, [edge[i], edge[(i + 1) % edge.length], center], light, top)
  }
}

// A tapering brushstroke following a timber face. Also useful for the
// alternating dark and sunlit sides of a split in the bark.
function grain(g, at, ink, z, path) {
  strip(g, ink, path.map(([x, y, w]) => w
    ? [at(x, y, z), at(x, y + w, z)]
    : [at(x, y, z)]))
}

function signPost(g) {
  const post = (x, y, z) => [218 - .043 * y + x, y, z - 23]
  const edge = [[-19, 21], [18, 21], [25, 16], [25, -15], [19, -21], [-18, -21], [-25, -16], [-25, 15]]
  const ring = (y, r) => edge.map(([x, z]) => post(x * r, y, z * r))
  const sides = (a, b, ink, low, high) => {
    for (let i = 0; i < a.length; i++) {
      const j = (i + 1) % a.length
      const k = [1, 1.58, 1.25, 1.07, .86, .5, .64, .8][i]
      g.face(ink, [a[i], a[j], b[j], b[i]], k * low, k * high)
    }
  }
  const foot = ring(-15, 1.02), stem = ring(298, 1), cut = ring(303, .81)
  sides(foot, stem, 0x9a542e, .6, 1.31)
  sides(stem, cut, 0xeeb162, .85, 1.31)
  g.face(0xfcd588, cut)
  g.face(0x622f22, foot)

  // The split grain bends around a knot below the strap.
  const line = (ink, path, d = 21.6) => grain(g, (y, x, z) => post(x, y, z), ink, d, path)
  line(0x663221, [[-6, -17], [27, -16, 3], [68, -17, 2], [93, -14, 4], [106, -15]])
  line(0xc97939, [[-3, -10], [28, -8, 3], [57, -12, 2], [88, -8, 2], [101, -7]])
  line(0xe99d4d, [[11, 3], [29, 3, 2], [55, -7, 4], [78, -3, 2], [99, 5]])
  line(0xd4893c, [[23, 2], [38, 5, 3], [54, 10, 4], [79, 7, 3], [104, 6]], 22)
  line(0x5c2d20, [[31, 2], [49, -1, 9], [58, -2, 9], [70, 0, 3], [80, 1]], 22.4)
  line(0xf0a946, [[-5, 15], [29, 14, 2], [52, 15, 2], [91, 14, 2], [104, 16]])
  line(0x8b4327, [[253, -8], [285, -13, 3], [299, -12]])
  line(0xe5a357, [[260, 5], [286, 7, 2], [298, 6]])
  grain(g, (y, z, x) => post(x, y, z), 0x854523, 25.7, [[-8, 3], [39, 1, 4], [79, 4, 2], [110, 3]])

  sides(ring(98, 1.08), ring(104, 1.18), 0x1e302b, .62, 1.25)
  sides(ring(104, 1.18), ring(153, 1.18), 0x31554c, 1.3, .49)
  sides(ring(153, 1.18), ring(159, 1.05), 0x172c28, .9, 1)
  sides(ring(105, 1.19), ring(107, 1.19), 0x829064, .8, 1.45)
  g.turn('z', 212.7, 122, 1, [
    [0, 13], [3, 12, 0x192625], [4, 9, 0x63381f], [7, 9, 0xc37b24],
    [10, 6, 0xffbe48], [10, 0, 0xffdf81]
  ], 8)
  g.face(0xfff5b9, [[211, 126, 11.3], [216, 126, 11.3], [218, 122, 11.3]])
}

// The hand-cut letters have broad strokes, open counters, and a thin
// honey-coloured edge over a darker rebate. Each row spans one stroke.
function trailheadLetters(g, at) {
  function letter(x, y, rows, loop = false) {
    const layers = (z, dy, spread) => rows.map(([a, b, c, d]) => {
      const dx = (a - c) * spread, rise = (b - d) * spread
      return [at(x + a + dx, y + b + rise + dy, z), at(x + c - dx, y + d - rise + dy, z)]
    })
    const face = layers(36, 0, 0)
    const rim = layers(34.7, -.6, .052)
    const shadow = layers(31.5, -2.2, .15)
    if (loop) for (const layer of [face, rim, shadow]) layer.push(layer[0])
    strip(g, 0xfff2d2, face)
    for (const i of [0, 1]) {
      strip(g, 0xe6b966, face.map((row, k) => [row[i], rim[k][i]]))
      strip(g, 0x522419, rim.map((row, k) => [row[i], shadow[k][i]]))
    }
    if (loop) return
    for (const k of [0, face.length - 1]) {
      strip(g, 0xeabe76, [face[k], rim[k]])
      strip(g, 0x522419, [rim[k], shadow[k]])
    }
  }
  // T, r
  letter(44, -22, [[1, 46, 2, 57], [13, 47, 14, 59], [26, 47, 25, 59], [38, 46, 37, 58]])
  letter(44, -22, [[13, 47, 26, 47], [14, 22, 25, 22], [13, 0, 25, 1]])
  letter(85, -23, [
    [0, 0, 11, 1], [.3, 24, 10.5, 23], [0, 41, 10.5, 42]
  ])
  letter(85, -23, [[10.5, 23, 10.5, 35], [14, 28, 15, 40], [19, 31, 22, 43], [23, 30, 23, 42]])
  const bowl = (x, y, h) => letter(x, y, [
    [31, 1, 21, 12], [22, .2, 21, 10.7], [20.7, 3.9, 20.5, 10.2], [16, .5, 16.2, 9.2],
    [10, 0, 13, 9.5], [4, 3, 11.5, 12], [.5, 11, 10, 16], [0, 21, 10, 21],
    [1, 30, 10.5, 25], [4, 38, 12, 30], [10, 42, 15, 33], [16, 43, 17, 33],
    [21, 39.5, 19.5, 31.5], [21.5, h - 1, 21, 29], [31.5, h, 21.6, 26],
    [31, 21, 21.5, 19]
  ], true)
  bowl(111, -23, 44)
  // i, l, h
  letter(149, -22, [[1, 0, 12, 0], [.5, 17, 12, 16], [1, 42, 11.5, 42]])
  letter(149, -22, [[3, 48, 9, 48], [0, 51, 12, 51], [.3, 56, 12, 57], [4, 60, 9, 60]])
  letter(168, -23, [
    [0, 59, 11, 60], [.5, 30, 10.5, 30], [0, 12, 10.5, 15], [1.5, 5, 11, 11],
    [6, 1, 13, 10], [14, 1, 16, 11]
  ])
  letter(188, -22, [[.5, 0, 11, 1], [0, 25, 10.5, 25], [0, 58, 10.5, 59]])
  letter(188, -22, [
    [10.5, 25, 10.5, 37], [14, 31, 16, 42], [17, 32, 22, 43],
    [20, 30, 28, 39], [21, 25, 31, 31], [20.5, 0, 31, .5]
  ])
  // e, a, d
  letter(225, -23, [
    [10, 18, 10, 25], [31, 18, 21, 25], [30, 30, 20, 30], [27, 38, 18, 33],
    [22, 42, 16, 34], [15, 43, 14, 34], [8, 41, 12, 32], [3, 36, 10, 27],
    [0, 28, 10, 24], [.2, 16, 10, 16], [3, 8, 12, 12], [8, 2, 15, 10],
    [16, 0, 18, 9.5], [24, 1, 22, 10.5], [31, 6, 26, 14]
  ])
  bowl(261, -23, 43)
  bowl(299, -22, 60)
}

function arrow(g) {
  const at = (x, y, z) => [x, 197 + x * .05 + y, z]
  // Hewn back, split at the left, with alternating bevels on the two
  // sloping cuts. The arrow point has a pronounced fold down its middle.
  const outline = [
    [28, 60], [333, 60], [334, 83], [432, 1], [334, -84], [333, -59],
    [16, -60], [11, -52], [8, -13], [21, -1], [10, 2], [12, 42]
  ]
  const inset = [
    [35, 47], [345, 48], [345, 56], [409, 1], [345, -57], [345, -45],
    [29, -47], [25, -40], [23, -17], [47, 1], [25, 10], [23, 33]
  ]
  const edge = outline.map(([x, y]) => at(x, y, 19))
  const back = outline.map(([x, y]) => at(x, y, -4))
  const inner = inset.map(([x, y]) => at(x, y, 31))
  const lip = outline.map(([x, y], i) => at(x * .76 + inset[i][0] * .24, y * .76 + inset[i][1] * .24, 26))
  const bevel = [0xe79945, 0x9f5729, 0xe9a047, 0x8f4725, 0x60291b, 0x7a361e,
    0xa15628, 0x7f3922, 0xbc692e, 0x592416, 0x71301c, 0xb05d29]
  for (let i = 0; i < edge.length; i++) {
    const j = (i + 1) % edge.length
    g.face(bevel[i], [back[i], back[j], edge[j], edge[i]], .59, .96)
    g.face(bevel[i], [edge[i], edge[j], lip[j], lip[i]], .98, 1.64)
    g.face(bevel[i], [lip[i], lip[j], inner[j], inner[i]], 1.17, .59)
  }
  const board = ring => [ring[0], ring[1], ...ring.slice(5)]
  fan(g, 0x713920, at(178, 0, -4), board(back))
  g.face(0x6c331e, [back[2], back[3], back[4]])
  fan(g, 0x8a4426, at(171, -4, 31), board(inner), 1.08, .69)
  const crease = at(345, 1, 36)
  g.face(0xbf652e, [inner[2], inner[3], crease], 1.52, .8)
  g.face(0x8f4421, [inner[4], inner[3], crease], .69, 1.17)
  g.face(0xe49a4a, [crease, inner[3], at(349, 6, 36)])
  g.face(0x79371c, [inner[1], inner[5], crease])
  const tip = (x, y, d) => at(x, y, 36 + d - 5 * ((x - 345) / 64 + Math.abs(y - 1) / (y > 1 ? 55 : 58)))
  grain(g, tip, 0xe88c35, .5, [[349, 46], [362, 32, 3], [379, 20, 2], [399, 5]])
  grain(g, tip, 0xa9461e, .5, [[350, 37], [357, 29, 2.2], [369, 22, 1.5], [382, 12]])
  grain(g, tip, 0xb65b26, .5, [[349, -47], [368, -29, 3], [382, -16, 2], [400, -5]])
  grain(g, tip, 0x74311a, .5, [[351, -23], [369, -16, 2.2], [390, -4]])
  // Growth rings on both sides of the central knot, tapering toward
  // the split. Keep the contrast low behind the cream lettering.
  const line = (ink, path, z = 31.38) => grain(g, at, ink, z, path)
  line(0xc57939, [[27, 31], [43, 41, 2], [95, 41, 3], [154, 39], [197, 42, 2], [245, 44]])
  line(0x6e311d, [[86, 32], [104, 35, 2], [136, 36, 2], [188, 32]])
  line(0xa55729, [[103, 26], [159, 23, 4], [207, 24, 4], [240, 29, 3], [284, 28, 1.5], [327, 32]])
  line(0x6f301d, [[198, 44], [260, 37, 3], [291, 37, 3], [332, 42]], 31.72)
  line(0xd38641, [[232, 43], [289, 41, 2], [316, 43, 1.5], [341, 42]])
  line(0x612a1b, [[38, 8], [82, 11, 2], [114, 8, 4], [143, 10]])
  line(0x93502b, [[59, -7], [110, -6, 5], [170, -10, 2], [229, -7, 6], [273, -2]])
  line(0x783419, [[131, 10], [160, 12, 2], [194, 11, 2], [250, 13], [319, 9, 4], [342, 11]], 31.72)
  line(0x75351b, [[29, -12], [51, -14, 2], [73, -20, 2], [152, -17]])
  line(0x632917, [[85, -28], [121, -32, 2], [189, -33, 5], [242, -29, 3], [338, -32]])
  line(0xbf6c30, [[29, -39], [88, -37, 3], [125, -38, 2], [197, -38], [264, -36, 3], [334, -36]])
  line(0x642818, [[56, -41], [106, -42, 1.5], [228, -44, 4], [321, -41]])
  line(0xbe6a31, [[25, -30], [39, -24, 4], [45, -23, 5], [61, -28]])
  line(0x592318, [[27, -31], [41, -29, 6], [46, -28, 5], [59, -29]], 31.72)
  line(0xe69c4e, [[34, -30], [43, -31, 2], [53, -30]])
  // Long sunlit scratches run along the leading edge.
  line(0xffdf8a, [[34, 56], [71, 55, 2], [156, 57]], 27.5)
  line(0xffce6f, [[167, 58], [247, 56, 1.5], [326, 57]], 27.5)
  line(0xb9632b, [[54, -55], [156, -55, 2], [206, -56, 1.5], [301, -54]], 27.5)
  trailheadLetters(g, at)
}

// Swallowtail with two folds hinged along the abdomen. The dark margins
// between the individual pieces of coloured paper form the wing veins.
function swallowtail(g) {
  const brown = 0x382016, gold = 0xffbd24, light = 0xffe17d
  const x = 96, y = 282, z = 13, roll = -.15
  const insect = (a, b, c) => [x + a * Math.cos(roll) - b * Math.sin(roll), y + a * Math.sin(roll) + b * Math.cos(roll), z + c]
  g.rod(brown, insect(0, -17, 0), insect(0, 9, 0), 1.4, 3.5)
  g.oval(0x271a16, insect(0, 10, 0), [3.5, 4.4, 3.5], 7, 4)
  const wings = [-1, 1].map(side => {
    g.rod(brown, insect(0, 11, 0), insect(9 * side, 21, 2), .85, .48, 5)
    g.rod(brown, insect(0, -9, 0), insect(5 * side, -21, 3), .82, .6, 5)
    const wing = craft()
    const pt = (u, v, d = 0) => [side * u, v, d + .13 * u]
    const patch = (ink, path, d = .52) => {
      wing.face(ink, path.map(([u, v]) => pt(u, v, d)), .95, 1.12)
      wing.face(ink, path.map(([u, v]) => pt(u, v, -d)), .76, .89)
    }
    const upper = [[1, 3], [14, 17], [35, 30], [48, 33], [46, 21], [39, 5], [31, -3], [12, -5], [1, -2]]
    const lower = [[1, -2], [12, -5], [31, -3], [31, -10], [24, -15], [22, -26], [18, -18], [9, -17], [4, -12]]
    fan(wing, brown, pt(15, 6), upper.map(([a, b]) => pt(a, b)))
    fan(wing, brown, pt(18, -7), lower.map(([a, b]) => pt(a, b)))
    patch(0xf6871f, [[3, 1], [12, 12], [16, 4]])
    patch(gold, [[14, 14], [25, 23], [20, 10], [18, 5]])
    patch(gold, [[23, 9], [29, 24], [39, 28], [33, 14]])
    patch(0xff9620, [[4, -.6], [18, 3], [26, -.4], [13, -2.6]])
    patch(gold, [[20, 3], [22, 7], [32, 12], [29, 2]])
    patch(0xf59021, [[6, -5], [25, -4.5], [20, -11], [10, -10]])
    patch(0x47aec2, [[12, -12], [21, -13], [18, -16], [11, -15]])
    patch(0xd93a19, [[22, -11], [27, -8], [24, -14]])
    for (const [u, v] of [[43, 26], [40, 19], [37, 12], [34, 5], [29, 1], [8, -10]]) {
      patch(light, [[u, v + 3], [u + 1.5, v], [u - 2, v - 2], [u - 1.5, v]], .94)
    }
    const part = wing.mesh()
    part.position.set(x, y, z)
    part.rotation.order = 'ZYX'
    part.rotation.z = roll
    return part
  })
  return wings
}

function trail() {
  const g = craft()
  signPost(g)
  arrow(g)
  const [left, right] = swallowtail(g)
  const root = model(450, 335, g.mesh(), left, right)
  root.userData.animate = seconds => {
    const beat = .5 - .5 * Math.cos(seconds * TAU / 4.8)
    const fold = .24 + .82 * beat ** 3
    left.rotation.y = fold
    right.rotation.y = -fold
  }
  root.userData.animate(0)
  return root
}

// Sweep elliptical sections between the two contours of a curl, limb or
// muzzle. Long strips of fur then follow the bend on both sides of the animal.
function pelt(g, stations, palette, seams = []) {
  const n = palette.length
  const edge = stations.map(([ax, ay, bx, by, z, radius]) => {
    return Array.from({ length: n + 1 }, (_, k) => {
      const angle = k * Math.PI / n
      const t = (1 - Math.cos(angle)) / 2
      return [ax + (bx - ax) * t, ay + (by - ay) * t, radius * Math.sin(angle), z]
    })
  })
  // Offset a colour boundary along the coat to cut a zigzag of tufts
  // into the surface, without a second shell poking through the fur.
  for (const [row, offsets] of seams) {
    offsets.forEach((t, j) => {
      const other = edge[row + Math.sign(t)][j]
      edge[row][j] = edge[row][j].map((v, i) => v + (other[i] - v) * Math.abs(t))
    })
  }
  const point = (s, r, side, lift = 0) => {
    const k = Math.min(Math.floor(s), edge.length - 2)
    const j = Math.min(Math.floor(r), n - 1)
    const u = s - k, v = r - j
    // Follow the actual diagonal of the folded quad, including steep curls.
    const b = u > v ? edge[k + 1][j] : edge[k][j + 1]
    const c = edge[k + 1][j + 1]
    const [x, y, d, z] = edge[k][j].map((a, i) =>
      a * (1 - Math.max(u, v)) + b[i] * Math.abs(u - v) + c[i] * Math.min(u, v))
    return [x, y, z + side * (d + lift)]
  }
  for (const side of [-1, 1]) {
    const rows = edge.map(ring => ring.map(([x, y, d, z]) => [x, y, z + d * side]))
    for (let i = 1; i < rows.length; i++) {
      const tones = stations[i][6] || palette
      for (let j = 0; j < n; j++) {
        const a = rows[i - 1], b = rows[i]
        const k = (side > 0 ? 1 : .82) * (1.17 - .45 * (j + .5) / n)
        g.face(tones[j], [a[j], b[j], b[j + 1], a[j + 1]], k * 1.06, k * .94)
      }
    }
    for (const i of [0, rows.length - 1]) {
      const colors = stations[i][6] || palette
      g.face(colors[Math.floor(n / 2)], rows[i], side > 0 ? .86 : .67)
    }
  }
  // Tufts can wrap over a ridge, even when a moving part turns away.
  return (ink, path, lift = 1) => {
    for (const side of [-1, 1]) {
      strip(g, ink, path.map(([s, r, width]) => width
        ? [point(s, r, side, lift), point(s, r + width, side, lift)]
        : [point(s, r, side, lift)]), .86, 1.11)
    }
  }
}

function plume() {
  const g = craft()
  const chestnut = [0x963719, 0xd0521d, 0xfd8e32, 0xe46824, 0xbe411b, 0xa13315, 0x922914, 0x732419]
  const amber = [0x962e15, 0xf17b28, 0xffaf44, 0xff9439, 0xe56325, 0xbe431e, 0x972a15, 0x762317]
  const honey = [0xd0601e, 0xffb547, 0xffdc84, 0xffbe60, 0xf1842f, 0xd95a1c, 0xb23d18, 0x992e15]
  const cream = [0xc66926, 0xffcf75, 0xffebae, 0xffe392, 0xffcd67, 0xff9c3c, 0xe1691f, 0xb04318]
  const curl = pelt(g, [
    [130, 110, 134, 85, -20, 17], [152, 118, 167, 88, -20, 22],
    [165, 126, 195, 99, -18, 24], [174, 138, 218, 116, -16, 26],
    [180, 152, 234, 139, -13, 27], [181, 166, 240, 161, -11, 28, amber],
    [178, 178, 237, 186, -9, 29, amber], [172, 186, 225, 211, -8, 29, amber],
    [164, 190, 207, 228, -7, 28, honey], [158, 189, 185, 236, -5, 25, honey],
    [154, 185, 166, 236, -4, 23, cream], [152, 179, 147, 228, -3, 21, cream],
    [153, 172, 136, 215, -2, 18, cream], [155, 168, 131, 199, 0, 14, cream],
    [158, 166, 134, 182, 1, 10, cream], [161, 164, 144, 169, 3, 6, cream],
    [162, 163, 153, 163, 4, 3, cream]
  ], chestnut, [
    [7, [0, .27, .18, -.2, -.52, -.16, .11, .25, 0]],
    [9, [0, -.2, -.51, -.38, -.06, .26, .2, .1, 0]]
  ])
  curl(0xffb446, [[.4, 2.8], [1, 2.9, .44], [2, 3, .6], [3, 3, .41], [4, 2.7]])
  curl(0x7d2515, [[.9, 5.2], [2, 5.1, .48], [3, 5.2, .4], [4, 5.7]])
  curl(0xff852c, [[1, 4.8], [2, 4.6, .28], [3, 4.4, .38], [4, 4.3, .32], [5, 4.8]])
  curl(0xffcb59, [[2, 2], [3, 2, .4], [4, 2, .5], [5, 2, .52], [6, 2.1]])
  curl(0xe05b25, [[2.4, 6.5], [3, 6, .5], [4, 6.3, .25], [5, 6.4]])
  curl(0xffac46, [[4.3, 4.6], [5, 4, .53], [6, 4, .68], [7, 4.2, .55], [8, 5.1]])
  curl(0xffea93, [[6.2, 3.3], [7, 2.9, .68], [8, 3, .98], [9, 3.5, .65], [10, 4.3]])
  curl(0xf77825, [[6, 5.9], [7, 5.4, .5], [8, 5.5, .62], [9, 6, .51], [10, 6.9]])
  curl(0xfff1bc, [[7.4, 1.9], [8, 2, .65], [9, 2.1, 1], [10, 2.5, .81], [11, 3, .6], [12, 3.4]], 1.4)
  curl(0xfff7d3, [[10.5, 2], [11, 2, .91], [12, 2, .9], [13, 2, .93], [14, 2, 1], [15.8, 2]], 1.45)
  g.leaf(0xa93515, [211, 120, -9], [243, 185, -9], 22, .24, 5)
  g.leaf(0xe46523, [210, 213, -8], [166, 239, -6], 16, .25, 5)
  return pivot(g, 144, 98, -20)
}

const russet = [0xd2551f, 0xff9d40, 0xff812e, 0xe56023, 0xc5491c, 0x9c3219, 0x772719, 0x642018]
const cream = [0xc3803d, 0xffcf73, 0xffe3a5, 0xfff1c4, 0xfff3d3, 0xffe7b0, 0xf4ba78, 0xab572c]

function ear(g, [x, y, z], [a, b], width, pointed = false) {
  const dx = a - x, dy = b - y, r = width / Math.hypot(dx, dy)
  const profile = pointed
    ? [[-1, 0], [-.81, .39], [-.34, .89], [-.17, 1], [.09, .91], [.86, .34], [1, 0], [.13, -.18]]
    : [[-1, .1], [-.91, .52], [-.64, .82], [-.23, .99], [.25, .99], [.74, .84], [1, .52], [.9, .05], [.12, -.15]]
  const center = [x + dx * .37, y + dy * .37, z]
  const ring = (scale, depth) => profile.map(([u, v]) => [
    center[0] + scale * ((v - .37) * dx + u * dy * r),
    center[1] + scale * ((v - .37) * dy - u * dx * r), z + depth * width
  ])
  const outline = ring(1, 0), lip = ring(.83, .37), inside = ring(.57, .43), well = ring(.39, .2)
  const band = (a, b, ink) => {
    for (let k = 0; k < a.length; k++) {
      const j = (k + 1) % a.length
      g.face(ink, [a[k], a[j], b[j], b[k]], .73, 1.11)
    }
  }
  fan(g, 0x902a18, [center[0], center[1], z - width * .67], outline, .54, 1.27)
  band(outline, lip, pointed ? 0x54211a : 0x993018)
  band(lip, inside, 0xef7427)
  band(inside, well, 0x63231b)
  fan(g, pointed ? 0x552321 : 0xe87842, [center[0], center[1], z + width * .24], well, .59, 1.15)
}

function squirrelHead() {
  const g = craft()
  ear(g, [57, 201, -16], [49, 229], 13)
  ear(g, [82, 202, 15], [100, 236], 14)
  const cheek = [0xe37824, 0xffaa44, 0xf98229, 0xe76d22, 0xffbe56, 0xffe6a6, 0xfff3cb, 0xfacca1]
  const fur = pelt(g, [
    [20, 168, 20, 163, 10, 6], [29, 174, 26, 157, 8, 14, cream],
    [35, 185, 34, 150, 6, 22, cream], [42, 199, 46, 146, 4, 29, cheek],
    [54, 207, 60, 143, 2, 33, cheek], [69, 210, 75, 143, 1, 35, cheek],
    [84, 204, 90, 147, 0, 31, cheek], [99, 193, 103, 153, 0, 23],
    [106, 179, 108, 159, 0, 13], [108, 175, 109, 167, 0, 6]
  ], russet)
  fur(0xffb341, [[2, 2], [3, 1.4, .86], [4, 1.5, .91], [5, 1.5, .56], [5.6, 2.7]])
  fur(0xffe6a3, [[1, 3.3], [2, 3.2, 2], [3, 4, 2], [4, 4.4, 2], [5, 4.8, 2], [6, 4.3, 1.4], [7, 3.7]])
  fur(0xfff4cf, [[1, 4.4], [2, 4.5, 1.7], [3, 5, 1.8], [4, 5.3, 1.6], [5, 5.5, 1.4], [6, 5.1, 1.5], [7, 4.1]], 1.5)
  fur(0x8c351c, [[0, 4], [1, 4, .45], [2, 4.5, .42], [2.4, 4.5, .33], [2.7, 4.22, .25], [2.84, 3.8]], 2.4)
  for (const side of [-1, 1]) {
    const p = (x, y, z) => [x, y, 2 + z * side]
    g.leaf(0xffe6a3, p(64, 153, 27), p(99, 177, 25), 12, 0, 2.8 * side)
    g.leaf(0xfff4d0, p(59, 151, 24), p(106, 167, 19), 10, .1 * side, 3 * side)
    g.leaf(0xbe4019, p(75, 145, 17), p(116, 163, 6), 13, .3 * side, 3 * side)
    const eye = (x, y, d) => p(52 + x - .38 * (d - 31), 184 + y,
      d + .39 * x - .25 * y - .012 * x * x - .016 * y * y)
    let last
    for (const [r, depth, ink] of [[13.4, 28], [13, 32.5, 0x682314], [11.8, 33, 0x96331b],
      [10.6, 33.7, 0xffc46b], [8, 35, 0x461f14]]) {
      const ring = Array.from({ length: 14 }, (_, i) => eye(r * Math.cos(i * TAU / 14), r * Math.sin(i * TAU / 14), depth))
      if (last) for (let i = 0; i < 14; i++) {
        const j = (i + 1) % 14
        g.face(ink, [last[i], last[j], ring[j], ring[i]], .91, 1.13)
      }
      last = ring
    }
    fan(g, 0x231516, eye(0, 0, 36), last)
    g.oval(0xfff9df, eye(-4, 5, 35.7), [3.15, 3.3, 1.28], 7, 4)
    g.oval(0xffca7c, eye(4, -4, 35.9), [1.2, 1.3, .6], 6, 3)
    g.leaf(0x9e3517, p(39, 196, 20), p(66, 200, 25), 3, .06, 3 * side)
    g.rod(0x61241e, p(22, 165, 12), p(12, 163, 22), .74, .25, 5)
    g.rod(0x61241e, p(23, 164, 12), p(15, 157, 22), .74, .25, 5)
  }
  g.oval(0x49231a, [20, 168, 11], [6.3, 4.7, 7.2], 9, 5)
  g.oval(0xffbe7b, [18, 170, 16], [2, 1, 1.4], 6, 3)
  const head = pivot(g, 77, 151, 1)
  head.rotation.y = -.11
  return head
}

function squirrelBody(g) {
  const bib = [0xa3371c, 0xf38831, 0xed6925, 0xdf581c, 0xf9a241, 0xffdd8c, 0xffefc5, 0xfcd883]
  const fur = pelt(g, [
    [65, 156, 52, 130, 1, 21], [78, 165, 56, 111, 0, 29, bib],
    [93, 159, 64, 95, 0, 34, bib], [113, 149, 81, 82, 0, 37, bib],
    [130, 136, 107, 76, 0, 34], [148, 120, 129, 77, 0, 28],
    [153, 103, 144, 88, 0, 17], [156, 100, 151, 91, 0, 8]
  ], russet)
  fur(0xffbc51, [[1, 1.4], [2, 1.2, .91], [3, 1.5, .55], [4, 1.7, .41], [5, 2.8]])
  fur(0xffefc7, [[1, 4.9], [2, 5, 1.4], [3, 5.2, 1.6], [3.65, 6.8]])
  for (const s of [-1, 1]) {
    const thigh = pelt(g, [
      [92, 113, 91, 103, 23 * s, 6], [98, 123, 98, 89, 25 * s, 12],
      [110, 131, 111, 80, 26 * s, 16], [125, 131, 127, 77, 25 * s, 18],
      [137, 124, 140, 83, 21 * s, 14], [146, 112, 146, 96, 17 * s, 8]
    ], russet)
    thigh(0xffb244, [[.4, 3.7], [1, 2.4, 1.9], [2, 1.8, 1.22], [3, 2, .67], [4.3, 3.9]])
    thigh(0x9e3317, [[1.7, 5], [3, 4.9, .55], [4, 3.9, .4], [4.6, 3]])
    pelt(g, [
      [69, 82, 69, 77, 29 * s, 4], [79, 88, 76, 74, 31 * s, 8],
      [100, 89, 93, 74, 35 * s, 9], [116, 91, 113, 75, 35 * s, 9],
      [129, 97, 125, 80, 31 * s, 6]
    ], russet)
    for (let i = 0; i < 3; i++) {
      g.oval(0xde5a1d, [72 + i * 5, 80, s * (31 + i * 3.2)], [5.1, 4.6, 4.5], 7, 4)
    }
  }
}

function acornAndPaws() {
  const g = craft()
  // Acorn axis tilts towards the mouth. Two bands of scales break the
  // cupule's silhouette and frame the little bent stalk.
  const nut = (x, y, z) => [41 + .948 * x - .318 * y, 121 + .318 * x + .948 * y, 8 + z]
  g.oval(0xffae36, nut(0, -1, 0), [13.7, 16.5, 13.7], 11, 7, .32)
  g.rod(0xe5891e, nut(0, -14, 0), nut(0, -20, 0), 6.7, 1.1, 8)
  g.leaf(0xffed88, nut(-8, -13, 7), nut(-7, 4, 12), 4, .12, 2.3)
  g.rod(0x78391b, nut(0, 3, 0), nut(0, 7, 0), 16.7, 17, 12)
  g.oval(0x74351e, nut(0, 8.5, 0), [16.3, 9.2, 16.3], 11, 5, .32)
  for (let i = 0; i < 12; i++) {
    const a = i * TAU / 12
    const cell = (turn, y, r) => nut(Math.cos(a + turn) * r, y, Math.sin(a + turn) * r)
    g.face(0xb4642b, [cell(0, 6, 17.6), cell(-.215, 10, 16.7), cell(0, 14, 13.3), cell(.215, 10, 16.7)], .64, 1.2)
    g.face(0xd28538, [cell(.26, 11, 16.3), cell(.09, 14, 13), cell(.26, 16, 9.6), cell(.44, 14, 13)], .72, 1.23)
  }
  g.rod(0x5e321f, nut(0, 15, 0), nut(1, 20, 0), 2.6, 1.7, 6)
  g.rod(0x6f371e, nut(1, 19, 0), nut(-2, 23, 0), 1.9, 1, 6)
  for (const s of [-1, 1]) {
    const arm = pelt(g, [
      [95, 136, 100, 128, 16 * s, 5], [88, 137, 95, 124, 20 * s, 8], [80, 131, 86, 116, 24 * s, 10],
      [71, 126, 73, 111, 26 * s, 9], [57, 124, 59, 110, 24 * s, 8],
      [49, 122, 48, 110, 8 + 14 * s, 6]
    ], russet)
    arm(0xffaa3c, [[.4, 3], [1, 2.4, .85], [2, 2.6, 1.1], [3, 3.6]])
    for (let i = 0; i < 3; i++) {
      g.oval(i === 0 ? 0xef7b21 : 0xc44a1b, [48 + i * 1.6, 119 - i * 3.7, 8 + 15 * s], [5, 2.7, 4.5], 7, 4, .12)
    }
  }
  return pivot(g, 85, 125, 1)
}

function squirrel() {
  const g = craft()
  stump(g)
  squirrelBody(g)
  const head = squirrelHead(), tail = plume(), paws = acornAndPaws()
  const root = model(247, 256, g.mesh(), tail, head, paws)
  // The first visit and a return both start in the same relaxed pose.
  // The acorn lifts, three small nibbles, then the curl settles behind it.
  root.userData.duration = 4.05
  root.userData.animate = seconds => {
    const t = (seconds - 2.5) / 1.55
    const lift = smooth(t, .08, .26) - smooth(t, .6, .81)
    const bite = lift * (.5 - .5 * Math.cos(TAU * (t - .2) / .15))
    const proud = smooth(t, .66, .805) - smooth(t, .805, .99)
    const flick = smooth(t, .15, .302) - smooth(t, .302, .505)
      + .71 * (smooth(t, .53, .647) - smooth(t, .647, .842))
    head.rotation.z = .093 * lift + .047 * bite - .058 * proud
    paws.rotation.z = -.154 * lift + .017 * bite
    tail.rotation.z = .165 * flick
    tail.rotation.x = .065 * flick
  }
  root.userData.animate(0)
  return root
}

// Ridges in the bark persist from one section to the next, with an
// irregular flare at the roots. Saw cuts have their own inset heartwood.
const cedarBark = [0x924422, 0xc46a32, 0x9e5128, 0x7b371f, 0xb75e30, 0x813a24, 0x693121]
function timber(g, section, profile, count = 22) {
  const rows = profile.map(([t, r, , roughness = 1]) => Array.from({ length: count }, (_, i) => {
    const angle = i * TAU / count
    const v = r + roughness * (2.5 * Math.sin(i * 24.1) + 1.3 * Math.cos(i * 11.9))
    return section(t, v * Math.cos(angle), v * Math.sin(angle))
  }))
  for (let k = 1; k < rows.length; k++) {
    const [, , ink, , low = 1, high = low] = profile[k]
    for (let i = 0; i < count; i++) {
      const j = (i + 1) % count
      g.face(ink || cedarBark[i % cedarBark.length], [rows[k - 1][i], rows[k - 1][j], rows[k][j], rows[k][i]], low, high)
    }
  }
  fan(g, 0x61301f, section(profile[0][0], 0, 0), rows[0], .65)
  fan(g, 0xb66834, section(profile.at(-1)[0], 0, 0), rows.at(-1))
  return rows
}

function mushroom(g, x, y, z, r, spotted = false) {
  g.turn('y', x, y, z, [
    [-.15 * r, .38 * r], [.24 * r, .36 * r, 0xf4cd89], [.71 * r, .22 * r, 0xffe6a4],
    [.65 * r, .85 * r, 0xbf833f], [.73 * r, r, 0xffdfa0], [.83 * r, .94 * r, 0xff9f46],
    [1.28 * r, .55 * r, spotted ? 0xe9451c : 0xef7734], [1.43 * r, .25 * r, 0xff8f31],
    [1.43 * r, 0, 0xffb445]
  ], 9)
  if (!spotted) return
  for (let i = 0; i < 7; i++) {
    const a = (i + .5) * Math.PI / 7, v = i % 2 ? 1.16 : .96
    const patch = (angle, h) => {
      const d = (1.705 - .85 * h) * r
      return [x + Math.cos(a + angle) * d, y + h * r, z + Math.sin(a + angle) * d]
    }
    g.face(0xfff1c4, [patch(-.13, v), patch(-.08, v + .084), patch(.09, v + .08), patch(.15, v), patch(.05, v - .085), patch(-.07, v - .083)])
  }
}

function tuft(g, [x, y, z], size, turn = 0) {
  const greens = [0x315e38, 0x698b2e, 0x97b331, 0x4c7d36, 0xc5c947, 0x28583e]
  for (let i = 0; i < greens.length; i++) {
    const a = i * 2.4 + turn
    const h = size * (.38 + (i % 3) * .27)
    g.leaf(greens[i], [x, y, z], [x + Math.cos(a) * size, y + h, z + Math.sin(a) * size * .64],
      size * .45, .45 * Math.sin(a), .13 * size)
  }
}

function fern(g, [x, y, z], dx, dy, dz, bend, n = 8) {
  const point = t => [x + dx * t + bend * t * (t - 1), y + dy * t + 14 * t * (1 - t), z + dz * t]
  const length = Math.hypot(dx, dy, dz)
  const step = 1 / (n + 1)
  for (let i = 0; i < 3; i++) g.rod(0x9fb23d, point(i / 3), point((i + 1) / 3), 1.4 - i * .36, 1 - i * .36, 5)
  for (let i = 1; i <= n; i++) {
    const t = step * i
    const len = length * (.11 + .088 * Math.sin(t * Math.PI)) * (1 - .42 * t)
    for (const s of [-1, 1]) {
      const from = point(t - s * step * .12)
      const [a, b, c] = point(t + .13)
      const tx = dx + bend * (2 * t - 1), ty = dy + 14 * (1 - 2 * t)
      g.leaf(s === -1 ? 0x57872b : 0xa4b939, from,
        [a + s * ty * len / length, b - s * tx * len / length, c + s * len * .38],
        length * .093, s * .24, length * .034)
    }
  }
}

function stump(g) {
  const rows = timber(g, (y, u, v) => [119 + u + Math.sin(y * .08), y, .74 * v - 5], [
    [-12, 77, 0, 2.6], [7, 73, 0, 2.2, .49, .72], [28, 66, 0, 1.5, .72, .92],
    [56, 62, 0, 1, .92, .95], [67, 64, 0, .99, .97, .49], [71, 68, 0x692e1b, .72],
    [76, 68, 0x9a522c, .65], [78, 65, 0xe49043, .6], [78, 58, 0xffd183, .5],
    [78, 55, 0xbf6a35, .46], [78, 41, 0xf6b35a, .5], [78, 38, 0xd07a39, .3],
    [78, 24, 0xf7bb66, .4], [78, 21, 0xd7853c, .35], [78, 9, 0xffc06a, .2]
  ])
  for (let i = 0; i < 12; i++) {
    const at = (k, t) => rows[k][i].map((v, j) => v + t * (rows[k][i + 1][j] - v) * .33 + (j === 2 ? .7 : 0))
    strip(g, i % 3 === 1 ? 0xd97b3c : 0x632d1e, [
      [at(0, 1)], [at(1, .02), at(1, .79)], [at(2, .08), at(2, .57)], [at(3, .4), at(3, .92)], [at(4, .1)]
    ])
  }
  const cut = (y, x, d) => {
    const r = 68 - (y - 23) * .18
    return [x - 9, y, .74 * Math.sqrt(r * r - (x - 128) ** 2) - 3.5 + d]
  }
  grain(g, cut, 0x74301c, 1, [[16, 160], [28, 149, 18], [39, 150, 10], [52, 155]])
  grain(g, cut, 0xde8840, 1.5, [[18, 158], [28, 150, 15], [37, 151, 10], [48, 155]])
  grain(g, cut, 0x682a19, 2, [[22, 158], [28, 153, 9], [36, 153, 5], [42, 155]])
  g.oval(0x4c782b, [67, 72, 24], [19, 5.6, 9], 8, 4, -.07)
  g.leaf(0x86a133, [53, 76, 18], [62, 57, 27], 12, .34, 3)
  g.leaf(0x779635, [66, 74, 24], [74, 62, 35], 9, -.16, 2)
  mushroom(g, 54, 1, 29, 21.5, true)
  mushroom(g, 28, -.8, 39, 15.6, true)
  tuft(g, [63, -3, 43], 22)
  tuft(g, [194, -6, 18], 25, -1.03)
  fern(g, [192, -1, 13], 19, 58, -6, 16)
}

function fallenTrunk(g) {
  // The angled cut exposes the rings to the path. The long, near side
  // carries the split grain and two shelves of bracket fungus.
  const log = (t, u, v) => [t - .63 * u, 43 + .02 * (t - 200) + v, .14 * (t - 200) + u]
  timber(g, log, [
    [49, 42, 0, 1.21], [71, 46, 0, 1.13, .75, .98], [104, 45, 0, 1.5, .98, .74],
    [174, 47, 0, 1.21, .74, .96], [244, 45, 0, 1.1, .96, .83], [291, 47, 0, 1.4, .83, 1],
    [332, 46, 0, 1.16, 1, .68], [337, 46, 0x7d341f, .85], [340, 42, 0xae5528, .68],
    [340, 37, 0xffce77, .63], [340, 34, 0xaf562a, .7], [340, 28, 0xf8ae5c, .65],
    [340, 25, 0xda7a3b, .45], [340, 18, 0xfbc06b, .55], [340, 15, 0x9d4926, .5],
    [340, 10, 0xf2a351, .44], [340, 8, 0x9b4827, .38]
  ], 24)
  const end = (u, v, t) => log(t, u, v)
  grain(g, end, 0x672c18, 341, [[-6, -3], [11, 2, 3], [21, -2, 4], [29, 5, 4], [43, 1, 4]])
  grain(g, end, 0x7c341d, 341.2, [[-14, 39, 4], [-13, 30, 2], [-4, 18]])
  grain(g, end, 0x873716, 341, [[-31, -26, 5], [-20, -19, 2], [-17, -12]])
  const bark = (t, y, d) => log(t, Math.sqrt(49 * 49 - y * y) + d, y)
  const line = (ink, path, d = 0) => grain(g, bark, ink, d, path)
  line(0x642819, [[82, -10], [137, -12, 6], [175, -8, 4], [198, -9, 2], [224, -3]])
  line(0xd27034, [[118, -13], [162, -14, 4], [183, -12, 2], [203, -11]])
  line(0x84351c, [[127, 6], [161, 6, 3], [194, 5, 4], [230, 11, 6], [280, 7, 7], [329, 9]])
  line(0xdc883d, [[162, 7], [187, 11, 2], [221, 15, 4], [273, 14, 3], [317, 18]])
  line(0x6f301b, [[197, 22], [228, 24, 3], [264, 20, 5], [318, 25, 4], [334, 22]])
  line(0x6b281b, [[163, -16], [202, -8, 6], [226, -4, 10], [248, -7, 8], [280, -6, 5], [331, -3]], .6)
  line(0xf09c52, [[166, -16], [199, -11, 4], [226, 0, 5], [250, -6, 4], [283, -8, 4], [326, -6]], 1.1)
  line(0x5d2518, [[153, -19], [195, -19, 5], [224, -24, 6], [240, -21, 6], [271, -14, 6], [317, -12]], 1)
  line(0xc46a2e, [[154, -16], [198, -17, 4], [227, -22, 4], [260, -16, 4], [298, -11]], 1.7)
  line(0xe59247, [[200, -13], [224, -18, 17], [243, -12, 11], [265, -11]], 2)
  line(0x7a321b, [[214, -10], [225, -15, 12], [235, -10, 5], [241, -9]], 2.8)
  line(0xe68a40, [[156, -29], [181, -26, 4], [218, -30, 2], [255, -25, 4], [310, -22]], .9)
  line(0x6c311e, [[171, -34], [225, -36, 7], [268, -32, 5], [297, -27, 4], [323, -26]])
  for (const [x, y, z, r] of [[92, 56, 37, 21], [69, 42, 32, 13]]) {
    g.turn('y', x, y, z, [
      [-4, 0], [-4, .7 * r, 0x9b4922], [-1, r, 0xffb243], [1, r, 0xffe38c],
      [4, r * .8, 0xdb6926], [7, r * .61, 0xffb445], [8, 0, 0xffcc60]
    ], 11)
  }
}

function moss(g) {
  const coat = [0x98b634, 0x9fbe3c, 0x81a02c, 0x588529, 0x386429, 0x224d2b]
  const edge = pelt(g, [
    [20, 54, 20, 39, -19, 12], [46, 77, 43, 54, -11, 33],
    [63, 87, 62, 50, -10, 41], [88, 103, 84, 67, -7, 43],
    [112, 93, 111, 61, -3, 48], [135, 100, 129, 58, 3, 48],
    [154, 99, 151, 35, 4, 50], [178, 103, 173, 56, 9, 48],
    [206, 86, 200, 65, 11, 41], [234, 92, 228, 76, 14, 34],
    [256, 99, 252, 71, 15, 39], [290, 102, 286, 68, 17, 41],
    [314, 98, 308, 79, 19, 30], [333, 88, 331, 83, 20, 12]
  ], coat)
  edge(0xc6ce54, [[1, 2], [2, 1.3, .89], [3, 1.4, .63], [4, 1.7]])
  edge(0xb3c640, [[4, 2.1], [5, 1.5, 1.1], [6, 1.5, .93], [7, 1.7, .64], [8, 2.4]])
  edge(0x99b835, [[7, 3.1], [8, 2.8, .62], [9, 2.1, .59], [10, 2.4, 1], [11, 2]])
  g.leaf(0x508529, [126, 84, 36], [149, 35, 49], 28, -.21, 5)
  g.leaf(0x37682c, [165, 80, 40], [154, 43, 53], 21, .24, 4)
  for (const [x, y, z, r] of [[69, 84, 24, 8], [178, 92, 20, 7], [192, 90, 23, 5], [293, 85, 30, 12]]) {
    tuft(g, [x, y, z], r)
  }
}

function trillium(g) {
  const base = [390, -4, 21], eye = [390, 52, 40]
  g.rod(0x53732d, base, eye, 3, 2)
  for (const [to, ink] of [[[339, 30, 50], 0x235941], [[441, 49, 10], 0x3b763e],
    [[364, 72, 0], 0x4c8b43], [[405, 78, 8], 0x397443], [[430, 18, 51], 0x9fba39], [[355, 11, 50], 0x94b832]]) {
    g.leaf(ink, base, to, 25, .28, 10)
  }
  for (let i = 0; i < 3; i++) {
    const angle = i * TAU / 3 + .19
    const petal = (s, u, d) => [eye[0] + s * Math.cos(angle) - u * Math.sin(angle),
      eye[1] + s * Math.sin(angle) + u * Math.cos(angle), eye[2] + d]
    const rim = [[1, 0, 0], [9, 9, 4], [18, 9, 6], [27, 3, 4], [29, 0, 1], [21, -8, 2], [13, -10, 3]]
    fan(g, 0xfff6d8, petal(12, 0, 7), rim.map(p => petal(...p)), .82, 1.3)
  }
  g.oval(0xffb224, [390, 52, 46], [6.8, 6.8, 5.8], 9, 5)
  for (let i = 0; i < 6; i++) {
    const a = TAU * i / 6
    g.rod(0xffde54, eye, [390 + Math.cos(a) * 8, 52 + Math.sin(a) * 8, 51], 1, 1.9, 5)
  }
}

function cedar() {
  const g = craft()
  fallenTrunk(g)
  moss(g)
  fern(g, [118, 91, -2], -79, 44, -17, -34, 8)
  fern(g, [119, 91, 1], 86, 59, -8, 49, 10)
  fern(g, [119, 91, 3], 56, 24, 24, 25, 7)
  const curl = [[122, 91, 0], [120, 115, 5], [115, 129, 9], [105, 134, 10],
    [96, 132, 10], [90, 124, 10], [93, 116, 12], [101, 114, 13], [104, 119, 13], [100, 123, 13]]
  for (let i = 1; i < curl.length; i++) g.rod(0x9db830, curl[i - 1], curl[i], 4.1, 3.8, 6)
  tuft(g, [122, 91, 5], 32, .45)
  tuft(g, [283, 92, 12], 35, -.17)
  for (const [x, z, r] of [[39, 13, 34], [76, 39, 27], [133, 45, 29], [186, 41, 17], [202, 40, 13],
    [275, 53, 29], [350, 60, 21], [424, 12, 30]]) {
    tuft(g, [x, -3, z], r, x * .07)
  }
  g.oval(0x877c60, [49, 5, 40], [22, 10, 15], 8, 4, -.26)
  g.oval(0x736348, [68, 1, 48], [10, 6, 9], 7, 3, .09)
  g.oval(0x695f4b, [232, 3, 47], [16, 9, 12], 7, 3, .12)
  g.oval(0x938261, [366, 1, 55], [12, 7, 11], 7, 4, -.08)
  for (const [x, z, r] of [[35, 24, 26], [118, 51, 22], [271, 58, 23], [339, 58, 19]]) {
    g.leaf(0x215539, [x, 1, z], [x + r, 1.31 * r, z + 7], r * .71, .12, r * .32)
    g.leaf(0x387f52, [x, 1, z], [x - r, r, z + 8], r * .66, -.32, r * .32)
  }
  trillium(g)
  return model(464, 168, g.mesh())
}

function foxBrush(g) {
  // A white-tipped brush rests on the ground before turning up behind
  // the haunches. The separate pointed folds break up its colour boundary.
  const tip = [0xf8c680, 0xffdf93, 0xffefba, 0xfff5d1, 0xffe6b4, 0xffd694, 0xeab26f, 0xc5834a]
  const tail = pelt(g, [
    [125, 40, 129, 4, -22, 14], [152, 43, 159, 5, -21, 21],
    [172, 54, 192, 12, -20, 26], [185, 71, 222, 27, -17, 32],
    [193, 96, 242, 53, -14, 33], [206, 113, 248, 79, -12, 31],
    [214, 126, 248, 107, -10, 26, tip], [221, 141, 240, 133, -8, 16, tip],
    [224, 154, 228, 151, -7, 3, tip]
  ], russet, [[5, [-.74, -.33, .17, -.35, -.87, -.31, .24, -.68, .22]]])
  tail(0xffb74a, [[1, 2], [2, 1.5, 1.14], [3, 2, 1.3], [4, 3.2]])
  tail(0xae391d, [[1.4, 5.8], [2, 5.3, .57], [3, 5.1, .61], [4, 5.3, .71], [4.9, 5.9]])
  tail(0xfff8d9, [[5, 3], [6, 2.3, 1.25], [7, 2.6, .55], [7.8, 3]], 1.5)
  for (const s of [-1, 1]) {
    g.leaf(0xffe5ab, [224, 149, -7], [185, 84, -13 + 13 * s], 20, .12, 10 * s)
  }
}

function foxBody(g) {
  const coat = [0xb7431b, 0xf27a2c, 0xff9434, 0xe56422, 0xc24b1d, 0xad371a, 0x892b19, 0x6c2218]
  const back = pelt(g, [
    [80, 129, 52, 90, 0, 15], [98, 130, 68, 49, 0, 27],
    [118, 114, 83, 22, 0, 37], [143, 99, 101, 9, -1, 39],
    [162, 80, 132, 5, -2, 40], [177, 59, 161, 13, -3, 31], [181, 47, 173, 23, -4, 17]
  ], coat)
  back(0xffbd45, [[.4, 1], [1, 1, .7], [2, 1.1, .89], [3, 1.35, .54], [4.4, 2]])
  back(0xff9633, [[1.3, 2], [2, 2.4, .41], [3, 2.4, .72], [4, 2.2]])
  back(0x84301a, [[.7, 4.6], [1, 4.7, .6], [2, 4.2, .48], [3, 3.8]])
  for (const s of [-1, 1]) {
    const z = s * 25
    const leg = [0x401d1b, 0x52261e, 0x46211d, 0x2d1e1e, 0x281b1a, 0x25181a, 0x1e1718, 0x251916]
    // Stagger the forefeet so both stockings read in profile.
    const x = 79 + 16 * s
    pelt(g, [
      [x - 14, 105, x + 19, 95, z * .62, 13],
      [x - 14, 72, x + 15, 64, z, 16, coat],
      [x - 10, 48, x + 11, 44, z, 12, coat],
      [x - 9, 29, x + 9, 33, z, 10],
      [x - 10, 6, x + 10, 5, z, 10],
      [x - 9, -5, x + 8, -5, z, 9]
    ], leg)
    g.oval(0x34211d, [x - 6, 4, z], [16.3, 9, 12], 10, 5)
    for (let i = -1; i <= 1; i++) g.oval(0x35211d, [x - 17, 3, z + i * 6], [6.7, 5.1, 4], 7, 4)
    const thigh = pelt(g, [
      [116, 59, 115, 39, z, 9], [122, 71, 121, 24, z, 15],
      [141, 80, 142, 9, z, 22], [157, 77, 157, 10, z * .96, 20],
      [174, 65, 172, 19, z * .78, 16], [182, 52, 180, 34, z * .54, 9]
    ], russet)
    thigh(0xffac44, [[.6, 4.5], [1, 2.7, 1.9], [2, 1.6, 1.3], [3, 1.5, .84], [4.3, 2.4]])
    thigh(0xa7351b, [[.8, 5.1], [2, 5, .45], [3, 4.6, .62], [4, 3.9, .33], [4.7, 3]])
    pelt(g, [
      [122, 9, 121, 1, z, 8], [132, 17, 133, 0, z * 1.1, 11],
      [150, 20, 149, 5, z * 1.1, 13], [161, 29, 159, 14, z * 1.1, 10]
    ], coat)
  }
  // The ruff sits over the dark stockings in overlapping cream points.
  pelt(g, [
    [51, 107, 50, 86, 0, 18], [67, 109, 55, 67, 1, 26, cream],
    [91, 115, 69, 51, 1, 32, cream], [112, 109, 86, 46, 1, 33, cream],
    [116, 98, 100, 62, 1, 26]
  ], coat)
  for (const s of [-1, 1]) {
    g.leaf(0xfff2c6, [57, 105, 17 * s], [62, 53, 18 * s], 24, 0, 11 * s)
    g.leaf(0xffedbc, [72, 98, 22 * s], [84, 39, 34 * s], 31, -.16, 14 * s)
    g.leaf(0xf6c982, [100, 100, 23 * s], [91, 49, 35 * s], 19, .16, 11 * s)
  }
}

function foxHead(g) {
  ear(g, [57, 151, -15], [44, 181], 17, true)
  ear(g, [87, 150, 17], [104, 191], 19, true)
  const cheek = [0xb8451b, 0xf8892d, 0xf8872c, 0xe45c20, 0xffbf55, 0xffeab6, 0xffedc2, 0xd5914f]
  const fur = pelt(g, [
    [11, 121, 12, 115, 7, 5], [22, 126, 22, 109, 7, 11, cream],
    [34, 136, 35, 104, 6, 17, cheek], [47, 151, 46, 100, 4, 24, cheek],
    [66, 160, 63, 97, 2, 30, cheek], [84, 155, 84, 101, 1, 33, cheek],
    [101, 145, 104, 111, 0, 28], [113, 131, 116, 117, -1, 15]
  ], russet)
  fur(0xffb942, [[1, 2], [2, 1.3, 1.2], [3, 1, .8], [4, 1.4, .94], [5, 2.8]])
  fur(0xffefbc, [[.25, 3.9], [1, 2.9, 3.2], [2, 3, 3.3], [3, 3.6, 3.1], [4, 4.2, 2.3], [5, 4.2, 2.1], [6, 3.3]], 1.9)
  fur(0x562720, [[.15, 4], [1, 4.6, .58], [2, 4.9, .35], [2.8, 4.8]], 2.9)
  for (const s of [-1, 1]) {
    const p = (x, y, d) => [x, y, 3 + s * d]
    g.leaf(0xa33416, p(80, 138, 18), p(125, 115, 5), 33, -.12, 8 * s)
    g.leaf(0xf7c580, p(53, 104, 16), p(118, 115, 16), 22, .1, 16 * s)
    g.leaf(0xfff1ce, p(47, 106, 13), p(106, 131, 26), 23, .1, 18 * s)
    const eye = (x, y, z) => p(x, y, z + .36 * (x - 48) - .22 * (y - 133) - .013 * (x - 48) ** 2)
    const outline = [[36, 131], [42, 136], [48, 138], [58, 138], [54, 131], [49, 127], [42, 128]]
    fan(g, 0x59211a, eye(47, 133, 27), outline.map(([x, y]) => eye(x, y, 23.7)))
    g.oval(0x281819, eye(47, 133, 25), [6.5, 4.6, 3.4], 9, 5, .16)
    g.oval(0xfff8d9, eye(44.5, 134.6, 29), [2.3, 1.78, 1.22], 7, 4)
    g.leaf(0x682518, eye(34, 130, 22), eye(60, 138, 23), 4.2, .14, 3 * s)
    for (const [x, y, z] of [[24, 118, 14], [28, 116, 16], [31, 119, 18]]) {
      g.oval(0x79381d, p(x, y, z), [1.2, 1, 1.1], 5, 3)
    }
  }
  g.oval(0x35201d, [12, 120, 7], [6.6, 5.1, 7.7], 9, 5)
  g.oval(0xa17252, [10, 122, 13], [2.9, 1.4, 1.7], 6, 3)
}

function fox() {
  const g = craft()
  foxBrush(g)
  foxBody(g)
  foxHead(g)
  tuft(g, [32, -4, 4], 27, .7)
  tuft(g, [166, -4, -24], 33, -.2)
  mushroom(g, 21, -2, 22, 21)
  mushroom(g, 38, -2, 36, 12)
  g.leaf(0x98b639, [26, 0, 40], [2, 12, 46], 11, -.28, 1)
  g.leaf(0x628737, [26, -3, 38], [51, 14, 41], 14, .48, 4)
  g.leaf(0x88a932, [165, -1, -17], [230, 11, 4], 13, -.25, 4)
  return model(254, 205, g.mesh())
}

export function create(name) {
  if (name === 'trail') return trail()
  if (name === 'squirrel') return squirrel()
  if (name === 'cedar') return cedar()
  if (name === 'fox') return fox()
}
