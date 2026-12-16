import { Object3D } from 'three'
import { TAU } from '../route.js'
import { craft } from './craft.js'

const { cos, sin } = Math
const shift = ([x, y, z], u, v, w) => [x + u, y + v, z + w]
const between = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t)

function sequence(seed) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
}

// Sweep the same bark ridges around each bend in a limb. Each knot in the
// spine specifies x, y, z and radius. Smaller forks tuck into the parent.
function limb(g, spine, sides = 5) {
  let last
  for (let j = 0; j < spine.length; j++) {
    const p = spine[j], a = spine[j - 1] || p, b = spine[j + 1] || p
    const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2]
    const span = Math.hypot(dx, dy), length = Math.hypot(span, dz)
    const ring = []
    for (let i = 0; i < sides; i++) {
      const turn = TAU * i / sides + .13 * sin(j * 1.6)
      const r = p[3] * (1 + .09 * cos(i * 7.8 + j))
      const u = r * cos(turn), v = r * sin(turn)
      ring.push(shift(p, (dy * u - dx * v * dz / length) / span,
        (-dx * u - dy * v * dz / length) / span, v * span / length))
    }
    if (last) for (let i = 0; i < sides; i++) {
      const k = (i + 1) % sides
      const tone = .91 + .37 * sin(TAU * (i + .5) / sides + .68)
      const bark = i === 0 ? 0xb66c3d : i === 1 ? 0x864432 : i % 2 ? 0x633342 : 0x713637
      g.face(bark, [last[i], last[k], ring[k], ring[i]], .76 * tone, tone)
      if (sides >= 7 && (i + j) % 3 !== 1) {
        const ridge = between(last[i], ring[i], .48)
        const splinter = between(ridge, between(last[k], ring[k], .48), .27)
        const middle = between(a.slice(0, 3), p, .48)
        g.face(i < 2 ? 0xf3b767 : 0x482539,
          [last[i], ring[i], between(middle, splinter, 1.17)], .82, 1.1)
      }
    }
    last = ring
  }
  g.face(0x774032, last)
}

function roots(g, x, z, scale) {
  for (let i = 0; i < 5; i++) {
    const a = 1.257 * i + .26
    const foot = (r, h, thickness) => [x + scale * cos(a) * r, scale * h,
      z + scale * sin(a) * r, scale * thickness]
    limb(g, [foot(.007, .083, .012), foot(.048, .022, .017), foot(.089, -.014, .004)], 4)
  }
}

// A local frame tilted out of the branch for a single bloom or maple leaf.
function sprig([x, y, z], r, yaw, pitch) {
  const c = cos(yaw), s = sin(yaw), up = sin(pitch), front = cos(pitch)
  return (u, v, w) => {
    const d = w * front - v * up
    return [x + r * (u * c + d * s), y + r * (v * front + w * up), z + r * (d * c - u * s)]
  }
}

// Paired folds meet at a little notch in the outer edge of each petal.
function flower(g, p, r, ink, yaw, pitch) {
  const point = sprig(p, r, yaw, pitch)
  const eye = point(0, 0, .31)
  for (let i = 0; i < 5; i++) {
    const a = i * TAU / 5 + yaw
    const petal = (v, u, h) => point(v * cos(a) - u * sin(a), v * sin(a) + u * cos(a), h)
    const fold = petal(.91, 0, .28)
    for (const side of [-1, 1]) {
      g.face(ink, [p, petal(.52, side * .36, .23), petal(.97, side * .2, .39), fold],
        side === 1 ? .77 : .99, 1.32)
    }
    g.face(i % 2 ? 0xffc647 : 0xe28a35, [petal(.24, -.18, .14), petal(.24, .18, .14), eye])
  }
}

const sage = [0x426743, 0x678739, 0xb3b948, 0x859b3f]
const sumac = [0x912632, 0xcb3726, 0xe56031, 0xa5222b]

function autumnLeaf(g, ink, base, tip, width, roll) {
  const tilt = Math.atan2(tip[0] - base[0], tip[1] - base[1])
  const ridge = shift(between(base, tip, .51), 0, 0, .29 * width)
  const edge = (t, amount) => shift(between(base, tip, t), amount * cos(tilt) * cos(roll),
    -amount * sin(tilt) * cos(roll), amount * sin(roll))
  for (const side of [-1, 1]) {
    const r = width * side
    g.face(ink, [ridge, base, edge(.31, .74 * r), edge(.72, r), tip],
      side > 0 ? .49 : .72, side > 0 ? 1.05 : 1.54)
  }
}

function bush(g, random, x, z, height, inks, bloom) {
  const base = [x, -.015, z]
  for (let i = 0; i < 10; i++) {
    const a = i * 2.4, r = (.32 + .53 * random()) * height
    const tip = [x + cos(a) * r, height * (1.17 - .78 * r / height), z + sin(a) * r]
    const ink = inks[i % inks.length]
    if (inks === sumac) autumnLeaf(g, ink, base, tip, height * .185, a + .3)
    else g.leaf(ink, base, tip, .37 * height, a + .37, height * .07)
  }
  if (!bloom) return
  for (const side of [-1, 1]) {
    const p = [x + side * .31 * height, (.92 + side * .17) * height, z + .22 * height]
    g.rod(0x5d773d, base, p, .038 * height, .022 * height, 4)
    flower(g, p, height * .26, bloom, .3 * side, .53)
  }
}

