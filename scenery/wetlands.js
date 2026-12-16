import { Object3D } from 'three'
import { lerp, TAU } from '../route.js'
import { craft } from './craft.js'

// Draw the folds in the original crop's coordinates. All three axes use
// the same scale, with positive depth bringing a layer towards the viewer.
function sheet(g, width, height) {
  const point = ([x, y, z]) => [x / width - .5, (height - y) / width, z / width]
  return {
    face: (ink, pts, low, high) => g.face(ink, pts.map(point), low, high),
    rod: (ink, a, b, r, s = r, n = 7) => g.rod(ink, point(a), point(b), r / width, s / width, n),
    oval: (ink, p, radii, ...rest) => g.oval(ink, point(p), radii.map(r => r / width), ...rest)
  }
}

const between = (a, b, t) => a.map((v, i) => lerp(v, b[i], t))

// Follow a cubic spine with a twisted keel. A narrow turned-up edge
// catches the light, even on the leaves curling away from the sun.
function blade(g, ink, width, z, end, path, cut = 0) {
  const [x, y, u, v, p, q, a, b] = path
  const steps = 5 + Math.ceil(Math.hypot(x - a, y - b) / 34)
  const phase = x * .06 + z * .17
  let last, light
  for (let i = 0; i <= steps; i++) {
    const t = i / steps, s = 1 - t, bend = Math.sin(t * Math.PI)
    const cx = s ** 3 * x + 3 * s * t * (s * u + t * p) + t ** 3 * a
    const cy = s ** 3 * y + 3 * s * t * (s * v + t * q) + t ** 3 * b
    const cz = lerp(z, end, t) + bend * width * .13
    const dx = s * s * (u - x) + 2 * t * s * (p - u) + t * t * (a - p)
    const dy = s * s * (v - y) + 2 * t * s * (q - v) + t * t * (b - q)
    let angle = Math.atan2(dx, -dy) * Math.min(1, t * 3.3)
    if (cut) angle = lerp(Math.sign(a - x) * Math.PI / 2, angle, Math.min(1, s * 2))
    const nx = Math.cos(angle), ny = Math.sin(angle)
    let radius = width * .5 * (.83 + .29 * bend) * (1 - (1 - cut) * t ** 1.63)
    // Where a blade runs off the picture, trim its fold against the crop.
    if (ny) radius = Math.min(radius, Math.abs((y - cy) / ny))
    if (cut && i < steps && nx) radius = Math.min(radius, Math.abs((a - cx) / nx))
    const roll = .23 * Math.sin(phase + 3 * t)
    const across = (k, lift) => [cx + k * radius * nx, cy + k * radius * ny, cz + radius * (lift + roll * k)]
    const row = [across(-1, -.03), across(-.91, .055), across(0, .345), across(1, -.02)]
    const tone = .48 + .71 * t + .16 * bend + .072 * Math.sin(phase * 2.7 + 4 * t)
    if (last) {
      const fold = .23 * nx + .18 * ny + roll * .4
      const tones = [1.61 + fold, 1.02 + fold, .88 - fold]
      for (let j = 0; j < 3; j++) {
        const face = [last[j], last[j + 1], row[j + 1]]
        if (radius) face.push(row[j])
        g.face(ink, face, light * tones[j], tone * tones[j])
      }
    }
    last = row
    light = tone
  }
}

