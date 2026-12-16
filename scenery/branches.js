import { TAU } from '../route.js'
import { craft } from './craft.js'

// Build the curves in the original 464-wide frame, with depth toward the eye.
// The parent places the bough at the screen edge and mirrors the fir.
const frameWidth = 464
const wood = [0x321d24, 0x542c26, 0x80422b, 0xa35c35, 0xd59450]
const night = [0x101329, 0x262036, 0x4e3244, 0x885652, 0xd79967]
const { sin, cos, hypot } = Math

function between(a, b, t) {
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]
}

// Sweep one continuous, tapered tube. Each station is [x, y, z, radius].
// The long bark facets turn from a narrow sunlit rim to a dark underside.
function limb(face, path, inks = wood) {
  const count = path[0][3] > 12 ? 12 : path[0][3] > 4 ? 8 : 5
  let last
  for (let i = 0; i < path.length; i++) {
    const [x, y, z, r] = path[i]
    const a = path[Math.max(0, i - 1)], b = path[Math.min(path.length - 1, i + 1)]
    const edge = x === 0 || x === frameWidth
    const dx = b[0] - a[0], dy = edge ? 0 : b[1] - a[1], dz = edge ? 0 : b[2] - a[2]
    const length = hypot(dx, dy), span = hypot(length, dz)
    const u = dx / length, v = dy / length
    const up = count === 12 ? .8 * Math.sign(dx) + .2 * u : u - .25 * v
    const ring = []
    for (let j = 0; j < count; j++) {
      const angle = TAU * j / count
      const side = cos(angle), lean = sin(angle) * dz / span
      ring.push([x + r * (v * side - u * lean), y - r * (u * side + v * lean), z + Math.min(r, 36) * sin(angle) * length / span])
    }
    if (!last || i === path.length - 1) face(inks[1], ring)
    if (last) for (let j = 0; j < count; j++) {
      const k = (j + 1) % count, angle = TAU * (j + .5) / count
      const sun = up * cos(angle) + .22 * sin(angle)
      const ink = inks[sun > .954 ? 4 : sun > .65 ? 3 : sun > .09 ? 2 : sun > -.49 ? 1 : 0]
      face(ink, [last[j], last[k], ring[k], ring[j]], .95, 1.07)
    }
    if (last && count === 12) grain(face, inks, last, ring, i)
    last = ring
  }
}

// Two strips of exposed sapwood follow the bend of the thicker limbs.
function grain(face, inks, last, ring, i) {
  for (const band of [1, 3]) {
    const streak = (row, n, side) => {
      const t = .44 + .23 * sin(n * .94 + band) + side * (.084 + .054 * sin(n * 1.52))
      const p = between(row[band], row[band + 1], t)
      p[2] += .43
      return p
    }
    const moonlit = band === 1 ? 0x453041 : 0xae7155
    const sunny = band === 1 ? 0xe19a51 : 0x693526
    face(inks === night ? moonlit : sunny, [
      streak(last, i - 1, -1), streak(last, i - 1, 1), streak(ring, i, 1), streak(ring, i, -1)
    ], .87, 1.03)
  }
}

// A raised, tapered vein or streak of light on a fold.
function line(face, ink, a, b, size, end = 0) {
  const x = b[0] - a[0], y = b[1] - a[1], length = hypot(x, y)
  const offset = (p, d) => [p[0] - y * d / length, p[1] + x * d / length, p[2] + .35]
  const points = [offset(a, -size / 2), offset(a, size / 2), offset(b, end / 2)]
  if (end) points.push(offset(b, -end / 2))
  face(ink, points, .78, 1.12)
}

function cherryLeaf(face, from, tip, breadth, ink, twist) {
  const dx = tip[0] - from[0], dy = tip[1] - from[1], length = hypot(dx, dy)
  const at = (t, across, lift) => {
    const [x, y, z] = between(from, tip, t)
    const offset = across + .12 * breadth * sin(t * Math.PI)
    return [x - dy * offset / length, y + dx * offset / length, z + lift + twist * across]
  }
  const ridge = at(.47, 0, 7)
  for (const s of [-1, 1]) {
    const edge = [[.16, .28], [.35, .46], [.42, .41], [.55, .48], [.73, .33], [.76, .26], [.86, .21]]
      .map(([t, w]) => at(t, s * breadth * w * 1.09, 1.5))
    const points = [from, ...edge, tip]
    const tint = s * dx < 0 ? 1.16 : .67
    for (let i = 1; i < points.length; i++) {
      face(ink, [points[i - 1], ridge, points[i]], tint * .91, tint * 1.17)
    }
    line(face, 0xc9ce65, between(from, ridge, .66), edge[3], 1)
  }
  line(face, 0xe4d86b, from, ridge, 1.8, 1.1)
  line(face, 0xd7dd69, ridge, tip, 1.1)
}

