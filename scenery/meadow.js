import { TAU } from '../route.js'
import { craft } from './craft.js'

const { cos, sin } = Math
const between = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t)

// The original cuts all span 464 units. Draw in that frame (including the
// clear margins) and turn it upright once, as each point enters the mesh.
// Clip trailing leaves at the cut edge without flattening their folds.
function trim(points, axis, edge, sign) {
  const out = []
  let a = points.at(-1)
  for (const b of points) {
    const da = (a[axis] - edge) * sign, db = (b[axis] - edge) * sign
    if (da * db < 0) out.push(between(a, b, da / (da - db)))
    if (db >= 0) out.push(b)
    a = b
  }
  return out
}

function drawing(g, height, cut = height) {
  const point = ([x, y, z]) => [(x - 232) / 464, (height - y) / 464, z / 464]
  return {
    face(ink, points, low, high) {
      if (points.some(p => p[0] < 0)) points = trim(points, 0, 0, 1)
      if (points.some(p => p[0] > 464)) points = trim(points, 0, 464, -1)
      if (points.some(p => p[1] > cut)) points = trim(points, 1, cut, -1)
      if (points.length >= 3) g.face(ink, points.map(point), low, high)
    },
    rod(ink, a, b, r, s, sides = 5) {
      g.rod(ink, point(a), point(b), r / 464, s / 464, sides)
    },
    oval(ink, p, radii, sides, rings, tilt = 0) {
      g.oval(ink, point(p), radii.map(r => r / 464), sides, rings, -tilt)
    }
  }
}

function stem(g, ink, radius, path) {
  const taper = i => radius * (1 - .44 * i / (path.length - 1))
  for (let i = 1; i < path.length; i++) {
    g.rod(ink, path[i - 1], path[i], taper(i - 1), taper(i))
  }
}

// A curving keel with two wings that twist as they unfurl. The sun catches
// the cut edge on one side and the centre vein on the broadest leaves.
function blade(g, ink, from, to, width, bend = 0, twist = 0) {
  const dx = to[0] - from[0], dy = to[1] - from[1], span = Math.hypot(dx, dy)
  const u = -dy / span, v = dx / span
  const sun = -.57 * u - .82 * v
  const rows = [[from, from, from]]
  const broad = width >= 20
  const curve = broad ? [[.15, .57], [.33, .89], [.54, 1], [.75, .8], [.9, .43]]
    : [[.23, .81], [.51, 1], [.79, .65]]
  for (const [t, w] of curve) {
    const [x, y, z] = between(from, to, t)
    const r = width * w, bow = 4 * t * (1 - t) * bend
    rows.push([-1, 0, 1].map(side => {
      const offset = bow + side * r * .5
      const lift = side ? .046 + side * (twist + .26 * (t - .5)) : .24
      return [x + u * offset, y + v * offset, z + r * lift]
    }))
  }
  rows.push([to, to, to])
  const end = rows.length - 1
  for (const s of [-1, 1]) {
    const k = 1 + s, light = .89 + s * (.32 * sun - twist * .44)
    for (let i = 0; i < end; i++) {
      const a = rows[i], b = rows[i + 1]
      const face = i === 0 ? [from, b[k], b[1]] : i === end - 1 ? [a[1], a[k], to] : [a[1], a[k], b[k], b[1]]
      g.face(ink, face, light * (.56 + .77 * i / end), light * (.77 + .81 * (i + 1) / end))
    }
    if (width >= 14 && s * sun > 0) {
      for (let i = end / 2; i < end; i++) {
        const a = rows[i], b = rows[i + 1]
        const inner = between(a[k], a[1], .108)
        inner[2] += .28
        g.face(ink, [a[k], b[k], inner], 1.89, 1.51)
      }
      if (broad) {
        const ridge = between(rows[3][1], rows[3][k], .075)
        ridge[2] += .64
        g.face(ink, [rows[2][1], rows[3][1], ridge], 1.42, 1.68)
        g.face(ink, [rows[3][1], rows[4][1], ridge], 1.66, 1.35)
      }
    }
  }
}

function fan(g, from, leaves) {
  for (const [x, y, z, width, bend, ink] of leaves) {
    blade(g, ink, from, [x, y, z], width, bend, .14 * sin(x + y))
  }
}