function stone(g, x, z, w, h, d) {
  const outline = [[-1, .32], [-.47, 1], [.62, .87], [1, -.09], [.41, -.94], [-.75, -.72]]
  const tilt = sin(x * 27 + z * 15)
  const rim = (r, y) => outline.map(([u, v]) => [x + (r * u + .16 * v * tilt) * w,
    h * (y + .17 * tilt * u - .1 * v), z + (r * v - .22 * tilt * u) * d])
  const foot = rim(1, -.24), middle = rim(.93, .49), top = rim(.67, 1)
  for (let i = 0; i < outline.length; i++) {
    const k = (i + 1) % outline.length
    g.face(i % 2 ? 0x706058 : 0x796e62, [foot[i], foot[k], middle[k], middle[i]], .48, .96)
    g.face(i % 2 ? 0xa79b85 : 0xcabb95, [middle[i], middle[k], top[k], top[i]], .71, 1.1)
  }
  g.face(0xe3d6b0, top, 1.03, .79)
}

// The fork tips carry layers of scalloped foliage. Staggering the ridges,
// flaring the skirts and tipping each bunch opens windows onto the twigs.
function crown(g, random, paint, x, y, z, w, h, d, lean, pointed = false) {
  const [shadow, shade, color, light] = paint
  const point = (a, r, v) => [x + w * r * cos(a), y + h * v + lean * r * cos(a), z + d * r * sin(a)]
  const crest = point(4.1, .15, 1.03), base = point(2.1, .1, -.98)
  const count = w > .11 ? 16 : w > .07 ? 12 : 8
  const edge = [], rim = [], shoulder = []
  for (let i = 0; i < count; i++) {
    const a = TAU * (i + random() * .33) / count
    const rise = random() * .42, r = 1.01 - .13 * (i % 2) - .09 * random()
    shoulder.push(point(a + .14, r * .69, .65 + rise - .2 * (i % 2)))
    edge.push(point(a, r, rise - .24 + .14 * (i % 2)))
    rim.push(point(a - .1, r * .84, -.79 + .24 * (i % 2) + rise * .5))
  }
  for (let i = 0; i < count; i++) {
    const k = (i + 1) % count, glow = .81 + random() * .31
    g.face(light, [shoulder[i], shoulder[k], crest], glow, 1.13)
    g.face(color, [edge[i], edge[k], shoulder[k], shoulder[i]], glow * .84, glow * 1.32)
    g.face(shade, [rim[i], rim[k], edge[k], edge[i]], glow * .71, glow * 1.32)
    g.face(shadow, [rim[i], rim[k], base], glow, .69)
    if (i % 2) continue

    // The overhanging cuts follow the growing edge. They wrap right around
    // the bunch, so its contour breaks up from the side as well as the front.
    const a = TAU * i / count, s = sin(a), c = cos(a)
    const spray = (p, r, u, v, t) => shift(p, r * w * (t * c - u * s),
      r * h * v, r * d * (t * s + u * c))
    const fold = random() > .62 ? shoulder[i] : edge[i]
    const r = .73 + random() * .56, skew = .25 * sin(i * 1.1 + x * 27)
    const paper = fold === edge[i] ? color : light
    const notch = spray(fold, r, skew * .6, pointed ? .44 : .23, .105)
    const chin = spray(fold, r, 0, -.14, .075)
    for (const side of [-1, 1]) {
      const outside = spray(fold, r, .27 * side + skew * .38, .045, -.012)
      const tip = spray(fold, r, .14 * side + skew, .24 + random() * .12 - side * skew * .6, .056)
      if (pointed) g.face(paper, [fold, outside, tip, notch], .76, side < 0 ? 1.36 : .96)
      else {
        g.face(paper, [fold, outside, tip], .88, 1.23)
        g.face(paper, [chin, outside, tip, notch], .77, 1.08)
      }
    }
  }
  return edge
}

const blush = [0xb84c6d, 0xe7778d, 0xffacb6, 0xffddd0]
const rose = [0xa03b5b, 0xd2617e, 0xf28da0, 0xffbcb9]
const pearl = [0xd46174, 0xf08a9b, 0xffc3c2, 0xffefda]