function bud(face, from, tip, r) {
  const dx = tip[0] - from[0], dy = tip[1] - from[1], len = hypot(dx, dy)
  const ring = (t, width) => Array.from({ length: 7 }, (_, i) => {
    const [x, y, z] = between(from, tip, t), a = TAU * i / 7
    return [x - width * dy / len * cos(a), y + width * dx / len * cos(a), z + width * sin(a)]
  })
  const base = ring(.32, r * .76), rim = ring(.73, r)
  for (let i = 0; i < 7; i++) {
    const j = (i + 1) % 7
    face(0x913c39, [from, base[i], base[j]])
    face(i % 2 ? 0xf47f92 : 0xd55270, [base[i], base[j], rim[j], rim[i]], .66, 1.28)
    face(i % 2 ? 0xffeed6 : 0xffb9b6, [rim[i], rim[j], tip], .8, 1.06)
  }
}

// Five dished petals. Split each lip into two lobes, then bring the
// filaments up through the heart so the pollen sits clear of the folds.
function blossom(face, x, y, z, r, rotation, tilt) {
  const point = (u, v, w) => [x + r * u, y + r * (v * cos(tilt) - w * sin(tilt)), z + r * (v * sin(tilt) + w * cos(tilt))]
  const heart = [x, y, z]
  for (let i = 0; i < 5; i++) {
    const a = rotation + i * TAU / 5, c = cos(a), s = sin(a)
    const petal = (t, side, h) => point(c * t - s * side, s * t + c * side, h)
    const crease = petal(.42, 0, .042)
    const notch = petal(.92, 0, .13)
    const ink = s < -.36 ? 0xfff3db : s < .12 ? 0xffddd0 : 0xffb8b5
    for (const side of [-1, 1]) {
      const base = petal(.29, .22 * side, .08)
      const shoulder = petal(.61, .439 * side, .18)
      const lip = petal(.84, .388 * side, .205)
      const edge = petal(.96, .293 * side, .216)
      const tip = petal(1.03, .12 * side, .2)
      const k = side === 1 ? 1.04 : .88
      face(0xe76b81, [heart, base, crease], .77, 1.26)
      face(ink, [base, crease, shoulder], k * .74, k)
      face(ink, [crease, shoulder, lip, edge, tip], k * .92, k * 1.18)
      face(ink, [crease, tip, notch], k * .98, k * 1.13)
      face(0xf7939e, [base, between(base, crease, .42), between(shoulder, crease, .51)], .8, 1.38)
    }
  }
  const n = r > 30 ? 10 : 7
  for (let i = 0; i < n; i++) {
    const a = rotation + i * TAU / n, length = i % 2 ? .29 : .377
    const tip = point(cos(a) * length, sin(a) * length, .28)
    line(face, i % 2 ? 0xffaf40 : 0xffda6f, point(0, 0, .07), tip, r * .041, r * .023)
    const [u, v, w] = tip, d = r * .047
    const left = [u - d, v, w], right = [u + d, v, w]
    const up = [u, v - d, w], down = [u, v + d, w], peak = [u, v, w + d]
    face(0xfff6a8, [left, up, peak])
    face(0xffdf55, [up, right, peak])
    face(0xf4ae22, [right, down, peak])
    face(0xffc638, [down, left, peak])
    const rim = t => point(.115 * cos(t), .115 * sin(t), .14)
    face(0xffb727, [rim(a), rim(a + TAU / n), point(0, 0, .24)], .84, 1.65)
  }
}