// The flower faces are tilted ellipses. The petal tips curl forward and
// alternate over and under one another around a raised, stippled disc.
function bloom(g, [x, y, z], radius, aspect, roll, count, colors) {
  const [shade, ink, edge, pollen] = colors
  const c = cos(roll), s = sin(roll)
  const point = (u, v, d) => [x + radius * (u * c - v * aspect * s),
    y + radius * (u * s + v * aspect * c), z + radius * (d + v * .095)]
  const narrow = count > 12
  for (let i = 0; i < count; i++) {
    const a = (i + .13 + .041 * sin(i * 3.8)) * TAU / count
    const length = .978 + .057 * sin(i * 4.3 + x)
    const half = Math.tan(Math.PI / count) * (narrow ? 1.23 : .98)
    const curl = .092 * (i % 2) + .033 * sin(i * 2.7)
    const petal = (t, w, h) => point(t * length * cos(a) - w * half * sin(a),
      t * length * sin(a) + w * half * cos(a), h + curl * t)
    const root = petal(.09, 0, -.045), fold = petal(.51, .04, .03)
    const notch = petal(.975, .05, .064)
    for (const side of [-1, 1]) {
      const heel = petal(.37, .47 * side, -.024)
      const shoulder = petal(.74, side, side * .054 + .061)
      const bend = petal(.895, .88 * side, .103 + .037 * side)
      const tip = petal(.98, .49 * side, .103 + .023 * side)
      const light = .98 - .135 * side + .097 * cos(i * 2.13) - (i % 2 ? 0 : .097)
      g.face(shade, [root, heel, fold], .69, light)
      g.face(ink, [heel, fold, shoulder], light * .83, light * 1.08)
      g.face(ink, [fold, shoulder, bend, tip], light, light * 1.11)
      g.face(ink, [fold, tip, notch], light * .98, light * 1.09)
      g.face(edge, [tip, bend, petal(.86, side * .68, .118)], 1.08, .92)
      if (side === 1) {
        const lip = petal(.802, .84, .137)
        g.face(shade, [heel, shoulder, lip], .68, 1.02)
        g.face(ink, [shoulder, bend, lip], .64, .97)
      }
    }
    if (narrow && i % 2 === 0) {
      const middle = petal(.62, -.52, .15)
      const top = petal(.84, -.65, .177)
      const root = petal(.23, -.16, .114)
      for (const side of [-1, 1]) {
        const shoulder = petal(.65, -.51 + .63 * side, .117)
        const tip = petal(.8, -.63 + .4 * side, .15)
        g.face(shade, [root, shoulder, middle], .86, 1.05)
        g.face(ink, [middle, shoulder, tip, top], .93 - side * .17, 1.15)
      }
    }
  }
  const r = radius * (narrow ? .34 : .303)
  g.oval(0xa05724, point(.01, .042, .052), [r * 1.07, r * aspect * 1.07, r * .39], 12, 4, roll)
  g.oval(pollen, point(0, 0, .111), [r, r * aspect, r * .52], 12, 5, roll)
  const seeds = radius > 40 ? 25 : 13
  for (let i = 0; i < seeds; i++) {
    const a = i * 2.4, k = Math.sqrt((i + .5) / seeds)
    const p = point(.255 * k * cos(a), .255 * k * sin(a), .11 + .161 * Math.sqrt(1 - .62 * k * k))
    const size = r * (seeds > 15 ? .126 : .16)
    g.oval(i % 3 ? 0xffce45 : 0xffec95, p, [size, size * aspect, size * .88], 4, 2, roll)
  }
}

const white = [0xffefcb, 0xfffae8, 0xfffdf1, 0xf5ac20]
const butter = [0xf9b136, 0xffdb59, 0xffec91, 0xcd681b]
const violet = [0xa396b4, 0xbab2d1, 0xe5daef, 0xd89840]

// Paired pinnae follow the changing tangent of each arch. Each row gives
// a joint, the two leaflet tips, and the width at the fold.
function frond(g, base, tip, rows, colors) {
  const spine = [base]
  for (const [x, y, ax, ay, bx, by, w] of rows) {
    const i = spine.length, z = base[2] + 8 * sin(i * .58)
    const joint = [x, y, z]
    const ink = colors[Math.floor((i - 1) * colors.length / rows.length)]
    blade(g, ink, joint, [ax, ay, z - 7], w, -w * .18, -.1)
    blade(g, ink, joint, [bx, by, z + 4], w * .95, w * .17, .08)
    spine.push([x, y, z + 3])
  }
  blade(g, colors.at(-1), spine.at(-1), tip, 16, -3)
  stem(g, 0x98a544, 2.75, spine)
}