function sakura(g, random) {
  // The cherry leans left of the centre of its illustration. Preserve the
  // high open fork and the small, low bough reaching out to the right.
  roots(g, -.238, 0, 1)
  limb(g, [[-.24, -.046, 0, .067], [-.237, .03, 0, .043], [-.229, .11, -.01, .033],
    [-.25, .191, 0, .037], [-.283, .267, .01, .032], [-.28, .35, .016, .024],
    [-.303, .47, .036, .016], [-.278, .684, -.022, .005]], 9)
  limb(g, [[-.25, .177, 0, .027], [-.188, .241, -.016, .023], [-.16, .363, -.032, .017],
    [-.105, .434, -.042, .014], [-.04, .544, -.093, .01], [-.02, .692, -.105, .004]], 7)
  limb(g, [[-.16, .363, -.032, .013], [-.193, .481, -.105, .011], [-.161, .641, -.17, .006]])
  limb(g, [[-.04, .544, -.093, .008], [.025, .595, -.087, .006], [.112, .626, -.034, .002]])
  limb(g, [[-.279, .332, .015, .019], [-.332, .491, -.081, .017],
    [-.35, .627, -.126, .012], [-.31, .772, -.117, .004]])
  limb(g, [[-.339, .559, -.094, .012], [-.411, .616, -.16, .008],
    [-.489, .63, -.155, .005], [-.59, .66, -.105, .002]])
  limb(g, [[-.244, .164, .007, .028], [-.317, .251, .043, .024], [-.394, .296, .059, .017],
    [-.483, .322, .047, .013], [-.586, .344, .058, .006], [-.688, .409, .116, .002]], 7)
  limb(g, [[-.483, .322, .047, .011], [-.49, .413, .082, .009], [-.572, .534, .105, .003]])
  limb(g, [[-.483, .322, .047, .008], [-.439, .389, -.023, .005], [-.439, .528, -.071, .002]])
  limb(g, [[-.276, .317, .026, .014], [-.337, .39, .142, .011], [-.451, .492, .207, .004]])
  limb(g, [[-.327, .38, .125, .009], [-.302, .43, .214, .006], [-.222, .495, .258, .003]])
  limb(g, [[-.259, .175, .01, .021], [-.193, .251, .06, .017], [-.103, .296, .089, .012],
    [-.002, .327, .132, .008], [.097, .34, .127, .005], [.213, .367, .107, .002]], 6)
  limb(g, [[-.103, .296, .089, .009], [-.08, .372, .068, .008], [.045, .485, .033, .004]])
  limb(g, [[.097, .34, .127, .004], [.144, .405, .098, .003], [.139, .493, .029, .002]])
  limb(g, [[-.102, .433, -.043, .01], [-.043, .483, -.009, .007], [.117, .501, .037, .003]])
  limb(g, [[-.318, .249, .047, .006], [-.377, .327, .074, .002]], 4)
  limb(g, [[-.483, .321, .047, .005], [-.478, .292, .056, .002]], 4)
  limb(g, [[-.351, .626, -.124, .008], [-.393, .681, -.093, .003]], 4)
  limb(g, [[-.04, .544, -.093, .006], [-.017, .532, .029, .002]], 4)

  function blossom(ink, x, y, z, w, h, d, lean, clusters = 1) {
    const edge = crown(g, random, ink, x, y, z, w, h, d, lean)
    for (let i = 0; i < clusters; i++) {
      const turn = i === 0 ? .11 + random() * .26 : .55 + random() * .39
      const p = edge[Math.floor(turn * edge.length)]
      const yaw = (.25 - turn) * TAU
      const radius = Math.min(.023, w * .32)
      flower(g, p, radius, 0xffefde, yaw, .32)
      if (clusters > 1) flower(g, shift(p, radius, radius * .83, 0),
        radius * .73, 0xffd8c6, yaw - .42, .64)
    }
  }
  // Back crown, sunlit ridge, then two lower sprays that frame the trunk.
  blossom(rose, -.389, .629, -.14, .161, .071, .129, .023, 0)
  blossom(rose, -.186, .635, -.204, .12, .088, .107, .015)
  blossom(blush, -.592, .666, -.096, .079, .048, .077, -.003)
  blossom(blush, -.491, .697, -.131, .147, .063, .109, .034, 2)
  blossom(pearl, -.373, .741, -.114, .118, .061, .104, .028)
  blossom(blush, -.287, .775, -.057, .095, .048, .092, .012)
  blossom(blush, -.287, .658, -.005, .108, .059, .112, -.021)
  blossom(pearl, -.149, .708, -.082, .083, .058, .115, -.001)
  blossom(blush, -.058, .692, -.122, .119, .062, .102, -.032, 2)
  blossom(blush, .079, .617, -.079, .099, .048, .088, .026)
  blossom(rose, -.581, .47, -.009, .124, .071, .113, .029)
  blossom(rose, -.424, .506, -.048, .129, .094, .138, .021)
  blossom(blush, -.604, .544, .075, .086, .062, .081, .01)
  blossom(pearl, -.489, .55, .124, .118, .051, .109, .016, 2)
  blossom(blush, -.647, .44, .119, .078, .059, .079, .023)
  blossom(rose, -.611, .384, .073, .102, .038, .07, .019)
  blossom(blush, -.521, .42, .155, .089, .061, .105, .024)
  blossom(pearl, -.342, .568, .068, .115, .064, .123, .018)
  blossom(blush, -.391, .483, .195, .127, .071, .107, .026, 2)
  blossom(rose, -.297, .405, .193, .083, .054, .09, .021)
  blossom(blush, -.242, .482, .235, .112, .076, .101, .046, 2)
  blossom(pearl, -.166, .554, .146, .089, .058, .093, .026)
  blossom(blush, -.013, .525, .028, .102, .046, .108, .024)
  blossom(rose, .083, .455, -.015, .155, .063, .129, -.024, 0)
  blossom(blush, .074, .499, .084, .092, .066, .109, .025, 2)
  blossom(blush, .178, .475, .042, .091, .057, .096, -.027)
  blossom(rose, .015, .355, .163, .072, .049, .079, .023)
  blossom(blush, .194, .37, .123, .067, .036, .073, -.013)
  blossom(rose, -.477, .302, .051, .033, .025, .041, -.009)
  blossom(rose, -.38, .332, .075, .036, .028, .04, -.004)

  bush(g, random, -.316, .021, .047, sage, 0xffb7a9)
  bush(g, random, -.158, -.009, .038, sage, 0xffd6c5)
}