function cattail(g, x, y, z, dx, dy, radius) {
  const length = Math.hypot(dx, dy)
  const at = (t, u = 0, v = 0) => [x + t * dx - u * dy / length, y + t * dy + u * dx / length, z + v]
  const tip = at(1.19)
  const root = at((410 - y) / dy)
  g.rod(0xb87d36, root, at(.08), 6.6, 3.7, 9)
  g.rod(0xffce69, [root[0] - 4, 410, z + 5], at(.03, -2.3, 3), 1.45, .82, 5)
  g.rod(0xae6227, at(.95), tip, 2.65, .52)
  const n = 14
  const stations = [[0, .52], [.025, .8], [.095, .98], [.32, 1.02],
    [.67, 1], [.91, .965], [.972, .76], [1, .48]]
  const rings = stations.map(([t, r], j) => Array.from({ length: n }, (_, i) => {
    const a = i * TAU / n
    const w = radius * r * (1 + .024 * Math.sin(i * 13 + j * 4.1))
    return at(t, w * Math.cos(a), w * Math.sin(a))
  }))
  g.face(0x6b341f, rings[0])
  g.face(0xf3ad57, rings.at(-1))
  for (let k = 1; k < rings.length; k++) {
    const low = rings[k - 1], high = rings[k]
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n
      const a = (i + .5) * TAU / n
      const sun = .81 - .49 * Math.cos(a) + .17 * Math.sin(a)
      const ink = Math.cos(a) < -.45 ? 0xcf7234 : 0xaa4823
      const shade = sun * (.66 + k * .077 + .061 * Math.sin(k * 7 + i * 4))
      g.face(k === 7 ? 0xe68b42 : ink, [low[i], low[j], high[j], high[i]], shade, shade * 1.15)
      // Flecks of the seed down sit directly on the curved hull.
      if (k < 3 || k > 5 || Math.sin(a) < -.2) continue
      for (let m = 0; m < 4; m++) {
        const phase = k * 73 + i * 8 + m * 31 + x
        const u = .5 + .3 * Math.cos(phase), v = (m + .48 + .2 * Math.sin(phase)) / 4
        const mark = (s, t) => {
          const p = between(between(low[i], low[j], s), between(high[i], high[j], s), t)
          p[0] += Math.cos(a) * .52
          p[2] += Math.sin(a) * .52
          return p
        }
        const seed = Math.cos(phase * 2.5) < -.19 ? 0xffb659 : 0x732b19
        const w = .126 + .062 * Math.sin(phase * 4.1), h = .045 + .016 * Math.cos(phase)
        g.face(seed, [mark(u - w, v), mark(u, v - h), mark(u + w, v), mark(u - .06, v + h)], sun, sun * 1.17)
      }
    }
  }
}