function fern(g) {
  frond(g, [92, 307, -25], [174, 17, -25], [
    [75, 226, 5, 132, 111, 151, 26], [68, 195, 6, 131, 117, 128, 23],
    [65, 168, 19, 112, 111, 99, 22], [66, 142, 29, 85, 114, 84, 20],
    [70, 119, 39, 51, 123, 70, 19], [77, 95, 64, 29, 129, 48, 17],
    [88, 75, 93, 9, 151, 41, 16], [102, 56, 122, 6, 159, 37, 13]
  ], [0x204d3e, 0x286752, 0x3d855e, 0x519a6c])
  frond(g, [141, 303, -31], [378, 63, -25], [
    [163, 241, 188, 139, 253, 201, 21], [180, 207, 213, 108, 269, 175, 23],
    [199, 173, 222, 86, 281, 150, 22], [220, 155, 254, 66, 298, 134, 19],
    [249, 133, 254, 66, 310, 114, 18], [270, 112, 286, 57, 339, 95, 17],
    [289, 95, 316, 47, 360, 76, 16], [310, 83, 344, 45, 354, 72, 14]
  ], [0x385c32, 0x51813b, 0x6a9942, 0x90b656])
  fan(g, [142, 382, -22], [
    [-39, 134, -15, 69, 6, 0x81aa54], [65, 167, -7, 70, 6, 0x184936],
    [201, 135, -14, 55, -8, 0x16483a], [285, 200, -9, 57, -12, 0x7ea641],
    [383, 279, -24, 53, -25, 0x225840], [231, 313, -8, 75, 4, 0x315b36]
  ])
  fan(g, [232, 308, -22], [
    [285, 202, -24, 32, 9, 0x498248], [312, 197, -16, 27, -8, 0x225840],
    [385, 174, -20, 15, -4, 0x316a4a], [391, 276, -15, 66, -25, 0x255b49]
  ])
  frond(g, [244, 323, -6], [460, 236, -5], [
    [255, 298, 287, 200, 293, 292, 18], [268, 272, 313, 196, 320, 281, 17],
    [286, 254, 320, 192, 341, 266, 16], [308, 240, 340, 188, 360, 247, 14],
    [331, 230, 384, 173, 376, 241, 13], [354, 222, 382, 177, 400, 241, 12],
    [377, 219, 416, 190, 415, 237, 13], [400, 220, 442, 198, 438, 243, 12]
  ], [0x315c3c, 0x487b46, 0x629b58])
  stem(g, 0xa1a83d, 5, [[134, 329, 4], [146, 241, 2], [161, 192, 4], [186, 146, 17]])
  stem(g, 0xb2b845, 3.6, [[107, 332, 16], [99, 292, 16], [77, 237, 21]])
  stem(g, 0x8da53e, 4.8, [[246, 332, -5], [267, 264, 6], [325, 173, 17]])
  fan(g, [157, 364, 4], [
    [-35, 209, 0, 68, 9, 0x316f4c], [-25, 147, 1, 51, 14, 0x7da24d],
    [94, 173, 8, 43, 13, 0x8dae42], [224, 212, 3, 32, 6, 0x669139],
    [262, 268, 13, 42, -19, 0x7eaf61], [103, 277, 20, 39, 11, 0xa3bf43],
    [-39, 256, 12, 73, -8, 0x194b35], [-6, 268, 14, 57, -24, 0x93b947],
    [-13, 287, 25, 52, 25, 0x164b38], [-21, 309, 24, 38, -3, 0x9fb745]
  ])
  fan(g, [128, 378, -13], [
    [313, 322, -9, 73, -1, 0x2b633c], [391, 283, 15, 40, -2, 0x245744]
  ])
  blade(g, 0x679a3c, [311, 367, 20], [457, 295, 17], 43, -38, -.13)
  bloom(g, [186, 146, 21], 59, .94, -.09, 8, white)
  bloom(g, [77, 237, 23], 36, .85, .3, 7, white)
  bloom(g, [325, 174, 22], 49, .82, .25, 8, butter)
}

const indigo = [0x2d2079, 0x534dc2, 0x837ee2, 0xc1bbff]
const orchid = [0x442575, 0x673bac, 0x9575e2, 0xcfbef7]
const blue = [0x232d75, 0x4561c4, 0x7599ea, 0xbbd6ff]

// Lupines open from the base. The nearly closed buds give way to wider
// banners, pairs of folded wings, and a keel with a pale nectar guide.
function floret(g, [x, y, z], r, roll, colors, mark, bud) {
  const [dark, mid, light, pale] = colors
  const c = cos(roll), s = sin(roll)
  const p = (u, v, d) => [x + r * (u * c - v * s), y + r * (v * c + u * s), z + r * d]
  const neck = p(.07, 1, -.26), throat = p(0, .31, .38)
  const crown = p(-.07, -1.11, -.16), ridge = p(.03, -.53, .33)
  for (const side of [-1, 1]) {
    const corner = p(.49 * side, -.88, -.14)
    const ear = p(.79 * side, -.44, -.16)
    const sideFold = p(.65 * side, .09, .24)
    g.face(pale, [corner, crown, ridge], 1.14 - side * .18, .89)
    g.face(light, [ear, corner, ridge, sideFold], 1.12 - side * .17, .91)
    g.face(bud ? light : mid, [ridge, sideFold, throat], 1.16, .9)
    const rim = p((bud ? .77 : 1.05) * side, bud ? -.17 : .046, .14)
    const lip = p(.45 * side, .57, .52)
    const bottom = p(.72 * side, .72, .08)
    g.face(mid, [ear, sideFold, rim], .81, 1.24)
    g.face(dark, [ear, rim, bottom, neck], 1, .72)
    g.face(bud ? light : mid, [throat, sideFold, rim, lip], 1.17, 1.01 - .2 * side)
    g.face(bud ? mid : dark, [lip, rim, bottom, neck], 1.27, .84)
    g.face(mid, [neck, lip, throat], .82, 1.27)
  }
  if (!mark) return
  const heart = p(.02, -.18, .525)
  const top = p(-.08, -.54, .39)
  for (const side of [-1, 1]) {
    const ear = p(.25 * side, -.4, .39), edge = p(.36 * side, -.14, .36)
    const lobe = p(.245 * side, .122, .421)
    g.face(mark === 1 ? 0xd8defa : 0xfff5de, [heart, top, ear, edge], 1.01, 1.05)
    g.face(0xf3edff, [heart, edge, lobe], 1.23, .96)
    g.face(mark === 2 ? 0xffbc24 : 0xdadfff, [heart, lobe, p(.02, .31, .44)], 1.23, .94)
  }
}