const garnet = [0x6e2029, 0x982324, 0xb92c24, 0xdf502c]
const scarlet = [0x7d2525, 0xaa221b, 0xdd371b, 0xf46425]
const copper = [0x932826, 0xc8451d, 0xe7671d, 0xff9929]
const honey = [0x9c4821, 0xda7719, 0xffb52a, 0xffdf65]

// Mirror one serrated margin about the midrib. The folds radiate from
// the twig, with the two outer lobes curling back towards the stem.
const mapleEdge = [[0, 1, .24], [.145, .712, .084], [.274, .79, .14], [.215, .429, .02],
  [.581, .66, .19], [.516, .416, .05], [.788, .463, .1], [.634, .239, .013],
  [.866, .176, .138], [.55, .083, .043], [.44, -.071, .11]]

function mapleLeaf(g, p, r, ink, turn, yaw) {
  const point = sprig(p, r, yaw, .25)
  for (const side of [-1, 1]) {
    let last
    for (const [u, v, d] of mapleEdge) {
      const next = point(u * side * cos(turn) + v * sin(turn), v * cos(turn) - u * side * sin(turn), d)
      if (last) g.face(ink, [last, next, p], (side > 0 ? 1.04 : 1.38) - 1.75 * d, .66)
      last = next
    }
  }
}