function sedges(g) {
  const teal = 0x226352, jade = 0x347d68, lime = 0xa4b548, grass = 0x6b9335
  const blades = [
    [teal, 28, -35, -26, [327, 412, 270, 348, 323, 269, 316, 157]],
    [jade, 27, -35, -26, [318, 412, 311, 368, 309, 275, 247, 240]],
    [grass, 23, -32, -19, [219, 412, 179, 322, 93, 208, 173, 146]],
    [lime, 26, -29, -16, [76, 412, 101, 348, 88, 253, 117, 205]],
    [0xd69a37, 23, -28, -11, [199, 412, 181, 332, 121, 250, 31, 226]],
    [teal, 45, -22, -11, [143, 412, 72, 321, 60, 194, 0, 137], .96],
    [jade, 33, -18, -8, [112, 412, 83, 296, 77, 200, 0, 119]],
    [lime, 27, -16, 0, [87, 412, 72, 313, 68, 130, 53, 71]],
    [lime, 33, -12, -13, [68, 412, 46, 347, 273, 140, 190, 31]],
    [teal, 27, -7, -4, [101, 412, 137, 307, 218, 228, 247, 131]],
    [lime, 32, -11, -3, [252, 412, 276, 339, 349, 216, 367, 102]],
    [grass, 33, -3, 1, [209, 412, 267, 245, 414, 118, 440, 234]],
    [lime, 39, 1, 2, [179, 412, 208, 340, 267, 260, 197, 185]],
    [grass, 24, 5, 2, [228, 412, 233, 325, 269, 261, 199, 187]],
    [0x437d4d, 36, -6, 4, [289, 412, 349, 365, 438, 322, 460, 356]],
    [lime, 32, 0, 8, [258, 412, 296, 327, 418, 265, 460, 319]],
    [0xe9a642, 21, 12, 10, [119, 412, 125, 351, 279, 260, 297, 208]],
    [0x226656, 39, 14, 10, [192, 412, 247, 354, 339, 232, 404, 252]],
    [0x638d42, 48, 10, 13, [302, 412, 321, 357, 368, 323, 378, 251]],
    [0x9eab3a, 24, 13, 11, [258, 412, 287, 355, 283, 318, 278, 280]],
    [0x99b342, 38, 23, 27, [290, 412, 329, 391, 353, 375, 405, 379]],
    [0x205746, 42, 8, -5, [81, 412, 55, 358, 53, 228, 0, 170], .86],
    [jade, 52, 12, 15, [113, 412, 86, 342, 49, 262, 0, 254], .53],
    [0x668e2c, 38, 17, 11, [93, 412, 108, 336, 76, 220, 15, 214]],
    [0x287361, 56, 17, 18, [221, 412, 181, 349, 165, 294, 111, 318]],
    [lime, 35, 4, 8, [103, 412, 81, 353, 28, 322, 0, 328], .9],
    [0xc0c149, 33, 19, 22, [25, 412, 20, 380, 12, 363, 0, 355], .62],
    [0x12493e, 60, 26, 18, [61, 412, 56, 369, 36, 344, 0, 347], .47],
    [0x91aa34, 15, 30, 28, [94, 412, 83, 378, 82, 355, 70, 331]],
    [0x226352, 48, 28, 35, [119, 412, 130, 373, 156, 343, 186, 325]],
    [lime, 33, 34, 31, [180, 412, 223, 362, 293, 350, 339, 348]]
  ]
  for (const args of blades) blade(g, ...args)
  cattail(g, 124, 147, 5, -19, -117, 19.4)
  cattail(g, 265, 185, -9, 20, -96, 16)
}

// Shallow, notched pads with a rolled edge and veins radiating from the
// stem. The rear two pads sit behind the two flowers at the waterline.
function pad(g, x, y, z, w, h, d, notch, pale, green) {
  const n = 32
  const center = [x, y, z]
  const under = [x, y + 6, z - 4]
  const rim = []
  for (let i = 0; i <= n; i++) {
    const a = notch + .16 + (TAU - .32) * i / n
    const u = Math.cos(a), v = Math.sin(a)
    const r = Math.min(u < 0 ? -x / (u * w) : 2, 1 + .018 * Math.sin(5 * a + z) + .011 * Math.cos(9 * a))
    const top = [x + w * u * r, y + h * v * r - 2 + Math.cos(4 * a), z + d * v * r]
    const edge = [top[0] + 1.3 * u, top[1] + 1.7, top[2] + v]
    const bottom = [top[0] - 1.2 * u, top[1] + 6, top[2] - 3]
    if (top[0] < 2) edge[0] = 0
    rim.push({ top, edge, bottom, u, v })
  }
  for (let i = 0; i < n; i++) {
    const a = rim[i], b = rim[i + 1]
    const ink = a.u < -.35 ? pale : green
    const sun = .87 - .31 * a.u - .15 * a.v + .06 * Math.sin(i * 4.8)
    g.face(ink, [a.top, b.top, center], sun * 1.13, sun * .62)
    g.face(ink, [a.top, b.top, b.edge, a.edge], sun * 1.52, sun * .95)
    g.face(0x1d503f, [a.edge, b.edge, b.bottom, a.bottom], sun * .91, sun * .33)
    g.face(0x173d38, [a.bottom, b.bottom, under], .72)
    if (i % 4 === 1) {
      const vein = between(center, a.top, .88)
      vein[2] += .77
      const veinBase = between(center, b.top, .12)
      veinBase[2] += .38
      g.face(0xabca62, [center, veinBase, vein], sun * .47, sun * 1.02)
    }
  }
  for (const { top, edge, bottom } of [rim[0], rim[n]]) {
    g.face(0xa2bb56, [center, top, edge], .83, 1.2)
    g.face(0x153c32, [center, edge, bottom, under], .78, .51)
  }

  // A dark reflection fills the cleft. Two broken crescents pick up the
  // sky and the light around the lip of the pad.
  const sweep = Math.acos(Math.max(-1, -x / (w + 8 * .76)))
  const ripple = (a, offset) => [
    Math.max(0, x + (w + offset * .76) * Math.cos(a)),
    y + 4 + (h + offset) * Math.sin(a),
    z - 8 + (d + offset * .64) * Math.sin(a)
  ]
  if (x < w) g.face(0x214a52, [[0, y, z - 8], ripple(sweep, 8), [x, y - 2, z - 10]], .9)
  for (let i = 0; i < 24; i++) {
    const a = sweep * i / 24, b = sweep * (i + 1) / 24
    g.face(0x214a52, [ripple(a, 8), ripple(b, 8), [x, y - 2, z - 10]], 1, .54)
    if ((i + x) % 8 < 6) {
      g.face(i % 7 ? 0x72b8b0 : 0xfbc76f,
        [ripple(a, 10), ripple(b, 10), ripple(b, 11.5), ripple(a, 11.5)], .86, 1.16)
    }
  }
}