function spike(g, from, to, width, colors, bow) {
  const dx = to[0] - from[0], dy = to[1] - from[1]
  const angle = Math.atan2(-dx, dy)
  const place = (t, offset, z) => [from[0] + dx * t + width * offset * cos(angle) + bow * sin(Math.PI * t),
    from[1] + dy * t + width * offset * sin(angle), from[2] + z * width]
  stem(g, colors[0], width * .22, [place(.947, 0, -.26), place(.55, 0, -.4), place(.116, 0, -.48)])
  floret(g, place(.063, 0, -.13), width * .244, angle + .21, colors, 0, true)
  const tiers = [.157, .264, .399, .552, .693, .853]
  for (let i = 0; i < 6; i++) {
    const t = tiers[i], phase = i * 3.7 + from[0]
    const size = .25 + i * .054
    const spread = .14 + .113 * i - .009 * i * i
    for (const side of [-1, 1]) {
      const p = place(t + .026 * side * sin(phase), side * (spread + .046 * sin(phase)), -.29)
      floret(g, p, width * size, angle + side * .55, colors, 0, i < 2)
    }
    const side = i % 2 ? -1 : 1
    const forward = side * (.26 + .08 * sin(phase))
    floret(g, place(t - .018, 0, -.03), width * size * 1.14, angle - .26, colors, 0, i < 2)
    if (i > 0) {
      floret(g, place(t + .058, forward * 1.71, .12), width * size * .96,
        angle + side * .45, colors, i > 2 ? 1 : 0, false)
    }
    const mark = i === 2 || i === 5 ? 2 : i === 3 || i === 1 ? 1 : 0
    floret(g, place(t + .012, -forward * .75, .39), width * size * 1.07,
      angle + .31 * sin(phase), colors, mark, i < 2)
  }
}

function lupines(g) {
  fan(g, [138, 372, -29], [
    [-12, 159, -25, 14, 13, 0x96ae40], [26, 224, -21, 61, 5, 0x265e48],
    [96, 146, -28, 44, 20, 0x245b49], [147, 169, -19, 22, -9, 0x357551],
    [212, 179, -25, 24, -5, 0x236247], [270, 143, -23, 15, 14, 0x3a7947],
    [227, 327, -19, 75, 14, 0x478b5a], [-22, 313, -15, 58, 3, 0x34683e]
  ])
  fan(g, [224, 390, -18], [
    [235, 166, -16, 20, 18, 0x87ac4d], [312, 191, -23, 34, -6, 0x416e42],
    [363, 246, -17, 44, 5, 0x215f53], [414, 321, -23, 68, 3, 0x3f7945],
    [453, 338, -14, 41, -16, 0x25634e]
  ])
  stem(g, 0x829d49, 5, [[134, 351, 1], [119, 269, 1], [89, 197, -6]])
  stem(g, 0xa2af4d, 5.5, [[202, 351, -6], [189, 235, -8], [174, 167, -9]])
  stem(g, 0x749340, 5, [[214, 351, -12], [257, 267, -9], [298, 198, -8]])
  spike(g, [50, 105, -5], [91, 226, 0], 34, orchid, -3)
  spike(g, [144, 10, -5], [174, 203, 0], 44, indigo, 4)
  spike(g, [342, 65, -6], [291, 226, 0], 34, blue, 7)
  // Palmate rosettes sit in front of the tall flowering racemes.
  const fans = [
    [[65, 274, 18], [124, 352, 11], [
      [-4, 199, 0, 38, 9, 0x357e64], [50, 200, 11, 21, 3, 0x2a7258],
      [88, 208, 17, 24, -6, 0x2c8167], [139, 217, 10, 25, -7, 0x3a9374],
      [143, 263, 8, 28, -3, 0x286854], [115, 312, 4, 24, -4, 0x1a5041],
      [7, 327, 2, 28, -11, 0x1c5741], [-24, 301, 6, 26, -5, 0x266f58],
      [-11, 233, 15, 31, 1, 0x418a6d]
    ]],
    [[199, 303, 22], [206, 351, 14], [
      [121, 251, 14, 26, 6, 0x78aa54], [168, 227, 11, 23, -4, 0x719c45],
      [210, 205, 9, 28, -9, 0x69a54f], [275, 215, 17, 32, -13, 0x6da34d],
      [309, 272, 19, 32, -12, 0x71a34d], [280, 325, 8, 25, -4, 0x5e964f],
      [245, 361, 4, 23, -4, 0x4a8646], [152, 350, 5, 24, -6, 0x6a9b48],
      [119, 302, 17, 27, -12, 0x70a54d]
    ]],
    [[350, 307, 19], [298, 351, 13], [
      [275, 257, 12, 23, -7, 0x3a7548], [302, 213, 0, 27, -9, 0x4c884a],
      [359, 203, 12, 24, -18, 0x588f49], [385, 216, 3, 29, -10, 0x64984d],
      [412, 238, 13, 28, -10, 0x438351], [456, 277, 17, 26, -12, 0x498952],
      [441, 322, 16, 25, -9, 0x407749], [403, 344, 13, 19, -5, 0x346e46]
    ]]
  ]
  for (const [center, foot, leaves] of fans) {
    stem(g, 0x8ca95d, 3.8, [foot, center])
    fan(g, center, leaves)
    g.oval(0xa3be69, center, [4.3, 2.6, 3], 6, 3)
  }
  fan(g, [127, 393, 23], [
    [2, 315, 23, 38, 8, 0x548a48], [97, 288, 21, 35, 0, 0x417b45],
    [160, 274, 18, 30, -8, 0x1a594b]
  ])
  fan(g, [222, 391, 23], [
    [314, 298, 25, 29, -8, 0x388667], [364, 323, 16, 26, -10, 0x367959],
    [412, 338, 17, 40, -12, 0x66974d]
  ])
}