function maplepass(g, random) {
  // The gold behind the large vermilion maple belongs to a second tree.
  limb(g, [[-.162, -.045, -.082, .035], [-.17, .117, -.102, .019], [-.193, .217, -.103, .015],
    [-.181, .292, -.11, .013], [-.232, .383, -.088, .01], [-.267, .601, -.052, .003]], 7)
  limb(g, [[-.193, .217, -.103, .012], [-.249, .284, -.069, .009],
    [-.319, .326, -.049, .005], [-.347, .479, -.037, .003]])
  limb(g, [[-.181, .292, -.11, .01], [-.161, .36, -.143, .008], [-.1, .48, -.126, .003]])
  limb(g, [[-.169, .138, -.1, .007], [-.118, .212, -.03, .004], [-.097, .266, -.013, .002]])
  roots(g, .009, .004, .91)
  limb(g, [[.009, -.04, .004, .066], [.004, .05, .004, .037], [.014, .185, .007, .034],
    [.004, .305, .014, .029], [-.019, .38, .029, .023], [-.003, .517, .009, .018],
    [-.035, .628, .006, .008], [.005, .79, -.046, .003]], 9)
  limb(g, [[.007, .257, .013, .019], [.057, .399, -.02, .018], [.111, .493, -.05, .014],
    [.101, .607, -.079, .011], [.068, .726, -.097, .006], [.086, .864, -.112, .003]], 7)
  limb(g, [[.109, .499, -.053, .011], [.179, .541, -.112, .006], [.247, .672, -.141, .003]])
  limb(g, [[-.006, .352, .026, .015], [-.085, .43, .034, .012], [-.107, .525, .018, .009],
    [-.187, .633, -.016, .005], [-.139, .754, -.035, .003]])
  limb(g, [[-.004, .366, .024, .014], [-.106, .43, .011, .01],
    [-.196, .464, .007, .007], [-.266, .519, .053, .002]])
  limb(g, [[-.107, .43, .011, .009], [-.176, .509, .058, .006], [-.191, .629, .084, .003]])
  limb(g, [[.009, .263, .019, .019], [.048, .315, .05, .013], [.153, .357, .074, .011],
    [.212, .406, .082, .008], [.286, .427, .057, .005], [.372, .498, .024, .002]], 6)
  limb(g, [[.155, .357, .072, .007], [.223, .405, .154, .005], [.287, .413, .181, .002]])
  limb(g, [[.213, .405, .077, .006], [.299, .482, -.045, .005], [.326, .664, -.076, .002]])
  limb(g, [[-.018, .382, .031, .01], [-.038, .476, .13, .008], [-.053, .605, .19, .002]])

  function leaves(ink, x, y, z, w, h, d, lean, accents = 1) {
    const edge = crown(g, random, ink, x, y, z, w, h, d, lean, true)
    for (let i = 0; i < accents; i++) {
      const turn = random() * .44 + .5 * i
      const p = edge[Math.floor(turn * edge.length)]
      const r = Math.min(.053, .47 * w)
      const yaw = (.25 - turn) * TAU
      const lean = .88 * sin(x * 53 + y * 47)
      mapleLeaf(g, p, r, ink === honey ? 0xffde6b : 0xffa53d, lean, yaw)
      mapleLeaf(g, p, r * .66, ink === copper ? 0xfa6723 : 0xf68723, lean + 1.3, yaw + .42)
    }
  }
  leaves(copper, -.291, .391, -.111, .131, .091, .122, -.031)
  leaves(honey, -.327, .501, -.034, .112, .115, .108, .022, 2)
  leaves(honey, -.263, .584, -.089, .117, .098, .112, .043)
  leaves(honey, -.296, .434, .016, .124, .074, .087, -.004)
  leaves(scarlet, -.144, .375, -.057, .111, .068, .098, .038)
  leaves(copper, -.153, .417, .032, .071, .045, .075, .022)

  leaves(garnet, -.116, .605, -.123, .153, .116, .14, .026, 0)
  leaves(scarlet, -.12, .727, -.079, .133, .096, .126, .042)
  leaves(copper, -.091, .764, -.01, .118, .08, .093, .034)
  leaves(garnet, .065, .716, -.132, .171, .123, .119, .056)
  leaves(scarlet, .066, .813, -.092, .138, .089, .118, .024)
  leaves(copper, .105, .876, -.107, .118, .055, .111, .009, 2)
  leaves(honey, .074, .898, -.065, .079, .039, .075, -.006)
  leaves(scarlet, .237, .702, -.126, .136, .103, .099, .043)
  leaves(copper, .295, .699, -.042, .113, .093, .117, -.05, 2)
  leaves(copper, .176, .689, .049, .104, .078, .105, -.022)
  leaves(garnet, .197, .55, -.022, .119, .102, .122, .015)
  leaves(scarlet, .345, .544, .024, .089, .068, .092, .023)
  leaves(garnet, .273, .465, .064, .103, .06, .109, .015)
  leaves(copper, .251, .477, .148, .055, .044, .064, .009)
  leaves(scarlet, .174, .435, .096, .061, .05, .055, -.019)
  leaves(garnet, -.092, .561, .059, .165, .087, .136, -.026)
  leaves(scarlet, -.182, .613, .115, .072, .061, .084, .031)
  leaves(garnet, .031, .598, .143, .133, .084, .094, .014)
  leaves(scarlet, -.034, .694, .126, .137, .091, .126, -.009, 2)
  leaves(scarlet, -.049, .504, .172, .099, .071, .082, -.025)
  leaves(copper, -.082, .543, .208, .067, .052, .059, .003)

  // A few late leaves are still hanging from the exposed lower twigs.
  function twig(a, b, c, turn) {
    limb(g, [[...a, .0044], [...b, .0032], [...c, .0015]], 4)
    mapleLeaf(g, b, .036, 0xec5924, turn - 1, .2)
    mapleLeaf(g, c, .042, 0xffb334, turn, -.36)
    mapleLeaf(g, c, .031, 0xed6521, turn + .87, .46)
  }
  twig([.013, .172, .027], [.056, .227, .059], [.12, .235, .099], 1.06)
  twig([.046, .216, .052], [.083, .268, .088], [.155, .29, .113], .69)
  twig([.157, .359, .075], [.184, .387, .119], [.252, .408, .172], 1.15)
  twig([.284, .427, .059], [.339, .393, .074], [.39, .401, .108], 1.2)
  twig([-.169, .133, -.097], [-.155, .195, -.052], [-.16, .233, -.034], -.43)
  twig([-.197, .465, .011], [-.235, .498, .038], [-.27, .532, .064], -.94)
  stone(g, -.111, .046, .086, .068, .077)
  stone(g, -.226, .067, .072, .033, .058)
  stone(g, .098, .044, .062, .035, .055)
  bush(g, random, -.18, .107, .107, sage, 0xff862d)
  bush(g, random, -.226, .132, .047, sage, 0xf6b444)
  bush(g, random, .104, .096, .074, sage, 0xff8d2e)
  mapleLeaf(g, [-.097, .266, -.013], .038, 0xffab29, .61, .17)
  mapleLeaf(g, [-.109, .029, .115], .045, 0xf38925, -.76, .39)
  mapleLeaf(g, [.039, .008, .065], .039, 0xe35a23, .66, -.42)
}