function cherry(face) {
  limb(face, [[0, 48, -11, 22], [28, 55, -10, 18], [63, 60, -8, 16], [99, 78, -8, 15],
    [145, 107, -10, 12], [178, 117, -7, 10], [217, 133, -4, 9], [256, 162, -6, 7],
    [298, 174, -8, 6], [338, 190, -4, 5], [370, 211, 0, 4], [400, 235, 1, 3.4], [451, 280, -4, 1.3]])
  for (const path of [
    [[12, 54, -9, 10], [36, 104, -9, 8], [43, 162, -7, 5], [60, 192, -4, 5], [63, 230, -6, 4], [84, 270, -5, 3], [87, 332, -4, 1.4]],
    [[60, 191, -4, 4], [82, 204, -10, 3], [111, 207, -13, 2.8], [158, 229, -8, 1.6]],
    [[63, 228, -6, 2], [34, 252, 3, .9]],
    [[70, 247, -5, 3.5], [109, 283, -5, 3], [115, 314, 0, 2], [111, 350, 3, 1.7]],
    [[109, 283, -5, 2.8], [140, 294, 2, 2], [183, 283, 4, 1.4]],
    [[99, 77, -8, 5], [109, 107, 1, 4.2], [101, 148, 3, 2.3]],
    [[136, 102, -10, 4], [154, 76, -6, 2.9], [156, 49, 1, 1.6]],
    [[149, 109, -10, 6], [186, 95, -12, 5], [219, 86, -10, 4], [268, 89, -7, 3.7], [320, 105, -6, 3.2], [356, 107, -2, 2.5], [406, 90, 3, 1.5]],
    [[259, 88, -8, 2.3], [266, 65, -7, 1.6], [258, 41, -4, 1.2]],
    [[353, 107, -2, 2.4], [375, 110, 2, 1.8], [401, 102, 4, .8]],
    [[355, 107, -2, 2.2], [383, 132, 3, 1.5]],
    [[254, 160, -6, 4.4], [271, 194, -8, 3.5], [270, 224, -7, 2.6], [278, 254, -4, 1.9], [277, 283, 3, 1.2]],
    [[325, 185, -5, 3.4], [352, 184, -12, 3], [393, 174, -14, 2.4], [427, 178, -8, 1.8], [446, 185, -3, 1.1]],
    [[110, 87, -9, 5], [109, 91, 10, 3]],
    [[168, 114, -7, 4], [174, 123, 8, 2.8]],
    [[268, 89, -7, 3.6], [278, 84, 10, 2.2]],
    [[320, 105, -6, 2.7], [331, 107, 4, 1.9]],
    [[324, 185, -5, 4], [329, 197, 12, 2.8]],
    [[370, 211, 0, 3], [379, 200, 5, 2.4]],
    [[378, 257, 4, 2.8], [390, 253, 13, 2]],
    [[75, 255, -5, 4], [77, 263, 12, 2.5]],
    [[135, 292, 1, 2.6], [139, 295, 8, 1.8]],
    [[398, 233, 1, 3], [378, 257, 4, 2.5], [357, 306, 1, 1.7]]
  ]) limb(face, path)

  const jade = 0x397449, grass = 0x70923f, lime = 0xb7b642
  for (const [a, b, size, ink, twist] of [
    [[61, 59, -11], [32, 6, -21], 25, lime, -.25], [[71, 65, -11], [123, 21, -19], 26, jade, .31],
    [[111, 104, -6], [62, 158, -4], 29, grass, -.46], [[43, 162, -8], [17, 107, 8], 20, jade, -.16],
    [[43, 162, -7], [6, 222, 9], 24, grass, .51], [[95, 205, -10], [151, 182, 5], 24, lime, -.38],
    [[78, 260, -3], [120, 221, -8], 23, jade, .3], [[72, 266, -1], [51, 344, -9], 31, grass, -.35],
    [[134, 293, 0], [186, 342, 9], 23, grass, .5], [[163, 108, -9], [179, 60, -18], 20, lime, -.41],
    [[154, 111, -7], [186, 198, -14], 33, grass, .35], [[207, 89, -9], [222, 27, -2], 26, jade, -.4],
    [[269, 89, -6], [312, 30, -15], 22, grass, .2], [[331, 106, -4], [374, 65, -6], 23, jade, .33],
    [[255, 161, -6], [228, 231, 4], 30, jade, .31], [[270, 221, -7], [318, 285, -16], 24, grass, -.1],
    [[329, 186, -7], [298, 132, -21], 25, lime, .42], [[385, 175, -12], [438, 152, -12], 22, grass, -.24],
    [[399, 235, 0], [455, 244, -4], 22, lime, -.4], [[386, 250, -3], [416, 337, -10], 35, jade, .38]
  ]) cherryLeaf(face, a, b, size, ink, twist)

  for (const [a, b, r] of [
    [[153, 61, -1], [157, 39, 2], 10], [[261, 50, -5], [257, 34, -3], 6],
    [[395, 94, 2], [413, 85, 5], 7], [[375, 122, 1], [392, 139, 6], 10],
    [[437, 182, -5], [454, 186, -1], 6], [[442, 271, -3], [458, 286, -5], 6],
    [[362, 295, 2], [352, 319, 0], 12], [[277, 273, 0], [276, 293, 4], 10],
    [[150, 222, -10], [167, 235, -7], 7], [[41, 245, 1], [26, 258, 4], 7],
    [[86, 323, -4], [87, 342, -3], 7], [[112, 339, 2], [110, 368, 6], 14],
    [[174, 285, 4], [191, 282, 5], 7]
  ]) bud(face, a, b, r)
  for (const flower of [
    [102, 148, 5, 29, .45, .79], [109, 91, 10, 48, .08, -.18], [174, 123, 8, 35, -.26, .58],
    [278, 84, 10, 39, .35, -.25], [331, 107, 4, 25, .06, .96], [379, 200, 5, 27, .28, .63],
    [329, 197, 12, 41, -.08, .22], [390, 253, 13, 34, .47, -.4],
    [77, 263, 12, 44, -.27, .27], [139, 295, 8, 29, -.55, .5]
  ]) blossom(face, ...flower)
}