// The paintbrushes have a fan of green sepals under the scarlet bracts.
// Shorter bracts wrap around the near side and conceal the pale bases.
function paintSpike(g, [x, y], [tx, ty], size) {
  const p = (u, t, z) => [x + (tx - x) * t + size * u, y + (ty - y) * t, size * z]
  const colors = [0xc93b24, 0xef4f30, 0xfd6942, 0xf96339]
  for (const [u, t, ink] of [[-55, .57, 0xb0b33c], [22, .9, 0xc0be45],
    [-23, .94, 0x97ac3d], [51, .58, 0xb2c044], [-61, .27, 0x709435]]) {
    blade(g, ink, p(0, .03, -18), p(u, t, -26), size * 21, size * u * .18)
  }
  for (let i = 0; i < 5; i++) {
    const t = i * .155, reach = 1 - t * .82, z = -18 + 5 * i
    const base = p(-5, t, z)
    for (const side of [-1, 1]) {
      for (let j = 0; j < 3; j++) {
        const end = Math.min(.97, t + .26 + .07 * j + .043 * sin(i * 3 + j * 2 + side))
        const u = (49 - j * 12) * reach * side - 8 + 4 * sin(i * 5 + j)
        const tip = p(u, end, z + j * 5)
        blade(g, colors[(i + j + 1) % 4], base, tip, (22 - i) * size, side * size * 4, -.14 * side)
      }
      blade(g, colors[(i + 1) % 3], p(3, t - .015, 9), p(side * 19 * reach, t + .279, 21),
        (21 - i) * size, side * size, -.21 * side)
    }
    blade(g, 0xfb6740, p(0, t + .03, 19), p(-3, t + .263, 29), 13 * size, size * 2)
  }
  blade(g, 0xff7953, p(0, .705, 10), p(0, 1, 5), size * 19, -1)
  for (const side of [-1, 1]) {
    blade(g, 0x61823c, p(1, -.096, 7), p(47 * side, .207, 18), 23 * size, -3 * side)
    blade(g, 0x387043, p(1, -.14, 17), p(27 * side, .096, 23), 16 * size, -3 * side)
  }
}

function paintbrush(g) {
  fan(g, [254, 349, -25], [
    [55, 163, -26, 31, 43, 0x709642], [129, 124, -25, 52, 10, 0x4f8a47],
    [165, 115, -24, 29, 6, 0x7d9c42], [210, 121, -18, 26, -6, 0x589243],
    [289, 91, -26, 21, -5, 0x326d54], [320, 78, -23, 18, -4, 0xbaca50],
    [324, 96, -22, 28, 3, 0x619c47], [294, 146, -26, 50, -10, 0x5a8b41],
    [429, 186, -27, 53, -32, 0x356c4a], [445, 250, -27, 91, 12, 0x1d5047]
  ])
  fan(g, [364, 332, -22], [
    [317, 175, -7, 42, -6, 0x468975], [364, 177, -15, 48, -4, 0x255e4e],
    [490, 83, -31, 58, -49, 0x2c7960], [480, 156, -8, 40, -17, 0x70a750],
    [488, 190, 0, 75, -18, 0x245749], [493, 282, -8, 106, -5, 0x589449]
  ])
  stem(g, 0x6b953f, 4, [[253, 314, -8], [243, 214, -4], [223, 111, -4]])
  stem(g, 0x4f7943, 4, [[377, 313, -8], [382, 220, -5], [384, 145, -7]])
  paintSpike(g, [229, 156], [202, 12], 1)
  paintSpike(g, [384, 184], [385, 78], .74)
  fan(g, [194, 356, -13], [
    [24, 194, -16, 22, 41, 0x529347], [138, 128, -13, 25, 8, 0x87b047],
    [145, 129, -10, 53, 20, 0x255b42], [154, 161, -3, 22, -19, 0x7fae47],
    [207, 211, -11, 53, 11, 0x83a13c], [382, 203, -6, 44, -36, 0x6d9e46],
    [405, 179, -6, 41, -3, 0x174d40], [351, 289, 3, 64, 4, 0x1a5140]
  ])
  stem(g, 0x88ab48, 4.4, [[183, 315, -2], [160, 244, -3], [129, 175, -9]])
  spike(g, [78, 105, -3], [141, 204, -4], 36, blue, 1)
  fan(g, [132, 280, 8], [
    [40, 229, 9, 37, -13, 0x235748], [98, 188, 5, 32, 8, 0x387f61],
    [163, 179, 9, 34, 13, 0x62984b], [217, 226, 3, 32, 4, 0x367659],
    [238, 294, 3, 39, -5, 0x154637], [38, 338, -9, 52, 2, 0x265542]
  ])
  fan(g, [275, 362, 1], [
    [95, 287, -5, 59, 19, 0x194d39], [170, 226, 3, 34, -5, 0x92b446],
    [243, 212, -2, 26, -12, 0x739740], [368, 220, 7, 56, -12, 0x528944],
    [365, 220, 19, 35, 7, 0x81a858], [346, 264, 0, 37, -14, 0xaec64d]
  ])
  fan(g, [331, 351, 6], [
    [185, 280, 11, 45, 20, 0x286956], [266, 271, 25, 26, -8, 0xa3bc52],
    [404, 206, 11, 26, -11, 0xadc94b], [485, 174, 9, 39, -16, 0x338067],
    [490, 228, 18, 54, -22, 0x3e967a], [491, 292, 26, 58, -13, 0x245f4a]
  ])
  blade(g, 0x328264, [169, 343, 22], [14, 294, 18], 46, 26)
  blade(g, 0x1a503e, [247, 353, 16], [112, 285, 15], 36, 13)
  stem(g, 0xa1ad4e, 3.4, [[139, 317, 8], [121, 268, 17], [97, 231, 20]])
  stem(g, 0xa6ba4b, 4, [[282, 311, 6], [272, 245, 13], [261, 198, 18]])
  bloom(g, [97, 231, 21], 30, .83, -.2, 8, butter)
  bloom(g, [261, 198, 23], 58, .9, .27, 10, [0xf2a038, 0xffde68, 0xffefa2, 0xc07829])
}