// A larch bough hangs in an arc and turns up at the very tip. A folded
// golden ridge separates two combs of needles, with ochre underneath.
function bough(g, random, p, a, reach, drop, width, bright) {
  const c = cos(a), s = sin(a), depth = .014 + .12 * reach
  const curl = .12 + random() * .18
  const point = (t, u, v) => {
    const along = reach * t, across = width * u
    const fall = 1 - (1 - t) ** 2 - curl * Math.max(0, 3.3 * t - 2.3) ** 2
    return shift(p, along * c - across * s, depth * v - drop * fall, along * s + across * c)
  }
  const gold = bright ? 0xffcd3b : 0xeaaa23
  const amber = bright ? 0xd58020 : 0xb66a21
  const steps = reach > .141 ? 4 : 3
  for (const side of [-1, 1]) {
    let rim = point(0, side * .09, -.1), ridge = point(0, 0, .42), low = point(0, 0, -.48)
    for (let i = 1; i <= steps; i++) {
      const t = i / steps, end = i === steps
      const r = (.95 - t * .4) * sin(t * Math.PI) ** .64
      const edge = point(t, side * r, end ? .26 : -.26)
      const top = end ? edge : point(t, 0, .47 - t * .24)
      const bottom = end ? edge : point(t, 0, -.73 + t * .21)
      const needle = point(t + .038, side * (r + .17 + random() * .16), .018 + random() * .31)
      g.face(gold, [ridge, rim, needle, edge], .98, side > 0 ? 1.18 : .95)
      g.face(amber, [needle, rim, low, edge], 1.48, .68)
      if (!end) {
        g.face(gold, [ridge, top, edge], 1.28, .7)
        g.face(amber, [low, bottom, edge], .54, .93)
        if (steps === 4) {
          const spur = point(t + .11, side * (r + .15), .28)
          g.face(0xffde53, [needle, edge, spur], .84, 1.25)
          g.face(gold, [edge, top, spur], .82, 1.17)
        }
      }
      ridge = top
      rim = edge
      low = bottom
    }
  }
}

function larch(g, random, x, z, height, radius, levels) {
  const axis = t => [x - .019 * t + .008 * sin(6 * t), height * t, z + .014 * sin(4 * t)]
  const trunk = [-.04, .14, .38, .59, .83, .99].map(t => [...axis(t), .022 * (1.1 - t)])
  limb(g, trunk, 7)
  for (let i = 0; i < levels; i++) {
    const tier = i / (levels - 1), t = .329 + tier * (.736 - .126 * tier)
    const length = radius * (1 - .86 * tier ** 1.14)
    const count = i >= levels - 2 ? 4 : i < 3 ? 7 : 6
    for (let j = 0; j < count; j++) {
      const a = TAU * j / count + i * 2.4 + random() * .19
      const reach = length * (.83 + random() * .22)
      const drop = height * (.066 + .14 * reach) * (.93 + random() * .21)
      bough(g, random, axis(t + .018 * random()), a, reach, drop, reach * .405,
        i > .5 * levels || random() > .49)
    }
  }
  g.leaf(0xffce45, axis(.904), axis(1.02), .03, .36, .006)
  g.leaf(0xe9951d, axis(.91), shift(axis(.993), -.019, 0, -.02), .028, -.87, .005)
}

function goldenlarch(g, random) {
  larch(g, random, -.049, -.053, .932, .278, 9)
  larch(g, random, .201, -.085, .739, .196, 7)
  stone(g, -.016, .073, .15, .152, .082)
  stone(g, -.092, .133, .094, .088, .068)
  stone(g, .045, .156, .101, .055, .055)
  stone(g, -.277, .172, .091, .043, .061)
  stone(g, -.159, .207, .066, .036, .057)
  stone(g, .172, .201, .092, .05, .051)
  stone(g, .289, .129, .057, .04, .047)

  for (const [x, z, h] of [[-.197, .161, .213], [-.238, .023, .171], [-.29, .097, .149],
    [-.221, .128, .122], [-.037, .222, .057], [.134, .13, .168], [.244, .036, .201],
    [.269, .086, .137], [.099, .161, .09]]) {
    bush(g, random, x, z, h, sumac)
  }
  bush(g, random, -.269, .202, .091, sumac, 0xff8c3d)
  bush(g, random, -.006, .232, .079, sage, 0xf2742b)
  bush(g, random, .221, .17, .09, sage, 0xffac36)
  bush(g, random, .132, .161, .095, sumac, 0xf86629)
}

// Iris standards stand upright behind the throat. The falls arch out over
// the sepals and curl down. Each station gives a centre, half-width and roll.
const standard = [
  [0, 0, -.05, .064, 0], [0, .27, -.22, .176, 0], [.02, .56, -.39, .305, -.12],
  [.048, .77, -.371, .343, -.07], [.012, .914, -.29, .254, -.03], [-.06, 1, -.205, .122, .11]
]
const wing = [
  [0, 0, .014, .04, -.79], [.151, .234, -.015, .137, -.68], [.347, .408, -.082, .228, -.71],
  [.454, .547, -.043, .259, -.74], [.533, .672, .098, .193, -.8], [.594, .743, .2, .111, -.64]
]
const fall = [
  [0, -.07, 0, .034, 0], [0, -.029, .218, .126, -.08], [.02, -.071, .426, .24, -.1],
  [.03, -.206, .563, .368, -.16], [.007, -.441, .578, .309, .07], [-.035, -.582, .474, .159, .18]
]
const outerFall = [
  [0, 0, .06, .039, 1.31], [.254, .088, .11, .131, 1.31], [.519, .143, .157, .209, 1.48],
  [.769, .116, .203, .237, 1.15], [.934, -.05, .16, .246, .75], [.941, -.268, .094, .119, .29]
]
const violet = [0x52307a, 0x654195, 0x865fb9, 0xaf8cd4, 0xd2b1e5]
const lilac = [0x6f418c, 0x945ab1, 0xbb86cc, 0xd7a8dc, 0xf2d7e7]
const indigo = [0x693997, 0x7351a9, 0x7551ad, 0x5d398b, 0x532b80]