// Pinecone bracts spiral around a woody core. Each lower lip projects
// past the next row, with the darkest pigment just inside the overlap.
function cone(face, from, tip, radius, rows, count) {
  const dx = tip[0] - from[0], dy = tip[1] - from[1], length = hypot(dx, dy)
  const at = (t, a, scale) => {
    const [x, y, z] = between(from, tip, t)
    const r = radius * Math.sqrt(Math.max(0, sin(Math.PI * t))) * (1.36 - t * .82) * scale
    return [x + r * dy / length * cos(a), y - r * dx / length * cos(a), z + r * sin(a) * .865]
  }
  const step = 1 / (rows + .6), d = Math.PI / count
  let ring
  for (let i = 0; i <= rows; i++) {
    const next = Array.from({ length: count }, (_, j) => at((i + .32) * step, 2 * j * d, .86))
    for (let j = 0; j < count; j++) {
      const k = (j + 1) % count
      if (!i) face(0x71311a, [from, next[j], next[k]])
      else face(0x5e291d, [ring[j], ring[k], next[k], next[j]], .73, 1.06)
      if (i === rows) face(0x6f301e, [next[j], next[k], tip])
    }
    ring = next
  }
  for (let i = 0; i < rows; i++) for (let j = 0; j < count; j++) {
    const a = d * (2 * j + .87 * i)
    const k = .81 - .47 * cos(a) + .24 * sin(a) + .12 * sin(i * 12 + j * 7)
    const scale = (t, side, amount) => at((i + t) * step, a + d * side, amount)
    const root = scale(.08, -.2, .82), ridge = scale(.83, -.1, 1.075)
    const point = scale(1.43 + .075 * cos(i * 5 + j * 7), .14, 1.04)
    for (const side of [-1, 1]) {
      const shoulder = scale(.53, side, .95), lip = scale(1.05, .75 * side, 1)
      const light = side > 0 ? k * 1.17 : k * .84
      face(0xb56939, [root, shoulder, ridge], light * .62, light)
      face(0xdf9046, [shoulder, ridge, lip], light * .74, light)
      face(0xf6b65e, [ridge, lip, point], light * .88, light * 1.24)
      face(0x9a4b23, [lip, point, scale(1.27, .56 * side, .82)], light, .48 * light)
    }
  }
}

function needle(face, from, to, width, ink, lean) {
  const dx = to[0] - from[0], dy = to[1] - from[1], length = hypot(dx, dy)
  const at = (t, side, lift) => {
    const [x, y, z] = between(from, to, t)
    return [Math.max(0, x - dy * side / length), y + dx * side / length, z + lift + side * lean]
  }
  const ridge = at(.48, 0, width * .36)
  for (const s of [-1, 1]) {
    const shoulder = at(.32, s * width * .48, 0)
    const lip = at(.69, s * width * .426, .12 * width)
    const edge = at(.91, s * width * .203, .09 * width)
    const light = s * dx < 0 ? 1.28 : .82
    face(ink, [from, shoulder, ridge], light * .65, light)
    face(ink, [shoulder, ridge, lip], light * .89, light * 1.12)
    face(ink, [ridge, lip, edge, to], light, light * 1.49)
  }
}