// Each pointed petal has a cupped center and light reflecting off the
// upturned margins. The outside petals curl down below the pollen.
function petal(g, root, tip, width, cup, ink, light) {
  const dx = tip[0] - root[0], dy = tip[1] - root[1]
  const len = Math.hypot(dx, dy)
  const nx = -dy / len, ny = dx / len
  const fold = (t, r, bow) => {
    const [x, y, z] = between(root, tip, t)
    const at = (u, v) => [x + nx * u * r, y + ny * u * r + bow * cup, z + v * r]
    return [at(-1, 0), at(-.78, .18), at(.03, .39), at(.88, .1), at(1, -.01)]
  }
  const low = fold(.32, width * .42, .8)
  const high = fold(.63, width * .5, 1)
  for (let j = 0; j < 4; j++) {
    const sheen = [1.15, 1.08, .91, .82][j]
    g.face(ink, [low[j], low[j + 1], root], .97 * sheen, .57 * sheen)
    g.face(j === 0 ? light : ink, [low[j], low[j + 1], high[j + 1], high[j]], .96 * sheen, 1.22 * sheen)
    g.face(j === 3 ? ink : light, [high[j], high[j + 1], tip], .92 * sheen, 1.18)
  }
}

function waterlily(g, x, y, z, scale) {
  const at = (u, v, d) => [x + u * scale, y + v * scale, z + d * scale]
  const blush = 0xf6b19e, ivory = 0xfff4de, pink = 0xde706c
  const curl = (petals, ink, shine) => {
    for (const [u, v, d, w, bow] of petals) {
      const root = at(u * .1, 1, d * .1)
      petal(g, root, at(u, v, d), w * scale, bow * scale, ink, shine)
    }
  }
  curl([
    [-101, -43, 0, 34, 16], [-78, -63, -8, 45, 8], [-54, -81, -13, 42, 7],
    [-7, -100, -21, 47, 5], [28, -92, -17, 42, 3], [55, -80, -10, 41, 6],
    [77, -63, -4, 44, 8], [102, -34, 1, 34, 12]
  ], 0xe99888, 0xffd7bb)
  curl([
    [-65, -53, -1, 32, 6], [-29, -92, -9, 33, 5], [-3, -77, -10, 42, 0],
    [40, -65, -3, 39, 6], [71, -43, 1, 35, 5]
  ], 0xffd4b6, ivory)
  g.oval(0xf69b16, at(0, -27, 3), [21 * scale, 12 * scale, 9 * scale], 11, 5)
  for (let i = 0; i < 17; i++) {
    const a = i * 2.4
    const r = 28 * Math.sqrt((i + 1) / 17)
    const u = r * Math.cos(a), d = r * Math.sin(a)
    const pollen = at(u, -42 + d * .49 - 4 * Math.sin(3 * a), 8 + d * .36)
    g.rod(0xfcb317, at(u * .34, -21, 6), pollen, 1.25 * scale, .86 * scale, 5)
    g.oval(i % 3 ? 0xffcc24 : 0xf69a11, pollen, [2.9 * scale, 4.5 * scale, 2.7 * scale], 6, 3, -u * .018)
  }
  curl([[-91, -45, 14, 27, 12], [94, -29, 15, 26, 8], [-76, -22, 21, 21, 8],
    [69, -16, 19, 20, 5]], pink, 0xffbda7)
  curl([[-63, -51, 18, 32, 6], [54, -38, 20, 35, 6],
    [-38, -34, 24, 27, 4], [31, -20, 23, 21, 5]], blush, ivory)
  curl([[-21, -17, 27, 19, 3], [18, -18, 24, 18, 3], [3, -19, 28, 19, 1]], pink, 0xffe4c9)
}