function petal(g, point, path, side, paint, phase) {
  let last
  const folds = [-1, -.78, -.51, -.24, 0, .24, .45, .77, 1]
  for (let j = 0; j < path.length; j++) {
    const [x, y, z, w, angle] = path[j]
    const row = folds.map((t, i) => {
      const scallop = .031 * sin(phase + i * 1.94 + j) * (j / 5) ** 2
      const bias = .084 * sin(phase + j * .93) * t * t
      const crease = w * (.21 * (1 - i % 2) + .19 * t * t + bias)
      const along = w * t * (1 + bias)
      return point(side * (x + along * cos(angle) - scallop * sin(angle)),
        y + along * sin(angle) + scallop * cos(angle), z + crease)
    })
    if (last) for (let i = 0; i < row.length - 1; i++) {
      const tone = (.72 + .42 * (i % 2)) * (i === 7 || i === 0 ? 1.31 : 1)
      const gradient = paint === indigo && j > 2 ? -.13 : .2
      g.face(paint[j - 1], [last[i], last[i + 1], row[i + 1], row[i]],
        tone * (1 - gradient), tone * (1 + gradient))
      if (j === 3 && i % 3 === 1) {
        const ridge = between(last[i], last[i + 1], .18)
        const glint = shift(ridge, 0, 0, .004)
        g.face(paint[4], [last[i], glint, row[i]], .42, 1.03)
      }
    }
    last = row
  }
}

function beard(g, point, side, path) {
  // Ivory veins frame the raised, saffron-coloured signal on each fall.
  const vein = (i, t, depth) => {
    const [x, y, z, w, a] = path[i]
    return point(side * (x + t * w * cos(a)), y + t * w * sin(a), z + w * .26 + depth)
  }
  for (const s of [-1, 1]) {
    const a = vein(0, 0, .044), b = vein(1, .61 * s, .016), c = vein(2, .36 * s, .013)
    const d = vein(2, 0, .029), tip = vein(3, 0, .011)
    g.face(0xffefd0, [a, b, c, d], 1.14, .93)
    g.face(0xfff0d1, [d, c, tip], 1.07, .72)
    g.face(0xffead5, [b, c, vein(3, s * .52, -.014)], 1.08, .81)
    g.face(0xffb420, [a, vein(1, .31 * s, .036), vein(2, .15 * s, .035), d], .84, 1.35)
    g.face(0xffd640, [d, vein(2, .15 * s, .035), between(d, tip, .59)], .94, 1.44)
    if (path === fall) {
      g.face(0xffdf91, [a, vein(2, .69 * s, .015), vein(3, .47 * s, -.004)], 1.09, .87)
      g.face(0xfff6d8, [d, vein(3, .19 * s, .012), vein(4, .37 * s, .006)], 1, .87)
    }
  }
}

function iris(g, p, r, yaw, pitch, tilt, paint, phase) {
  const place = sprig(p, r, yaw, pitch)
  const point = (x, y, z) => place(x * cos(tilt) - y * sin(tilt), x * sin(tilt) + y * cos(tilt),
    z + .22 * x * sin(phase) + .029 * sin(3 * x))
  petal(g, point, standard, 1, paint, phase)
  for (const side of [-1, 1]) {
    petal(g, point, wing, side, paint, phase + side)
    petal(g, point, outerFall, side, indigo, phase * side)
    beard(g, point, side, outerFall)
    g.leaf(0xb791d7, p, point(.394 * side, .245, .266), r * .136, .27 * side, .022 * r)
  }
  petal(g, point, fall, 1, indigo, phase)
  beard(g, point, 1, fall)
  g.leaf(0xffcc38, point(0, -.02, .1), point(.05, .13, .25), r * .087, -.13, r * .017)
}

// The sword leaves bend through the clump in depth. A stiff central keel
// and a narrow band of lighter paper run almost the full length of each.
function sword(g, base, tip, width, arch, roll, ink) {
  const dx = tip[0] - base[0], dy = tip[1] - base[1]
  let last
  for (let i = 0; i <= 5; i++) {
    const t = i / 5, bend = 4 * t * (1 - t)
    const a = Math.atan2(dx * (.48 + 1.04 * t), dy + (4 - 8 * t) * arch)
    const p = shift(between(base, tip, t), -.13 * bend * dx, bend * arch, .038 * bend)
    const r = width * (.23 + .28 * sin(3.25 * t))
    const vein = (u, v) => shift(p, r * u * cos(roll) * cos(a),
      -r * u * cos(roll) * sin(a), r * (v + u * sin(roll)))
    const row = [vein(-1, 0), vein(0, .35), vein(.76, .05), vein(1, 0)]
    if (last) for (let j = 0; j < 3; j++) {
      const tone = (j === 0 ? .74 : 1.09) * (.53 + .75 * t)
      const cut = i === 5 ? [last[j], last[j + 1], tip] : [last[j], last[j + 1], row[j + 1], row[j]]
      g.face(j === 2 ? 0xb7be59 : ink, cut, tone - .13, tone)
    }
    last = row
  }
}