// Each California poppy is a fluted bowl. Its near lip dips below the
// stamens. The petals flare, then tuck into a common green receptacle.
function poppy(g, [x, y, z], r, h, lean, opening, roll) {
  const base = [x + lean, y + h, z]
  const count = 40, depth = r * .45
  const folds = []
  for (let i = 0; i < count; i++) {
    const a = i * TAU / count
    const scallop = cos(5 * a + 1.5) + .47 * sin(11 * a) + .25 * sin(17 * a)
    const flare = 1 + .025 * sin(3 * a) + .032 * scallop
    const lip = r * (opening * sin(a) - .053 * scallop + .036 * sin(3 * a + 1))
    const section = (t, radius) => {
      const u = radius * flare * cos(a + .13 * t)
      return [x + u * r + t * lean, y + t * h + (1 - t) * lip + roll * r * u,
        z + radius * depth * flare * sin(a + .13 * t)]
    }
    folds.push([section(0, 1), section(.018, .992), section(.45, .86),
      section(.811, .627), section(.964, .314)])
  }
  for (let i = 0; i < count; i++) {
    const a = (i + .5) * TAU / count, left = folds[i], right = folds[(i + 1) % count]
    const sun = .99 - .17 * cos(a) + .12 * sin(a * 5) + .05 * cos(a * 13)
    const inside = sin(a) < -.05
    const gold = inside ? (i < 31 ? 0xffb122 : 0xffcd31) : i < 7 ? 0xff8f1c : 0xffc22c
    const orange = i < 8 ? 0xe9550d : 0xfa8112
    const join = (j, ink, top, bottom) => g.face(ink,
      [left[j], right[j], right[j + 1], left[j + 1]], top * sun, bottom * sun)
    join(0, inside ? 0xffd849 : 0xffeb6d, 1.18, 1.04)
    join(1, gold, 1.25, .89)
    join(2, inside || i < 4 ? 0xfc8516 : gold, .94, .73)
    join(3, orange, .97, .65)
    g.face(0xce4c0e, [left[4], right[4], base], .91, .72)
    if (i % 3 === 1) {
      const tip = between(left[1], right[1], .58)
      const fold = between(left[2], right[2], .28)
      tip[2] += .7
      fold[2] += 1.34
      const ink = i % 6 === 1 ? 0xffdb3d : 0xff8c0c
      g.face(ink, [left[1], tip, fold, left[2]], 1.14, .94)
      g.face(ink, [left[2], fold, left[3]], 1, .82)
    }
  }
  g.oval(0x506f37, [base[0], base[1] - 2, z], [.21 * r, .103 * r, .12 * r], 8, 4, roll)
  if (opening < .24) return
  const core = [x + .47 * lean, y + h * .57, z + 4]
  for (let i = 0; i < 11; i++) {
    const a = i * 2.4, spread = cos(a) * r * .24
    const tip = [x + spread, y + (.108 + .083 * sin(a) + .045 * cos(i * .9)) * h + spread * roll,
      z + 4 + 8 * sin(a)]
    g.rod(0xffbf24, core, tip, .011 * r, .014 * r, 4)
    g.oval(i % 3 ? 0xffef7a : 0xffd83a, tip, [.032 * r, .069 * r, .034 * r], 5, 3, spread / r)
  }
}

// The divided leaves of the poppy are much smaller than the long blades
// beneath them. Split little alternating lobes off a single tapering stem.
function spray(g, from, to, reach, ink, lobes = 9) {
  stem(g, ink, 3.3, [from, to])
  const a = Math.atan2(to[1] - from[1], to[0] - from[0])
  for (let i = 0; i < lobes; i++) {
    const joint = between(from, to, .08 + i * .096)
    const angle = a + (i % 2 ? .84 : -.79) + .21 * sin(i * 2.3)
    const length = reach * (.86 + .23 * sin(i * 4.1))
    const tip = [joint[0] + length * cos(angle), joint[1] + length * sin(angle), joint[2] + 7 * cos(i)]
    blade(g, ink, joint, tip, length * .39, 3 * cos(i))
  }
  blade(g, ink, between(from, to, .84), between(from, to, 1.14), reach * .48, -2)
}