function lilies(g) {
  pad(g, 80, 78, -21, 97, 25, 9, 2.84, 0xadbd46, 0x52763b)
  pad(g, 281, 101, -20, 66, 17, 9, .48, 0x658f39, 0x306348)
  pad(g, 178, 141, 1, 125, 36, 19, .23, 0x88af42, 0x477c3e)
  pad(g, 16, 157, 12, 80, 25, 16, -.45, 0x5d903f, 0x28664a)
  for (const [x, y, length] of [[0, 65, 31], [13, 116, 55], [58, 110, 46],
    [307, 134, 32], [281, 158, 59], [130, 196, 43]]) {
    g.face(0xffcf78, [[x, y, -18], [x + length * .38, y - 1, -17], [x + length, y, -18],
      [x + length * .45, y + .82, -16]], 1.14, .82)
  }

  waterlily(g, 78, 76, -17, .49)
  waterlily(g, 178, 141, 6, 1)
  const bud = [280, 93, -13]
  petal(g, bud, [291, 43, -19], 19, 2, 0xf09582, 0xffccad)
  petal(g, bud, [270, 54, -14], 16, 2, 0xffdfc2, 0xfff4dd)
  petal(g, bud, [297, 57, -8], 17, 4, 0xe67a67, 0xffb99f)
  petal(g, bud, [266, 64, -7], 16, 4, 0x889237, 0xd3c556)
  petal(g, bud, [298, 69, -4], 18, 4, 0x516633, 0x9fae41)
  for (const [x, y, z, r] of [[48, 165, 18, 3.8], [36, 164, 19, 1.8], [120, 160, 14, 3],
    [249, 161, 15, 3.8], [257, 155, 12, 1.8], [317, 101, -18, 2.4]]) {
    g.oval(0xa3cb69, [x, y, z], [r, r * .76, r * .81], 7, 3)
    g.oval(0xfffcdc, [x - r * .26, y - r * .47, z + r * .48], [r * .51, r * .34, r * .35], 5, 2)
  }
}