function spray(face, path, count, length, width, angle, colors) {
  limb(face, path)
  const phase = path[0][0] * .3
  for (let i = 0; i < count; i++) for (const side of [-1, 1]) {
    const t = (i + .5 + side * .19) / count
    const u = t * (path.length - 1), j = Math.floor(u)
    const a = path[j], b = path[j + 1], from = between(a, b, u - j)
    const wave = sin(i * 8.32 + phase + side * 13)
    const fan = angle - .35 * t + .21 * wave
    const turn = Math.atan2(b[1] - a[1], b[0] - a[0]) + side * fan
    const full = length * (.94 + .14 * sin(t * Math.PI) - .27 * t * t + .12 * wave)
    const reach = Math.min(1, .61 + from[0] / 410)
    const span = full * (from[1] < 112 ? reach : 1)
    const tip = [Math.max(0, from[0] + span * cos(turn)), Math.max(9 + wave * 2, from[1] + span * sin(turn)), from[2] + 14 * cos(i * 17 + phase + side)]
    const ink = colors[(i + (side === 1 ? 2 : 0)) % colors.length]
    needle(face, from, tip, width * (1 + .13 * wave), ink, .6 * wave)
  }
  const end = path.at(-1), tip = between(path.at(-2), end, 1.5)
  needle(face, between(path.at(-2), end, .8), tip, width * .9, colors[1], .27)
}

function fir(face) {
  const forest = [0x235648, 0x327259, 0x4f9066, 0x346452, 0x669948]
  const spruce = [0x2d6e62, 0x388672, 0x357c71, 0x459879, 0x255d53]
  const sun = [0x4c894b, 0x6d9947, 0x38714a, 0x337956, 0x8da741]
  limb(face, [[68, 61, -11, 7], [90, 112, -12, 5], [81, 164, -3, 4]])
  limb(face, [[86, 107, -12, 4.5], [115, 118, -10, 3.5], [135, 147, -2, 2.4]])
  cone(face, [82, 159, -2], [66, 279, 2], 39, 7, 10)
  cone(face, [133, 136, -4], [155, 216, 0], 27, 6, 9)
  spray(face, [[8, 51, -11, 4], [19, 85, -14, 3], [13, 126, -11, 2.3], [6, 163, -8, 1.2]], 9, 44, 12, 1.04, spruce)
  spray(face, [[12, 56, -7, 4], [35, 79, -5, 3.3], [57, 111, -3, 1.2]], 6, 42, 11, 1.09, forest)
  spray(face, [[116, 71, -12, 4.7], [157, 64, -16, 3], [198, 54, -11, 2], [232, 53, -10, 1.1]], 9, 41, 13, 1.26, forest)
  spray(face, [[215, 115, -8, 4], [271, 97, -10, 3.4], [312, 90, -12, 2.5], [358, 89, -8, 1]], 11, 49, 15, 1.35, spruce)
  spray(face, [[272, 144, -5, 4], [307, 183, -9, 3], [325, 238, -1, 1.6]], 7, 40, 13, 1.08, forest)
  spray(face, [[0, 46, -10, 16], [47, 55, -8, 14], [95, 64, -10, 13], [146, 78, -9, 11],
    [181, 98, -7, 10], [222, 118, -5, 8], [259, 137, -3, 7], [300, 153, -2, 6],
    [335, 177, 1, 5.2], [372, 209, 3, 4], [393, 227, 4, 2.3], [410, 244, 6, 1.1]], 32, 53, 13, 1.51, forest)
  spray(face, [[8, 47, 2, 4], [48, 43, 7, 2.8], [93, 40, 10, 1.5]], 7, 35, 11, 1.1, sun)
  spray(face, [[28, 54, 3, 3.1], [80, 65, 9, 2], [123, 85, 14, .9]], 8, 38, 11, 1.04, forest)
  spray(face, [[143, 77, -1, 3.4], [180, 103, 7, 2.4], [222, 130, 12, 1]], 6, 41, 11, 1.24, spruce)
  spray(face, [[174, 93, 0, 4], [201, 132, 9, 3], [227, 173, 14, 2.7], [239, 216, 13, 2.4],
    [240, 265, 17, 2], [237, 304, 17, 1.6], [235, 338, 14, .9]], 19, 48, 13, 1.04, spruce)
  spray(face, [[293, 150, 0, 3.1], [320, 176, 7, 2], [344, 204, 12, 1.1]], 5, 42, 11, 1.3, spruce)
  spray(face, [[239, 128, -1, 3], [275, 162, 10, 2], [292, 192, 12, 1]], 5, 40, 11, 1.04, spruce)
  needle(face, [235, 323, 16], [239, 362, 12], 11, spruce[1], .33)
  needle(face, [398, 232, 5], [444, 237, 18], 12, forest[2], .31)
  needle(face, [402, 236, 5], [406, 293, 1], 13, sun[1], -.47)
  needle(face, [407, 242, 6], [446, 263, 20], 11, sun[2], .35)
  needle(face, [405, 240, 6], [433, 287, 10], 13, sun[0], -.22)
}