function poppies(g) {
  fan(g, [171, 370, -24], [
    [10, 193, -26, 51, 10, 0x2b6553], [111, 154, -22, 20, -1, 0x6a9d59],
    [141, 219, -18, 31, -2, 0x76ae60], [148, 142, -29, 16, 8, 0x366f56],
    [205, 209, -23, 24, 8, 0x3d8061], [315, 217, -21, 38, -6, 0x3f9270],
    [350, 252, -25, 34, 5, 0x2a624a], [426, 316, -25, 36, -22, 0x295747]
  ])
  spray(g, [130, 291, -36], [88, 126, -36], 29, 0x316551)
  blade(g, 0x477e6e, [99, 153, -36], [57, 76, -34], 14, -3)
  spray(g, [167, 306, -24], [230, 155, -26], 35, 0x2f6450, 8)
  spray(g, [213, 293, -16], [291, 178, -15], 27, 0x6d9745, 7)
  spray(g, [285, 320, -22], [435, 241, -25], 33, 0x398461, 8)
  const joint = [376, 263, -16]
  fan(g, joint, [
    [365, 227, -14, 11, -1, 0x568766], [395, 216, -16, 14, -3, 0x3c7658],
    [404, 232, -8, 11, -5, 0x3f765e], [434, 268, -13, 15, 4, 0x518969]
  ])
  spray(g, [104, 336, -15], [20, 243, -16], 34, 0x2b7755)
  stem(g, 0x8ea343, 4.8, [[174, 341, 0], [181, 282, 3], [173, 223, 2], [154, 158, 1], [154, 128, 0]])
  stem(g, 0x93ad4a, 4.6, [[230, 339, -1], [263, 275, 4], [343, 180, 0]])
  stem(g, 0x7d9b46, 4.2, [[144, 340, 0], [102, 233, 0]])
  stem(g, 0x719d43, 4.2, [[197, 338, 0], [233, 229, 4], [282, 79, 6]])
  poppy(g, [167, 47, 0], 79, 85, -9, .406, .134)
  poppy(g, [365, 121, 0], 63, 66, -17, .418, .36)
  poppy(g, [83, 169, 4], 48, 72, 16, .185, -.31)
  const bud = [279, 94, 3]
  blade(g, 0xe5a423, bud, [289, 35, 9], 27, -4)
  blade(g, 0x78a348, bud, [290, 31, 4], 32, 1, -.23)
  blade(g, 0x98b941, bud, [289, 34, 14], 19, -3, -.08)
  spray(g, [141, 341, 9], [131, 247, 9], 37, 0x609851)
  spray(g, [216, 342, 14], [202, 206, 9], 28, 0x418460)
  spray(g, [241, 341, 15], [355, 284, 12], 29, 0x296e55)
  spray(g, [206, 341, 22], [247, 232, 21], 21, 0x3b7855)
  fan(g, [212, 379, 14], [
    [148, 158, -3, 17, 4, 0x337556], [157, 237, 8, 11, -6, 0x609856],
    [278, 225, 13, 17, -13, 0x518762], [323, 266, 17, 18, 2, 0x1f5a4d],
    [390, 291, 22, 16, -16, 0x287a62]
  ])
  fan(g, [81, 370, 22], [
    [-30, 188, 9, 29, -4, 0x287b66], [-24, 269, 21, 62, 12, 0x104636],
    [-36, 309, 25, 40, 15, 0x1b5646], [20, 325, 31, 25, 20, 0x45875d]
  ])
  fan(g, [292, 381, 16], [
    [426, 305, 16, 53, -20, 0x225945], [459, 314, 22, 26, -16, 0x78a948],
    [405, 321, 10, 52, 8, 0x19513a]
  ])
}

// The summit flowers grow in the cracks between cool slate boulders.
function slate(g, [x, y, z], outline, edge) {
  const rim = outline.map(([u, v], i) => [u, v, z - 17 + 3 * sin(i * 2.7)])
  const shoulder = rim.map(([u, v], i) => [x + (u - x) * .8, y + (v - y) * .66, z + 4 * cos(i * 1.7)])
  const crown = [x, y, z + 8], back = [x, y, z - 31]
  for (let i = 0; i < rim.length; i++) {
    const j = (i + 1) % rim.length
    const slope = (y - (rim[i][1] + rim[j][1]) / 2) / 65
    const color = slope > .31 && rim[i][0] < x ? edge : slope > 0 ? 0x6e7891 : 0x31374a
    g.face(0x1b252d, [rim[i], rim[j], back], .9, .6)
    g.face(color, [rim[i], rim[j], shoulder[j], shoulder[i]], .96 + slope * .47, .77 + slope * .18)
    g.face(i % 3 ? 0x525871 : 0x484961, [shoulder[i], shoulder[j], crown], .87 + slope * .61, .75)
    if (slope > .21) {
      const lip = between(rim[j], shoulder[j], .17)
      lip[2] += 1.2
      g.face(edge, [rim[i], rim[j], lip], 1.53, 1.21)
    }
    if (i % 2) {
      const cleft = between(shoulder[i], crown, .73)
      cleft[2] += .68
      g.face(0x293540, [shoulder[i], between(shoulder[i], shoulder[j], .075), cleft], .88, 1.12)
    }
  }
}

function seedHead(g, path, tip) {
  const base = path.at(-1)
  stem(g, 0x747245, 3.2, [...path, tip])
  const dx = tip[0] - base[0], dy = tip[1] - base[1], length = Math.hypot(dx, dy)
  for (let i = 0; i < 6; i++) {
    const joint = between(base, tip, i * .125)
    for (const side of [-1, 1]) {
      const grain = between(base, tip, i * .125 + .3 + side * .032)
      const reach = side * length * (.169 - .011 * i)
      blade(g, side === 1 ? 0xc19553 : 0xe7be78, joint,
        [grain[0] - reach * dy / length, grain[1] + reach * dx / length, grain[2] + 3],
        length * .16, -side * 1.5, side * .13)
    }
  }
}