// The gills, rolled lip and hollow center share rings, so the folds run
// unbroken from the foot of each chanterelle to the scalloped rim.
function chanterelle(g, x, y, z, size, tilt, n) {
  const c = Math.cos(tilt), s = Math.sin(tilt)
  const at = (u, v, d) => [x + size * (c * u - s * v), y + size * (s * u + c * v), z + size * d]
  const ring = (offset, h, radius, depth, flare, rib) => Array.from({ length: n }, (_, i) => {
    const a = (i + (rib && i % 2 ? .41 : 0)) * TAU / n
    const u = Math.cos(a), v = Math.sin(a)
    const wave = 6.4 * Math.cos(8 * a + 1.1) + 2.6 * Math.cos(5 * a)
    const r = 1 + .018 * Math.sin(5 * a) + .016 * Math.cos(3 * a)
    const reach = i % 2 ? rib : 0
    return at(offset + (radius * r + reach) * u, h + flare * (6 * u + (27 + wave) * v),
      (depth * r + reach) * v)
  })
  // Center line, drop, lateral radius, depth, amount of curl, gill relief.
  const stem = [
    [-17, 190, 24, 16, 0, .4], [-17, 153, 24, 16, 0, .4],
    [-12, 111, 20, 16, .07, .9], [-11, 86, 21, 17, .11, 1.8],
    [-10, 63, 27, 20, .19, 2.2], [-7, 46, 49, 24, .36, 2.8],
    [-2, 30, 85, 29, .68, 2.5], [0, 10, 101, 33, .98, 1]
  ].map(row => ring(...row))
  const lip = ring(0, 5, 103, 34, 1, 0)
  const rim = ring(0, 0, 104, 35, 1, 0)
  const bevel = ring(0, -.7, 100, 32, .94, 0)
  const inside = ring(-3, -6, 63, 19, .22, 0)
  const center = at(4, 5, -1)
  const rise = [.65, .99, .89, .93, 1.03, 1, .87, .55]
  g.face(0x925325, stem[0])
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n
    const a = TAU * (i + .5) / n
    const u = Math.cos(a), v = Math.sin(a)
    const sun = .93 - .39 * u + .06 * Math.sin(7 * a)
    const band = (low, high, ink, dark, light) => {
      g.face(ink, [low[i], low[j], high[j], high[i]], dark, light)
    }
    const cream = u > .61 ? 0xee9141 : u > .25 ? 0xffb259 : 0xffd580
    const gill = k => sun * rise[k] * (1 + (i % 2 ? -.42 : .095) * Math.min(1, k * .28))
    for (let k = 1; k < stem.length; k++) {
      band(stem[k - 1], stem[k], cream, gill(k - 1), gill(k))
    }
    if (v > .25 && i % 2 === 0) {
      const crest = (k, f = 0) => {
        const p = between(stem[k][i], stem[k][j], f)
        p[2] += .6
        return p
      }
      g.face(0xffe099, [crest(5), crest(5, .22), crest(4)], sun * 1.19, sun * .91)
      g.face(0xffe099, [crest(5), crest(5, .22), crest(6)], sun * 1.19, sun * .96)
    }
    band(stem.at(-1), lip, 0xc35c21, sun * .58, sun * .96)
    band(lip, rim, 0xf99421, sun * .73, sun * 1.36)
    band(rim, bevel, 0xffde67, .99, 1.24)
    const gold = u > .53 ? 0xed7210 : u < -.41 ? 0xffbf26 : 0xff9d11
    const tone = .98 - .19 * u + .19 * Math.sin(6 * a + tilt)
    band(bevel, inside, gold, tone * 1.18, tone * .82)
    g.face(v > 0 ? 0xfa9615 : 0xe7670e, [inside[i], inside[j], center], tone, tone * .45)
    if (i % 7 === 2) {
      const p = between(bevel[i], inside[i], .32 + .13 * Math.cos(i))
      p[1] -= 1.1
      g.oval(i % 2 ? 0xe67711 : 0xffe989, p, [3.3 * size, 1 * size, 1.8 * size], 5, 2, -tilt + .26)
    }
  }
}