function irises(g, random) {
  const green = [0x326242, 0x577c3b, 0x7c963b, 0x438157]
  function stalk(x, z, p) {
    const foot = [x, -.034, z]
    const bend = shift(between(foot, p, .56), .021, 0, -.038)
    g.rod(0x527338, foot, bend, .019, .014, 6)
    g.rod(0x7f993f, bend, p, .015, .012, 6)
    for (const s of [-1, 1]) {
      const start = between(bend, p, .53)
      g.leaf(s > 0 ? 0x759842 : 0x527638, start, shift(p, s * .073, -.039, -.024), .072, s * .47, .014)
    }
  }
  function fan(x, z, blades) {
    for (const [u, v, w, arch] of blades) {
      const width = .065 + random() * .047
      const base = [x + (random() - .5) * .083, -.033, z + (random() - .5) * .1]
      sword(g, base, [u, v, w], width, arch, random() * 1.86 - .93, green[Math.floor(random() * 4)])
    }
  }
  fan(-.482, -.052, [[-.856, .426, -.044, .052], [-.721, .286, .053, .08], [-.7, .476, -.112, .034],
    [-.56, .586, -.211, .065], [-.393, .512, -.183, .023], [-.298, .418, .079, .034]])
  fan(-.164, -.033, [[-.527, .571, -.079, .064], [-.371, .657, -.127, .033], [-.181, .73, -.18, .041],
    [.044, .651, -.18, .052], [.063, .765, -.106, .042], [.151, .412, -.138, .038]])
  fan(.26, -.081, [[.021, .56, -.149, .031], [.128, .51, -.214, .069], [.309, .598, -.218, .03],
    [.442, .491, -.11, .034], [.598, .458, .007, .079], [.703, .363, -.04, .109]])
  fan(.489, -.02, [[.362, .533, -.034, .018], [.577, .529, -.111, .048], [.761, .619, -.081, .051],
    [.869, .396, .017, .058], [.781, .361, .093, .069], [.871, .153, .08, .071]])

  for (const [x, z, tip] of [[-.341, -.13, [-.579, .752, -.095]], [.319, -.094, [.156, .824, -.102]]]) {
    const start = shift(tip, .054, -.147, -.018)
    stalk(x, z, start)
    for (let i = 0; i < 3; i++) {
      const a = TAU * i / 3
      g.leaf(violet[2 + i], start, shift(tip, .021 * cos(a), -.013 * i, .024 * sin(a)), .076, a, .009)
      g.leaf(green[1 + i], start, shift(tip, .045 * cos(a) + .013, -.04, .047 * sin(a)), .05, a, .018)
    }
  }
  function bloom(x, z, p, radius, yaw, pitch, tilt, paint) {
    stalk(x, z, p)
    iris(g, p, radius, yaw, pitch, tilt, paint, random() * TAU)
  }
  bloom(-.124, -.014, [-.216, .665, -.001], .256, -.049, .123, .13, violet)
  bloom(.371, -.037, [.489, .518, .005], .201, .19, .22, -.12, violet)
  bloom(-.465, .072, [-.607, .356, .129], .165, -.27, .19, .245, violet)
  bloom(.017, .081, [.122, .391, .142], .178, .083, .17, -.066, lilac)
  fan(-.206, .094, [[-.626, .154, .155, .065], [-.437, .288, .149, .022], [-.318, .372, .172, .031],
    [-.022, .506, .105, .079], [.082, .149, .256, .04], [-.148, .22, .251, .036]])
  fan(.344, .129, [[.004, .137, .235, .057], [.27, .29, .185, .054], [.383, .374, .089, .026],
    [.559, .276, .19, .049], [.711, .149, .16, .052], [.54, .108, .214, .054]])
  fan(-.462, .104, [[-.873, .153, .19, .054], [-.799, .083, .234, .029], [-.296, .19, .21, .02]])
  fan(.027, .115, [[-.127, .148, .237, .031], [.074, .259, .146, .026], [.235, .118, .242, .037]])
  bush(g, random, -.474, .236, .087, sage, 0xffb4ac)
  bush(g, random, .588, .145, .111, sage, 0xffc1c1)
}

const makers = { sakura, maplepass, goldenlarch, irises }
let cherryGeometry

export function create(name) {
  // The two campus cherries share the static buffers but are culled and
  // shadowed independently on opposite sides of the school.
  if (name === 'sakura' && cherryGeometry) {
    const tree = new Object3D()
    tree.geometry = cherryGeometry
    tree.style = { cast: true }
    return tree
  }
  const g = craft()
  makers[name](g, sequence(162))
  const part = g.mesh()
  if (name === 'sakura') cherryGeometry = part.geometry
  return part
}