// Each maple lobe has a vein, two differently lit faces and a turned edge.
// The two sides share the central vein and meet in the notches between lobes.
function mapleLeaf(face, x, y, z, size, angle, roll, curl, palette) {
  const [shadow, middle, light, vein] = palette
  const c = cos(angle), s = sin(angle)
  const at = (u, v, lift) => {
    const across = u * (.872 + .037 * sin(size + v * 4 + u))
    return [x + size * (across * c + v * s), y + size * (v * c - across * s),
      z + size * (roll * u + curl * v * v + lift)]
  }
  const stem = [x, y, z]
  for (const side of [-1, 1]) {
    const edge = (u, v) => at(side * u, v, .035 * sin(13 * u + 5 * v + side) - .035)
    const notch = edge(.347, .211), deep = edge(.207, .53)
    const upper = edge(.562, -.017), lower = edge(.681, .621)
    const tip = at(0, 1, -.045)
    const fold = (end, path, lit, drawVein = true) => {
      const mid = between(stem, end, .59)
      mid[2] += size * .096
      const ink = lit ? light : middle
      if (path[0] !== stem) face(ink, [path[0], stem, mid], .71, 1.04)
      for (let i = 1; i < path.length; i++) {
        const a = path[i - 1], b = path[i]
        const lipA = between(a, mid, .047), lipB = between(b, mid, .047)
        if (i > 1) lipA[2] += .88
        if (i < path.length - 1) lipB[2] += .88
        face(ink, [mid, lipA, lipB], 1.09, .83 + .092 * (i % 3))
        face(shadow, [a, b, lipB, lipA], .63, 1.15)
        if (i === 3 && path.length > 5) line(face, vein, mid, lipB, size * .012)
      }
      if (drawVein) {
        line(face, vein, stem, mid, size * .022, size * .012)
        line(face, vein, mid, end, size * .012)
      }
    }
    const lit = side < 0
    fold(upper, [stem, edge(.152, -.042), edge(.267, -.023), edge(.483, -.079), edge(.48, -.026), upper], !lit)
    fold(upper, [notch, edge(.546, .123), edge(.503, .042), upper], lit, false)
    fold(lower, [notch, edge(.444, .25), edge(.571, .267), edge(.542, .324),
      edge(.665, .397), edge(.597, .434), lower], !lit)
    fold(lower, [deep, edge(.357, .617), edge(.342, .577), edge(.482, .677), edge(.518, .592), lower], lit, false)
    fold(tip, [deep, edge(.216, .692), edge(.167, .662), edge(.178, .801),
      edge(.119, .764), edge(.105, .897), edge(.064, .848), tip], lit, lit)
  }
}

function mapleKeys(face) {
  const seed = [173, 273, 6]
  for (const [tip, left, right] of [
    [[158, 323, 13], [151, 311, 9], [170, 313, 12]],
    [[206, 298, 5], [194, 299, 4], [205, 288, 2]]
  ]) {
    const ridge = between(seed, tip, .59)
    ridge[2] += 6
    for (const edge of [left, right]) {
      const shoulder = between(edge, seed, .4), end = between(tip, edge, .43)
      end[1] += 2.5
      face(edge === left ? 0xd58237 : 0xf5b755, [ridge, seed, shoulder, edge, end, tip], .69, 1.31)
    }
    line(face, 0xffdd7c, seed, ridge, 2)
    const cap = between(seed, tip, .2)
    limb(face, [[...seed, 3.4], [...between(seed, cap, .42), 5], [...cap, 2.6]])
  }
}