function fern(g) {
  const spine = t => [425 - 3 * t - 100 * t * t - 42 * t ** 3, 194 - 250 * t + 84 * t * t, -29 + t * 7]
  const pairs = [
    [.02, 388, 162, 464, 144], [.11, 385, 135, 464, 112],
    [.20, 380, 115, 449, 78], [.29, 367, 95, 436, 50],
    [.38, 354, 78, 409, 29], [.47, 343, 68, 384, 18],
    [.56, 324, 55, 361, 19], [.65, 306, 51, 339, 16],
    [.74, 295, 42, 318, 13]
  ]
  function leaflet(t, x, y, width) {
    const start = spine(t), [u, v, z] = start
    const end = [x, y, z + 4]
    const d = width / Math.hypot(x - u, y - v)
    const ridge = [lerp(u, x, .42) + 2.3, lerp(v, y, .42) + 3.8, z + 5]
    for (const k of [-1, 1]) {
      const side = [ridge[0] + d * (v - y) * k, ridge[1] + d * (x - u) * k, z]
      const outer = between(side, end, .5)
      outer[0] += x > u ? 2.8 : 0
      outer[1] += 1.7
      const ink = k < 0 ? 0xf3ad36 : 0x94501e
      const shade = .44 + t * .81
      g.face(ink, [start, side, ridge], shade * .67, shade * 1.26)
      g.face(ink, [side, ridge, outer], shade * .93, shade * 1.17)
      g.face(ink, [ridge, outer, end], shade * 1.04, shade * 1.38)
    }
  }
  for (const [t, x, y, u, v] of pairs) {
    leaflet(t, x, y, 10 - 3 * t)
    leaflet(t + .02, u, v, 11.3 - 3 * t)
  }
  leaflet(.77, 278, 28, 8)
  for (let i = 0; i < 10; i++) {
    const from = spine(i / 10), to = spine((i + 1) / 10)
    from[2] += 4
    to[2] += 4
    g.rod(0xd69438, from, to, 2.7 - .2 * i, 2.5 - .2 * i, 5)
  }
}

function mossyLog(g) {
  // Uneven strips of bark peel from the sloping face of the log.
  const bark = [
    [0, 8, 0x533320], [7, 23, 0x874621], [18, 26, 0xad5b31], [23, 24, 0x51271c],
    [30, 26, 0x844329], [43, 20, 0x69331f], [54, 18, 0x4a2418], [72, 14, 0x713920],
    [91, 9, 0x4b2319]
  ]
  const cuts = bark.map(([offset, z], j) => Array.from({ length: 11 }, (_, i) => {
    const t = i / 10
    const x = lerp(107 + offset / .31, 464, t)
    const chip = Math.sin(14 * j + 73 * i) * 3.2
    return [x, 340 - .31 * (x - 107) + offset + chip * t, z + chip]
  }))
  for (let j = 1; j < bark.length; j++) {
    for (let i = 0; i < 10; i++) {
      const a = cuts[j - 1], b = cuts[j]
      const tone = .92 + .16 * Math.sin(i * 14 + j * 7)
      g.face(bark[j - 1][2], [a[i], a[i + 1], b[i + 1], b[i]], tone * 1.21, tone * .74)
      if ((j === 2 || j === 5) && i % 2) {
        const split = [a[i], between(a[i + 1], b[i + 1], .26), between(a[i + 1], b[i + 1], .55)]
        g.face(j === 2 ? 0xd27b3d : 0x502417, split.map(([x, y, z]) => [x, y, z + .77]), tone, tone * .68)
      }
    }
  }
  for (let i = 0; i < 18; i++) {
    const x = 165 + 16.3 * i + 2.3 * Math.sin(i * 4.56)
    const y = 322 - (x - 130) * .31 + 3.7 * Math.sin(i * 2.3)
    const w = 14 + 3.4 * Math.sin(7.4 * i), tuft = Math.sin(i * 3.76)
    g.oval(i % 3 ? 0x64792c : 0x7a862f, [x, y, 10], [w + 5, 13, 12], 8, 4, .23)
    g.oval(i % 3 ? 0x385724 : 0x4a6127, [x, y + 9, 20], [w + 3, 10.8, 9], 6, 4, .31)
    g.oval(i % 4 ? 0x8d9f3a : 0x596e29, [x - 4, y + 3 - tuft, 24],
      [w * .82, 8 + 2 * tuft, 7], 5, 4, .32 - .23 * tuft)
    if (i % 3) g.oval(0xbcc955, [x - 5 + tuft * 3, y + 2, 30], [3, 2, 2], 5, 2)
  }
  for (const [x, u, v, a, b, size] of [[343, 350, 214, 335, 192, 4],
    [350, 363, 203, 384, 178, 5], [356, 368, 225, 392, 215, 3]]) {
    g.rod(0x9f651c, [x, 253, 24], [u, v, 21], 1.55, 1.22, 5)
    g.rod(0xcd8831, [u, v, 21], [a, b, 23], 1.22, .87, 5)
    g.oval(0xffc441, [a, b, 23], [size * .8, size * 1.35, size], 7, 4, (u - a) * .03)
  }
}