function daisies(g) {
  fan(g, [325, 299, -24], [
    [263, 74, -28, 8, 22, 0x778048], [291, 93, -19, 12, 17, 0x225356],
    [363, 97, -34, 7, -17, 0x246661], [461, 84, -17, 9, -23, 0x3d776b],
    [488, 123, -26, 9, -50, 0x7f8c52], [494, 152, -27, 11, -45, 0x2d7065],
    [488, 198, -26, 53, -13, 0x254850]
  ])
  fan(g, [275, 319, -23], [
    [89, 119, -25, 6, 3, 0x235550], [136, 136, -16, 35, 5, 0x254b46],
    [171, 147, -28, 6, 37, 0x1e5146], [210, 130, -29, 13, 31, 0x376e62],
    [259, 136, -17, 26, 7, 0x789049], [226, 145, -25, 12, 24, 0x2f695d],
    [251, 160, -14, 29, -6, 0x214f48], [337, 175, -22, 32, 7, 0x315c52],
    [374, 178, -12, 34, -1, 0x3e755e]
  ])
  seedHead(g, [[356, 206, -16], [350, 132, -15], [342, 109, -14], [330, 87, -12], [312, 66, -11]], [270, 15, -10])
  seedHead(g, [[341, 184, -21], [353, 119, -20], [368, 95, -16], [390, 78, -12]], [418, 38, -9])
  stem(g, 0x617443, 3.6, [[257, 266, -5], [205, 186, -1], [142, 128, 1]])
  stem(g, 0x31594b, 4, [[244, 278, -7], [215, 156, -1], [209, 105, 4]])
  stem(g, 0x3d6554, 4, [[172, 254, 1], [124, 165, 5]])
  stem(g, 0x64794b, 3.8, [[337, 244, -8], [374, 153, 2]])
  g.oval(0x897ea6, [139, 119, 2], [11, 16, 9], 8, 5, -.5)
  blade(g, 0x638252, [146, 135, 7], [128, 112, 11], 14, -4)
  blade(g, 0x2f6855, [146, 135, 8], [143, 110, 13], 14, 4)
  fan(g, [235, 326, -2], [
    [74, 244, 0, 6, 4, 0x778445], [84, 211, -9, 29, -1, 0x337665],
    [94, 192, -5, 6, 0, 0x336853], [138, 230, -9, 26, 11, 0x88904a],
    [152, 179, -4, 38, 7, 0x1b4546], [182, 178, -6, 46, 18, 0x367b6e],
    [151, 146, -9, 7, 32, 0x64814a], [311, 195, -1, 32, 15, 0x286357]
  ])
  fan(g, [326, 326, -6], [
    [208, 218, -5, 33, 14, 0x4f844f], [248, 185, -9, 30, 11, 0x28584f],
    [313, 182, 3, 32, -9, 0x34726c], [336, 175, 6, 31, -7, 0x1e504c],
    [399, 212, -5, 39, -16, 0x809149], [444, 164, 5, 43, -9, 0x316a65],
    [492, 185, 3, 44, -11, 0x417e54], [487, 218, 2, 49, -13, 0x295d59],
    [463, 242, 4, 51, 4, 0x1c4645], [502, 277, 9, 53, -16, 0x2d6559],
    [479, 310, 1, 64, 5, 0x142f3c], [470, 164, -6, 23, -13, 0x245443]
  ])
  slate(g, [165, 290, 10], [[57, 320], [85, 268], [121, 247], [191, 231], [213, 235],
    [244, 258], [270, 331], [99, 330]], 0xa6968c)
  slate(g, [365, 289, 7], [[259, 329], [289, 272], [328, 250], [369, 240], [418, 250],
    [447, 306], [438, 331]], 0x717e92)
  slate(g, [83, 313, 22], [[9, 323], [27, 303], [60, 290], [80, 289], [111, 295],
    [169, 332], [18, 329]], 0xb89179)
  fan(g, [137, 332, 26], [
    [50, 308, 24, 14, 9, 0x245745], [167, 279, 21, 9, -12, 0x62773d],
    [193, 305, 15, 21, -6, 0x223f41]
  ])
  fan(g, [267, 332, 19], [
    [155, 323, 22, 26, 6, 0x173a3d], [174, 315, 27, 19, 6, 0x38775b],
    [194, 277, 15, 26, 27, 0x225d4f], [225, 260, 22, 11, 16, 0x89914b],
    [260, 237, 10, 35, 18, 0x265b55], [321, 228, 22, 18, -16, 0x3f795f],
    [338, 270, 15, 28, -7, 0x376b60], [336, 302, 23, 23, -12, 0x30685e]
  ])
  fan(g, [365, 332, 22], [
    [348, 271, 23, 36, -13, 0x1d5047], [398, 263, 24, 42, 15, 0x226055],
    [423, 255, 22, 13, -13, 0x808846], [456, 286, 19, 33, -15, 0x366c4d],
    [481, 303, 26, 24, -12, 0x326d60]
  ])
  bloom(g, [124, 165, 19], 37, .69, -.33, 16, violet)
  bloom(g, [210, 105, 21], 60, .8, -.11, 20, violet)
  bloom(g, [374, 154, 18], 39, .66, .27, 17, violet)
}

export function create(name) {
  const g = craft()
  if (name === 'fern') fern(drawing(g, 336))
  if (name === 'paintbrush') paintbrush(drawing(g, 320))
  if (name === 'lupines') lupines(drawing(g, 355))
  if (name === 'poppies') poppies(drawing(g, 344))
  if (name === 'daisies') daisies(drawing(g, 348, 333))
  return g.mesh(false)
}