function maple(face) {
  limb(face, [[0, 49, -9, 21], [24, 54, -7, 20], [59, 60, -4, 16], [91, 75, -4, 15],
    [129, 88, -6, 14], [178, 107, -7, 11], [207, 125, -5, 10], [240, 147, -4, 8],
    [275, 159, -6, 7], [315, 184, -8, 6], [350, 194, -5, 5], [369, 217, 0, 3], [384, 230, 4, 1.6]])
  for (const path of [
    [[19, 56, -11, 9], [32, 91, -9, 8], [47, 113, -5, 7], [52, 151, -4, 6],
      [66, 185, 0, 5], [73, 219, 1, 3.8], [89, 242, 8, 2]],
    [[36, 99, -8, 3.8], [49, 101, 2, 2]],
    [[69, 192, 0, 4], [92, 215, 3, 3.3], [143, 231, 2, 2.6], [173, 273, 6, 1.8]],
    [[96, 76, 3, 3.8], [112, 85, 6, 3], [117, 104, 12, 2.3]],
    [[122, 86, -6, 4.7], [161, 72, -7, 3.4], [180, 73, -5, 2], [183, 76, -3, 1.4]],
    [[201, 123, -4, 4.6], [235, 172, 1, 3], [230, 190, 7, 2]],
    [[244, 149, -5, 4.1], [267, 139, -4, 3.3], [297, 144, 0, 2.5], [304, 142, 4, 1.5]],
    [[314, 183, -8, 4.9], [331, 216, -3, 4], [328, 248, 1, 3], [323, 257, 3, 2.4], [323, 271, 6, 1.8]]
  ]) limb(face, path)
  const amber = [0xb5571c, 0xeaa12c, 0xffc345, 0xffea90]
  const copper = [0x8b321b, 0xc55926, 0xf28d36, 0xffc35b]
  const red = [0x7d1b22, 0xbd3326, 0xec592f, 0xffac64]
  const russet = [0x83202b, 0xaf3026, 0xe04e2c, 0xffaa65]
  mapleLeaf(face, 67, 66, -17, 74, 2.025, -.15, -.17, amber)
  mapleLeaf(face, 49, 101, 2, 73, .014, -.26, .13, copper)
  mapleLeaf(face, 183, 76, -3, 81, 2.106, .18, -.11, russet)
  mapleLeaf(face, 117, 104, 12, 112, .254, -.17, .052, red)
  mapleLeaf(face, 89, 242, 8, 114, -.258, -.18, -.087, amber)
  mapleLeaf(face, 230, 190, 7, 87, .116, -.25, .124, red)
  mapleLeaf(face, 304, 142, 4, 96, 1.526, -.21, -.16, amber)
  mapleLeaf(face, 323, 271, 6, 107, -.24, -.152, .092, copper)
  mapleLeaf(face, 384, 230, 4, 85, .979, .17, -.22, red)
  mapleKeys(face)
}

// The cypress grows in swept, overlapping shelves. Loft the canopies from
// their thin upwind tips, with staggered tufts rolling over the front.
function canopy(face, start, end, height, depth, tone) {
  const colors = [0x4b8581, 0x326468, 0x214754, 0x112d40, 0x0e1e30, 0x101e2d, 0x1c3b49, 0x37696d]
  const outline = [[1, 0], [.85, .65], [.54, 1], [.25, .94], [-.07, .63], [-.12, -.34], [.18, -.82], [.74, -.72]]
  const rise = end[0] === frameWidth ? [.02, .25, .52, .656, .777, .89, .935, .977, .986, 1]
    : [.04, .36, .65, .815, .96, 1, .94, .82, .59, .32]
  const length = end[0] - start[0]
  let last
  for (let i = 0; i < rise.length; i++) {
    const t = i / (rise.length - 1), [x, y, z] = between(start, end, t)
    const ring = outline.map(([up, front], j) => {
      const wave = sin(i * 2.35 + j * 9.63 + start[0])
      return [x - 5 * wave * sin(t * Math.PI), y - rise[i] * (height * up + 3.1 * wave), z + depth * rise[i] * front]
    })
    if (!last || i === rise.length - 1) face(colors[4], ring)
    if (last) for (let j = 0; j < ring.length; j++) {
      const k = (j + 1) % ring.length, shade = tone * (1.13 - .34 * t)
      face(colors[j], [last[j], last[k], ring[k], ring[j]], shade * 1.04, shade * .88)
      if (j > 3 || i < 2) continue
      const wave = sin(i * 4.87 + j * 3.4 + start[0]), span = length / (rise.length - 1)
      const a = between(last[j], ring[j], .3 + .21 * wave)
      const b = between(ring[j], ring[k], .7)
      const c = between(last[k], ring[k], .13)
      const point = [a[0] - span * (.69 + .33 * wave), a[1] + (j - .8) * 1.59, a[2] + 1.9]
      const crest = between(a, b, .47)
      crest[1] -= j === 0 ? 3.5 : .84
      crest[2] += 4
      const ink = j === 0 && i < 5 ? 0x819467 : colors[j]
      if (j === 0 || j === 2) {
        const glint = j === 2 ? 0x3e6968 : i < 5 ? 0xe4c272 : 0x73aaa0
        const frond = [point[0] - span * .17, point[1] + wave * 3.3 + 2.2, point[2] + 1.7]
        const fork = between(crest, point, .32)
        fork[2] += 1.8
        face(ink, [crest, fork, frond], shade, shade * 1.38)
        face(colors[j], [crest, c, frond], shade * .94, shade * 1.4)
        line(face, glint, fork, frond, j === 0 ? 2.1 : 1.5)
      }
      face(ink, [point, a, crest], shade * 1.38, shade * 1.24)
      face(ink, [a, b, crest], shade, shade * 1.27)
      face(colors[j], [crest, b, c, point], shade * 1.26, shade * .77)
    }
    last = ring
  }
}