function mushrooms(g) {
  const teal = 0x266456, jade = 0x367967, moss = 0x608632
  const leaves = [
    [teal, 47, -34, -31, [145, 340, 112, 285, 68, 242, 21, 251]],
    [teal, 25, -31, -22, [173, 340, 170, 299, 134, 269, 110, 258]],
    [jade, 23, -28, -26, [181, 340, 174, 282, 184, 254, 211, 214]],
    [moss, 42, -11, -19, [129, 340, 92, 292, 53, 267, 7, 296]],
    [0x97a534, 22, -12, -13, [127, 340, 100, 306, 111, 281, 93, 253]],
    [0x709238, 45, -8, -11, [180, 340, 147, 302, 137, 294, 113, 289]],
    [moss, 25, -23, -21, [281, 340, 263, 270, 263, 212, 287, 182]],
    [teal, 82, -29, -31, [286, 340, 263, 246, 308, 164, 361, 167]],
    [0x779133, 23, -20, -20, [256, 340, 246, 294, 259, 249, 282, 225]],
    [moss, 56, -20, -23, [311, 340, 304, 247, 340, 199, 400, 206]],
    [teal, 65, -36, -31, [430, 340, 418, 247, 441, 142, 464, 114]],
    [0x2c7561, 64, -13, -10, [370, 340, 368, 245, 387, 178, 464, 161], .36],
    [moss, 58, -9, -12, [408, 340, 394, 285, 429, 196, 463, 206]],
    [teal, 46, 13, 12, [148, 340, 125, 318, 82, 304, 51, 327]],
    [jade, 48, 28, 31, [190, 340, 174, 310, 128, 313, 104, 339]],
    [jade, 36, 20, 29, [406, 340, 393, 303, 400, 272, 431, 246]],
    [0x246453, 51, 23, 25, [433, 340, 437, 289, 442, 275, 463, 261]],
    [0x1b4d41, 48, 18, 25, [444, 340, 440, 318, 446, 279, 464, 278], .82],
    [moss, 44, 26, 27, [429, 340, 397, 297, 384, 275, 343, 288]],
    [teal, 48, 27, 30, [399, 340, 369, 306, 344, 319, 272, 337]],
    [0x89aa47, 32, 29, 35, [402, 340, 415, 313, 436, 281, 463, 294]]
  ]
  for (const args of leaves) blade(g, ...args)
  fern(g)
  chanterelle(g, 257, 104, -5, 1, 0, 48)
  chanterelle(g, 139, 207, -3, .63, -.36, 32)
  mossyLog(g)
}

let sedgeGeometry
export function create(name) {
  if (name === 'sedges' && sedgeGeometry) {
    const patch = new Object3D()
    patch.geometry = sedgeGeometry
    patch.style = { cast: false }
    return patch
  }
  const g = craft()
  const [build, width, height] = {
    sedges: [sedges, 464, 412],
    lilies: [lilies, 360, 198],
    mushrooms: [mushrooms, 464, 340]
  }[name]
  build(sheet(g, width, height))
  const model = g.mesh(false)
  if (name === 'sedges') sedgeGeometry = model.geometry
  return model
}