function cypress(face) {
  for (const path of [
    [[386, 241, -8, 10], [388, 216, -12, 8], [396, 202, -13, 6.5], [416, 188, -8, 5.6], [427, 177, -8, 4.3], [435, 148, -10, 3.2]],
    [[427, 178, -8, 2.2], [419, 154, -7, 1.6], [400, 142, -4, 1.1]],
    [[431, 167, -9, 2], [446, 163, -9, 1.6], [459, 152, -10, 1.3]],
    [[292, 175, -6, 10], [303, 154, -8, 7], [323, 141, -8, 5.8], [348, 130, -9, 4], [363, 85, -10, 3.4]],
    [[349, 129, -9, 3.2], [340, 108, -9, 2], [309, 85, -8, 1.2]],
    [[350, 126, -8, 3], [373, 107, -9, 2.1], [396, 78, -10, 1.6]],
    [[298, 170, -8, 7], [289, 144, -10, 6.5], [288, 106, -6, 4.4], [278, 80, -4, 3.5]],
    [[288, 107, -6, 3], [295, 94, -3, 2.3], [315, 76, -4, 1.5]],
    [[262, 146, -4, 5], [242, 119, -5, 3.6], [231, 91, -5, 2.7]],
    [[305, 193, -3, 13], [329, 183, -4, 11], [349, 177, -6, 9], [363, 169, -7, 8],
      [371, 154, -6, 6.5], [377, 133, -4, 4.1]],
    [[294, 198, 5, 12], [272, 204, 6, 10], [253, 205, 7, 9], [228, 201, 9, 7.6], [207, 194, 10, 6.5],
      [190, 184, 11, 5.8], [173, 165, 11, 4.3]],
    [[241, 203, 8, 3.2], [232, 183, 6, 2], [226, 164, 5, 1.6]],
    [[289, 190, 0, 2.5], [267, 181, -4, 1.6], [260, 171, -8, 1.2], [239, 156, -9, .8]]
  ]) limb(face, path, night)
  limb(face, [[464, 255, 0, 48], [451, 258, 0, 43], [438, 260, -1, 38], [426, 261, -1, 34], [414, 260, -2, 31], [391, 255, -2, 26],
    [368, 244, -3, 23], [343, 227, -3, 18], [321, 213, 0, 16], [305, 204, 1, 16],
    [298, 198, 1, 15], [293, 190, 1, 14], [289, 180, 0, 14], [282, 163, -1, 14], [277, 157, -1, 14.5], [270, 151, -1, 15],
    [255, 143, 0, 15], [234, 138, 1, 13.5], [203, 134, 1, 10], [163, 128, 0, 9],
    [135, 118, -2, 7], [99, 110, -3, 4]], night)
  limb(face, [[204, 143, 4, 4.6], [194, 123, 5, 3.3], [187, 96, 3, 2.4]], night)
  limb(face, [[194, 123, 5, 2.4], [197, 105, 6, 1.7], [206, 94, 7, 1.1]], night)

  canopy(face, [307, 77, -15], [464, 72, -13], 49, 20, .82)
  canopy(face, [151, 83, -13], [384, 70, -11], 69, 23, 1.08)
  canopy(face, [246, 83, -2], [411, 84, -2], 58, 18, .73)
  canopy(face, [56, 58, -2], [280, 65, -5], 44, 20, 1.04)
  canopy(face, [93, 106, 3], [325, 90, 4], 49, 18, .97)
  canopy(face, [8, 111, 6], [216, 103, 7], 47, 23, 1.09)
  canopy(face, [117, 99, 12], [311, 90, 13], 38, 19, .91)
  canopy(face, [345, 137, -9], [464, 135, -10], 46, 19, .92)
  canopy(face, [325, 136, 5], [464, 148, 7], 33, 22, .84)
  canopy(face, [39, 174, 3], [211, 175, 4], 40, 21, 1.14)
  canopy(face, [51, 180, 12], [247, 170, 11], 30, 20, .95)
}

export function create(name) {
  const g = craft()
  const height = name === 'cypress' ? 309 : 390
  const position = ([x, y, z]) => [x / frameWidth - .5, (height - y) / frameWidth, z / frameWidth]
  const face = (ink, points, low, high) => g.face(ink, points.map(position), low, high)
  const build = { cherry, fir, maple, cypress }[name]
  build(face)
  return g.mesh(false)
}
