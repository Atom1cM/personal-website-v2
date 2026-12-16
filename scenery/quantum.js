import { Group } from 'three'
import { TAU } from '../route.js'
import { craft } from './craft.js'

const bark = 0x53271e, umber = 0x743522, cedar = 0xa74428
const oak = 0xc27538, straw = 0xffca72, honey = 0xe79c48
const spruce = 0x103b38, slate = 0x164b49, iron = 0x253233

// The pinnae fan out along a bowed central rib. The last pair folds
// towards the tip while the first pair hangs down over the edge of the pot.
function frond(g, [x, y, z], [dx, dy, dz], ink, pairs = 7) {
  const span = Math.hypot(dx, dy, dz)
  const bend = .32 * Math.abs(dx) + .1 * span
  const along = t => [x + dx * t, y + dy * t + bend * 4 * t * (1 - t), z + dz * t + span * .08 * t * (1 - t)]
  const rib = (t, side) => {
    const p = along(t)
    const slope = dy + bend * (4 - 8 * t)
    const r = side * (.023 - .016 * t) * span / Math.hypot(dx, slope)
    return [p[0] - slope * r, p[1] + dx * r, p[2] + .012 * span]
  }
  for (let i = 0; i <= pairs; i++) {
    const a = i / (pairs + 1), b = (i + 1) / (pairs + 1)
    g.face(0xb2cc48, [rib(a, -1), rib(a, 1), rib(b, 1), rib(b, -1)], .56 + a * .5, .73 + b * .5)
    if (!i) continue
    for (const side of [-1, 1]) {
      const blade = t => {
        const edge = rib(t, side * (.62 + 4.1 * Math.sin(t * Math.PI)))
        edge[2] -= span * .043
        return edge
      }
      g.face(ink, [rib(a, side), rib(b, side), blade(b), blade(a)], .89, side < 0 ? .57 : 1.16)
      const t = a + side * .013
      const slope = dy + bend * (4 - 8 * t)
      const length = Math.hypot(dx, slope)
      const fan = Math.sin(.22 + t * 2.87) ** .65
      const out = span * fan * .164
      const ahead = span * (.085 + .087 * fan)
      const base = along(t)
      g.leaf(ink, base, [
        base[0] + (dx * ahead - side * slope * out) / length,
        base[1] + (slope * ahead + side * dx * out) / length,
        base[2] + span * (.03 * side + .05 * (1 - t))
      ], span * (.053 + .086 * fan), side * (.54 - .36 * t), span * .024)
    }
  }
  g.leaf(ink, along(.82), along(1.056), span * .087, -.3, span * .025)
}

// Both banks are cut from the same grey-green basalt. The breaks on the
// shoulders of a stone continue into the folded edge of its moss cap.
function crag(g, x, y, z, rx, h, rz, seed, moss = 0) {
  const count = 8
  const rock = [0x565a50, 0x6d6755, 0x424f48, 0x686c59]
  const rings = []
  for (let i = 0; i < count; i++) {
    const a = i * TAU / count + seed * .38
    const r = 1 + .076 * Math.sin(i * 33 + seed)
    const u = Math.cos(a) * r, v = Math.sin(a) * r
    const lip = .977 - .081 * Math.abs(u) + .039 * Math.sin(13 * a)
    const cap = Math.min(.186, .069 / h)
    const cut = (radius, level) => [x + rx * (radius * u + .12 * level * Math.sin(seed)),
      y + h * level, z + rz * (radius * v - .09 * level)]
    rings.push([
      cut(.9, 0), cut(1, .32 + .14 * Math.cos(3 * a)),
      cut(.74, lip - cap * .63), cut(.89, lip - cap * (1 + .48 * Math.sin(5 * a))),
      cut(.81, lip), cut(.6, lip + .054)
    ])
  }
  for (let i = 0; i < count; i++) {
    const a = rings[i], b = rings[(i + 1) % count]
    const ink = rock[(seed + i) % 4]
    g.face(ink, [a[0], b[0], b[1], a[1]], .43, .86)
    g.face(ink, [a[1], b[1], a[2]], .87, 1.03)
    g.face(ink, [b[1], a[2], b[2]], 1.19, .97)
    if (moss) {
      g.face(0x405321, [a[2], b[2], b[3], a[3]], .59, .75)
      g.face(moss, [a[3], b[3], b[4], a[4]], .53, .87)
      g.face(moss, [a[4], b[4], b[5], a[5]], .93, 1.26)
    } else g.face(0x858069, [a[2], b[2], b[5], a[5]], .74, 1.24)
    g.face(moss || 0x827e65, [a[5], b[5], [x, y + h, z]], 1.16, 1.3)
  }
}

function rosette(g, x, y, z, r) {
  for (let i = 0; i < 7; i++) {
    const a = i * TAU / 7 + .18
    const h = i % 2 ? .92 : .54
    const d = i % 2 ? .57 : 1
    g.leaf([0x789f33, 0xb0bd34, 0x507d2b][i % 3], [x, y, z],
      [x + r * d * Math.cos(a), y + r * h, z + r * d * Math.sin(a)], r * .52, Math.sin(a) * .77, r * .085)
  }
}

function fiddlehead(g, x, y, z, h, direction) {
  const path = [[0, 0], [-.037, .26], [.016, .51], [.067, .71]]
  for (let i = 0; i <= 16; i++) {
    const a = i * TAU / 12, r = .161 - i * .008
    path.push([.205 - r * Math.cos(a), .839 + r * Math.sin(a)])
  }
  const edge = (i, side) => {
    const [u, v] = path[i]
    const p = path[Math.max(0, i - 1)], q = path[Math.min(path.length - 1, i + 1)]
    const dx = q[0] - p[0], dy = q[1] - p[1]
    const scale = .044 * (1 - .024 * i) * side / Math.hypot(dx, dy)
    return [x + (u - dy * scale) * h * direction, y + (v + dx * scale) * h,
      z + h * (.004 * i + (side ? 0 : .037))]
  }
  for (let i = 1; i < path.length; i++) {
    for (const side of [-1, 1]) {
      g.face(side > 0 ? 0x91ad31 : 0xd3d64a,
        [edge(i - 1, side), edge(i, side), edge(i, 0), edge(i - 1, 0)], .72, 1.17)
    }
  }
}

function trillium(g, x, y, z, size, tilt) {
  const heart = [x, y, z]
  const stem = [x - .41 * size, y - 2.2 * size, z - size * .4]
  g.rod(0x5d862c, stem, heart, size * .092, size * .064, 5)
  for (const side of [-1, 1]) {
    g.leaf(side > 0 ? 0x387e38 : 0x589333, stem, [x + side * 1.31 * size, y - .31 * size, z - .03],
      1.19 * size, side * .48, .21 * size)
    g.leaf(0x699f3c, stem, [x + side * .59 * size, y - .67 * size, z + .047], size, -.5 * side, size * .064)
  }
  for (let i = 0; i < 3; i++) {
    const a = tilt + i * TAU / 3
    const at = (u, v, lift) => [x + size * (u * Math.cos(a) - v * Math.sin(a)),
      y + size * (u * Math.sin(a) + v * Math.cos(a)), z + size * lift]
    g.leaf(0x54853b, at(0, 0, -.27), at(-1.12, 0, -.12), size * .57, i * .31, size * .09)
    const crease = at(.63, 0, .045)
    const tip = at(1, .045, .24)
    for (const side of [-1, 1]) {
      const edge = at(.54, .435 * side, .19), corner = at(.84, .342 * side, .24)
      g.face(0xffe5a8, [heart, at(.25, .255 * side, .092), edge, crease], .85, 1.27)
      g.face(side > 0 ? 0xfffae0 : 0xffefca, [crease, edge, corner, at(.96, .172 * side, .26), tip], 1.16, 1.03)
    }
  }
  g.oval(0xffb422, [x, y, z + size * .14], [size * .223, size * .223, size * .13], 7, 4)
}

function swordfern() {
  const g = craft()
  crag(g, -.47, -.06, -.042, .496, .542, .31, 5, 0x83a132)
  crag(g, -.027, -.06, -.159, .404, .586, .305, 8, 0x91ab35)
  crag(g, .201, -.06, .046, .464, .465, .232, 3, 0x73962e)
  crag(g, .637, -.055, -.01, .311, .334, .237, 1, 0x83a437)
  for (const [i, [x, z, r, h]] of [
    [-.827, .115, .151, .139], [-.556, .173, .224, .154], [-.379, .184, .124, .232],
    [-.076, .204, .192, .146], [.104, .213, .128, .093], [.317, .173, .139, .143],
    [.562, .18, .214, .178], [.822, .128, .126, .142]
  ].entries()) crag(g, x, -.055, z, r, h, .122, i + 3)
  const green = 0x458639, lime = 0x88ae36, fern = 0x609933
  for (const [x, y, z, dx, dy, dz, ink] of [
    [-.421, .422, -.09, -.376, .424, -.066, lime],
    [-.513, .392, .025, -.112, .394, .046, fern],
    [-.456, .435, -.051, -.462, .31, .06, fern],
    [-.439, .422, -.04, -.385, .212, .113, green],
    [-.345, .437, .022, -.222, .434, -.07, 0xa4bc38],
    [-.517, .423, .097, -.323, .057, .08, fern],
    [-.369, .427, .059, .251, .369, -.028, green],
    [-.198, .445, -.102, .31, .368, -.046, fern],
    [-.203, .429, -.05, -.036, .306, -.083, green],
    [.106, .429, -.132, .286, .338, -.079, green],
    [.146, .411, -.055, .419, .122, .021, lime],
    [.226, .351, -.074, .408, .343, .047, fern],
    [.299, .338, .007, .336, .167, .038, lime],
    [.514, .229, .021, .311, .096, .053, fern],
    [.568, .212, .012, .316, -.019, .016, green]
  ]) frond(g, [x, y, z], [dx, dy, dz], ink)
  fiddlehead(g, -.268, .45, .067, .406, -1)
  fiddlehead(g, -.278, .433, .087, .272, 1)
  fiddlehead(g, .417, .314, .086, .231, 1)
  for (const [x, y, z, r] of [
    [-.57, .385, .162, .219], [-.302, .424, .127, .151], [-.089, .407, .097, .143],
    [.34, .321, .157, .172], [.606, .189, .153, .161], [.772, .176, .109, .131],
    [-.814, .058, .189, .125], [-.316, .025, .283, .149], [.259, .022, .288, .106]
  ]) rosette(g, x, y, z, r)
  trillium(g, .208, .688, .052, .147, .221)
  trillium(g, -.047, .593, .146, .107, -.112)
  trillium(g, -.004, .7, .117, .077, .42)
  return g.mesh()
}

function cascadeBanks(g) {
  // Recess the upper pool into the cliff. The lower shelf steps forward
  // and to the left, with a tooth of rock breaking through its spillway.
  crag(g, .006, -.061, -.323, .408, .794, .198, 1)
  crag(g, -.098, -.057, -.139, .426, .474, .24, 3)
  crag(g, -.035, -.053, .102, .079, .408, .089, 6)
  crag(g, -.317, -.06, -.182, .195, .707, .19, 2, 0x809e31)
  crag(g, -.462, -.056, -.022, .192, .49, .16, 4, 0x799831)
  crag(g, -.535, -.063, .124, .17, .32, .14, 8, 0x76932c)
  crag(g, -.54, -.058, .264, .131, .204, .091, 2)
  crag(g, .335, -.062, -.211, .241, .881, .239, 5, 0x91ae36)
  crag(g, .413, -.052, -.026, .217, .636, .219, 9, 0x739532)
  crag(g, .295, -.065, .012, .245, .527, .177, 4, 0x8ba236)
  crag(g, .33, -.063, .131, .245, .347, .182, 1, 0x799e34)
  crag(g, .377, -.057, .243, .183, .204, .128, 5, 0x8eac39)
  crag(g, .189, -.056, .266, .106, .148, .095, 9)
  crag(g, .5, -.055, .178, .105, .152, .102, 6)
  const lime = 0x97ba36, leaf = 0x579335
  for (const [x, y, z, dx, dy, dz, ink] of [
    [-.343, .554, -.099, -.153, .105, .032, leaf],
    [-.288, .59, -.177, .091, .139, -.052, 0x669e3b],
    [-.462, .364, .026, -.146, .1, .052, leaf],
    [.336, .774, -.228, -.163, .116, -.028, lime],
    [.321, .775, -.14, -.153, .046, .053, leaf],
    [.362, .769, -.123, .057, .126, .028, 0x7daa38],
    [.333, .774, -.226, .113, .143, -.025, leaf],
    [.411, .778, -.122, .221, .057, .013, 0x6d9c33],
    [.322, .447, .033, .183, .134, .025, lime],
    [.327, .438, .119, -.144, .069, .046, leaf],
    [.418, .498, -.038, .175, .053, .015, leaf],
    [.269, .231, .224, -.156, .066, .024, leaf],
    [.326, .2, .233, .139, .078, .025, 0x7bad32],
    [.309, .235, .163, -.081, .149, .032, lime],
    [.348, .224, .177, .172, .047, .051, leaf]
  ]) frond(g, [x, y, z], [dx, dy, dz], ink, 6)
  for (const [x, y, z, r] of [
    [-.322, .607, -.047, .119], [-.47, .406, .062, .104], [-.548, .236, .182, .098],
    [.433, .755, -.053, .105], [.254, .427, .121, .114], [.403, .47, .133, .082],
    [.445, .488, .067, .095], [.192, .246, .164, .088], [.296, .219, .212, .076],
    [.173, .042, .326, .082], [.478, .051, .257, .091]
  ]) rosette(g, x, y, z, r)
  fiddlehead(g, -.312, .576, -.043, .138, -1)
  fiddlehead(g, .307, .429, .102, .105, -1)
  fiddlehead(g, .402, .725, -.022, .128, -1)
  for (const [x, y, z] of [[.286, .81, -.058], [.324, .218, .274], [.403, .197, .263]]) {
    rosette(g, x, y - .053, z - .023, .083)
    g.leaf(0x397133, [x, y - .061, z - .03], [x + .034, y + .062, z - .019], .068)
    for (let i = 0; i < 3; i++) {
      const a = i * TAU / 3
      const point = [x + .019 * Math.cos(a), y + .019 * Math.sin(a), z + .011 * i]
      g.oval(i === 1 ? 0xf16023 : 0xce3019, point, [.019, .021, .019], 6, 3)
      g.face(0xffc754, [[point[0] - .011, point[1] + .005, point[2] + .015],
        [point[0], point[1] + .013, point[2] + .012], [point[0] - .001, point[1] + .003, point[2] + .02]])
    }
  }
}

const ice = 0xf4ffec, mist = 0xc2f3e6, surf = 0x86ded8, teal = 0x319eb1
const upper = { x: -.194, y: .707, z: -.06, width: .354 }
const lower = { x: -.427, y: .389, z: .145, width: .514 }
const drop = .254, drift = -.069, reach = .081

function curtain(g, tier) {
  const { x, y, z, width } = tier
  const seams = [0, .032, .08, .112, .174, .207, .254, .327, .362, .416, .497,
    .546, .592, .647, .688, .775, .813, .869, .928, .958, 1]
  const inks = [teal, mist, ice, surf, 0x43b9c6, ice, surf, 0x54c2cc, mist, 0x95e1d3,
    ice, 0x66cbd3, surf, 0x48b5c0, 0x277e97, mist, teal, 0x4abec8, ice, 0x228297]
  // The current rounds the crest, fans across the drop, then kicks
  // forward into the next pool. Alternate ridges pick up the sun.
  const profile = [
    [.08, .067, -.236], [.049, .066, -.122], [.027, .06, -.067],
    [.009, .046, -.026], [0, 0, 0], [-.012, -.086, .027],
    [-.037, -.182, .058], [drift, -drop, reach],
    [-.088, tier === upper ? -.276 : -.325, .136], [-.113, tier === upper ? -.281 : -.363, .188]
  ]
  function point(i, row) {
    const [u, v, d] = profile[row]
    const wave = Math.sin(i * 13.57) * .009
    const ripple = Math.sin(i * .624 + row * 1.324 + y * 6)
    return [x + width * seams[i] + u + ripple * .013,
      y + v + wave * .62, z + d + (i % 2 ? .009 : -.004) + wave * .37]
  }
  const shades = [.72, .98, 1.22, 1.04, .96, 1.08, .84, 1.1, 1.19, .94]
  for (let i = 0; i < inks.length; i++) {
    for (let k = 0; k < profile.length - 1; k++) {
      if (tier === lower && i === 14 && k >= 3) continue
      const ink = k === 0 ? 0x399eab : k === 2 && i % 4 !== 0 ? ice : inks[i]
      const a = point(i, k), b = point(i + 1, k), c = point(i + 1, k + 1), d = point(i, k + 1)
      g.face(ink, [a, b, c, d], shades[k], shades[k + 1])
      if (k >= 3 && k < 8 && (k + i * 3) % 5 === 2) {
        const split = (p, q, t) => p.map((n, j) => n + (q[j] - n) * t + (j === 2 ? .002 : 0))
        g.face(i % 3 ? ice : teal, [split(a, b, .08), split(a, b, .76), split(a, c, .94)])
      }
    }
  }
  for (const i of tier === lower ? [0, 14, 15, 20] : [0, 20]) {
    const back = k => {
      const [a, b, c] = point(i, k)
      return [a + .012, b - .049, c - .077]
    }
    for (let k = i === 14 || i === 15 ? 3 : 0; k < 8; k++) {
      g.face(0x1a758e, [back(k), back(k + 1), point(i, k + 1), point(i, k)], .49, 1.1)
    }
  }
  // White seams caught along the top fold, interrupted over dark flumes.
  for (const [i, j] of [[0, 8], [9, 13], [15, 19]]) {
    const a = point(i, 2), b = point(j, 2)
    g.face(ice, [[a[0], y + .069, a[2]], [b[0], y + .069, b[2]],
      [a[0] + .052, y + .066, a[2] + .023]])
  }
}

function current(tier, period, phase) {
  const g = craft()
  for (let i = 0; i < 14; i++) {
    const u = (i + .42) / 14
    if (tier === lower && u > .68 && u < .78) continue
    const x = tier.width * u
    const y = .035 * Math.sin(11 * i + phase)
    const r = .004 + .003 * (i % 3)
    const h = .016 + .009 * (i % 4)
    const at = (s, t) => [x + s * r - t * h * drift / drop, y + h * t, 0]
    g.face(i % 4 === 1 ? teal : ice, [at(-.7, -.2), at(0, -1), at(.52, .3), at(.33, 1)], .97, 1.25)
  }
  const streaks = g.mesh(false)
  // Scale along the falling sheet, so both ends disappear into it on
  // each pass. The cusps stay on the surface as the water accelerates.
  streaks.rotation.x = -Math.atan2(reach, drop)
  function move(seconds) {
    const t = seconds / period + phase
    const a = t - Math.floor(t)
    const travel = .047 + .919 * a * (.58 + .42 * a)
    streaks.position.set(tier.x + drift * travel, tier.y - drop * travel, tier.z + reach * travel + .014)
    streaks.scale.y = Math.sin(a * Math.PI)
  }
  return { streaks, move }
}

function crest(g, x, y, z, r, h, side) {
  const ring = (u, v, radius) => {
    const a = x + side * r * u, b = y + h * v, c = z + v * .37 * r
    return [[a - r * radius, b, c], [a, b, c + r * radius * .74],
      [a + r * radius, b, c], [a, b, c - r * radius * .7]]
  }
  const base = ring(0, 0, 1), neck = ring(.12, .66, .684), lip = ring(.52, .943, .427)
  const tip = [x + side * r * 1.43, y + h * .893, z + r * .564]
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4
    g.face(i % 2 ? mist : surf, [base[i], base[j], neck[j], neck[i]], .75, 1.06)
    g.face(i % 2 ? ice : mist, [neck[i], neck[j], lip[j], lip[i]], .86, 1.16)
    g.face(ice, [lip[i], lip[j], tip], .94, 1.16)
  }
}

function froth(g) {
  const moving = craft()
  // Fold the wash back into the falling water. A ragged, much lower
  // edge at the front spreads the impact over the surface of the pool.
  function wash(x, y, z, width, h, count) {
    let previous
    for (let i = 0; i <= count; i++) {
      const a = x + width * i / count
      const u = Math.sin(i * 5.58), v = Math.cos(i * 8.89)
      const rise = h * (.86 + .19 * u + .24 * v) * (i && i !== count ? 1 : .28)
      const fold = [
        [a, y, z + h * (1.39 + .29 * v)],
        [a - .07 * h, y + .41 * rise, z + h * (.79 + .17 * u)],
        [a + .13 * h * u, y + rise, z + h * .18 * v],
        [a, y + .24 * rise, z - h * .94]
      ]
      if (previous) {
        const [front, ridge, top, back] = previous
        g.face(i % 3 ? mist : ice, [front, fold[0], fold[1], ridge], .74, 1.07)
        g.face(i % 2 ? ice : mist, [ridge, fold[1], top], .97, 1.16)
        g.face(i % 3 ? mist : surf, [fold[1], fold[2], top], .92, 1.14)
        g.face(surf, [top, fold[2], fold[3], back], 1.23, .77)
      }
      previous = fold
    }
  }
  wash(-.307, .441, .06, .463, .043, 16)
  wash(-.63, .009, .317, .743, .096, 24)
  for (let i = 0; i < 8; i++) {
    const x = -.259 + i * .051
    const y = .447 + .006 * Math.sin(i * 3.2)
    crest(g, x, y - .002, .06, .042, .039 + .02 * Math.sin(7.3 * i), i % 2 ? 1 : -1)
  }
  for (let i = 0; i < 11; i++) {
    const x = -.551 + .059 * i
    const z = .328 + .024 * Math.cos(i * 9)
    const h = .077 + .021 * Math.sin(17 * i)
    crest(g, x, .013, z + .026, .059, h * 1.16, i % 2 ? 1 : -1)
    if (i % 2 || i === 0 || i === 10) {
      crest(moving, x, .026, z - .017, .077, .117 + .039 * Math.sin(i * 7), i >= 5 ? 1 : -1)
      const r = i % 3 ? .007 : .011
      moving.oval(ice, [x + .027 * Math.sin(i * 4), .114 + h, z], [r, r * 1.74, r], 5, 3, .86 * Math.cos(i * 2))
    }
  }
  // Fractured rings of outwash run out over the lake surface.
  for (let i = 0; i < 4; i++) {
    const radius = .304 + i * .064
    const rim = (a, r) => [-.228 + Math.cos(a) * r, .023 - i * .004, .284 + Math.sin(a) * r * .53]
    for (let j = 0; j < 15; j++) {
      const a = j * TAU / 30, b = (j + 1) * TAU / 30
      if ((j + 2 * i) % 6 === 0) continue
      g.face([mist, ice, surf, teal][i], [rim(a, radius), rim(b, radius),
        rim(b, radius - .029), rim(a, radius - .024 - .022 * Math.sin(j))])
    }
  }
  return moving.mesh(false)
}

function cascade() {
  const bank = craft()
  cascadeBanks(bank)
  curtain(bank, upper)
  curtain(bank, lower)
  const high = current(upper, .76, .19)
  const low = current(lower, .68, .67)
  const foam = froth(bank)
  const root = new Group()
  root.add(bank.mesh(), high.streaks, low.streaks, foam)
  root.userData.animate = seconds => {
    high.move(seconds)
    low.move(seconds)
    const swell = Math.sin(TAU * seconds / 1.17)
    foam.scale.y = .89 + .143 * swell + .048 * Math.sin(seconds * 11)
    foam.position.x = swell * .009
    foam.position.z = .008 * Math.sin(seconds * 6.8)
  }
  root.userData.animate(0)
  return root
}

// The race is centred just in front of the west wall. The projecting
// boards dip into it while the two cheeks of the wheel stay clear.
const axle = [-.344, .267, .036]

function waterwheel() {
  const { face, turn, mesh } = craft()
  const count = 16
  const step = TAU / count
  const polar = (a, r, z) => [r * Math.cos(a), r * Math.sin(a), z]

  // A stave is a solid board cut along a radius. The paddle ends stand
  // proud of both rims, so the buckets have depth even seen from below.
  function stave(a, r, end, half, back, front, wood, grain) {
    const c = Math.cos(a), s = Math.sin(a)
    const at = (u, v, z) => [c * u - s * v, s * u + c * v, z]
    const corners = z => [at(r, -half, z), at(end, -half, z), at(end, half, z), at(r, half, z)]
    const near = corners(front), far = corners(back)
    face(wood, near, .74, 1.23)
    face(umber, far)
    for (let k = 0; k < 4; k++) {
      const j = (k + 1) % 4
      face(k === 1 ? honey : wood, [far[k], far[j], near[j], near[k]], .39, k === 2 ? .98 : .69)
    }
    if (!grain) return
    const thread = (t, v) => at(r + (end - r) * t, half * v, front + .001)
    face(straw, [thread(.08, .82), thread(1, .69), thread(1, .94), thread(.38, .98)])
    face(0x93441d, [thread(.24, -.13), thread(.52, -.33), thread(.96, -.19), thread(.5, -.12)])
    face(honey, [thread(.51, .22), thread(.79, .08), thread(.94, .32)])
  }

  for (const side of [-1, 1]) {
    const z = side * .058
    turn('z', 0, 0, z, [
      [-.013, .176], [-.013, .228, umber], [.008, .228, bark], [.012, .224, honey],
      [.012, .181, 0x803c20], [.009, .176, honey], [-.013, .176, umber]
    ], count * 2, true)
    for (let i = 0; i < 8; i++) {
      stave(i * 2 * step, .026, .19, .016, z - .012, z + .008, side > 0 ? oak : 0x934825, side > 0)
    }
  }

  for (let i = 0; i < count; i++) {
    const a = i * step
    stave(a, .2, .27, .015, -.059, .059, i % 2 ? 0xcc8033 : 0xb6692b, true)
    // The iron bolts and the joins between the cut planks rotate with
    // the rim. Taper the grain around each bolt like a little wood knot.
    const at = (t, r, z = .071) => polar(a + t * step, r, z)
    for (const s of [-1, 1]) {
      const edge = s * .477
      face(i % 2 ? 0xdd8d3b : 0xc77834,
        [at(0, .182), at(edge, .182), at(edge, .222), at(0, .222)], .79, 1.18)
      face(straw, [at(0, .219), at(edge, .218), at(edge, .222, .072), at(0, .222, .072)])
      face(0x9b4c25, [at(s * .04, .189, .072), at(s * .38, .193, .072), at(s * .44, .196, .072)])
    }
    const [x, y] = at(0, .202)
    turn('z', x, y, 0, [[.071, .008], [.074, .006, bark], [.074, 0, iron]], 6, true)
    face(straw, [at(-.045, .204, .075), at(.026, .205, .075), at(-.025, .207, .075)])
  }

  turn('z', 0, 0, 0, [
    [-.084, 0], [-.084, .047, bark], [-.068, .055, oak], [.067, .055, umber],
    [.073, .062, bark], [.08, .056, honey], [.08, .048, straw], [.084, .044, iron],
    [.084, .02, iron], [.087, .018, bark], [.094, .015, oak], [.094, 0, straw]
  ], 8, true)
  for (let i = 0; i < 4; i++) {
    const [x, y] = polar(i * TAU / 4, .033)
    turn('z', x, y, 0, [[.086, .004], [.086, 0, honey]], 5, true)
  }
  const wheel = mesh()
  wheel.position.set(...axle)
  return wheel
}

// A pitch is laid out between two lines in plan. Each course tilts up
// from the roof deck, leaving a dark cut edge above the course below.
function shingles(g, eave, ridge, rows, columns, shade) {
  const at = (u, t, lift = 0) => {
    const mix = k => (eave[0][k] * (1 - u) + eave[1][k] * u) * (1 - t)
      + (ridge[0][k] * (1 - u) + ridge[1][k] * u) * t
    return [mix(0), .57 + .323 * t + lift, mix(1)]
  }
  const edge = h => [at(0, 0, h), at(1, 0, h), at(1, 1, h), at(0, 1, h)]
  const top = edge(0), bottom = edge(-.022)
  g.face(0x0b302f, top, shade * .63)
  g.face(bark, bottom, .53)
  // The projecting ridge timber covers the join between roof decks.
  for (const i of [0, 1, 3]) {
    const j = (i + 1) % 4
    g.face(spruce, [bottom[i], bottom[j], top[j], top[i]], .62, 1.12)
  }
  for (let row = 0; row < rows; row++) {
    const t = row / rows, next = (row + 1) / rows
    const offset = (row % 2) * .5
    const base = (.82 + .37 * t) * shade
    for (let i = 0; i < columns + offset; i++) {
      const a = Math.max(0, (i - offset + .012) / columns)
      const b = Math.min(1, (i + 1 - offset - .012) / columns)
      const k = base * (1 + .13 * Math.sin(13 * row + 4 * i))
      const left = at(a, t, .009), right = at(b, t, .009)
      g.face(slate, [left, right, at(b, next, .001), at(a, next, .001)], k * 1.24, k * .76)
      g.face(0x0c2a2d, [at(a, t), at(b, t), right, left], .72, 1.07)
      if ((row * 3 + i) % 4 === 1) {
        g.face(0x4e8980, [left, right, at(a, t + .046 / rows, .009)], k * .83)
      }
    }
  }
}

function roof(g) {
  // The two roofs meet at a pair of valleys running out to the wheel.
  const hip = [-.425, -.27], apex = [.274, -.27]
  const west = [-.594, -.009], north = [-.594, -.531]
  shingles(g, [west, [-.064, -.009]], [hip, apex], 8, 8, 1)
  shingles(g, [north, [-.064, -.531]], [hip, apex], 6, 6, .85)
  shingles(g, [[-.064, -.009], [-.064, .168]], [apex, [.274, .168]], 8, 4, .72)
  shingles(g, [[.612, -.531], [.612, .168]], [[.274, -.531], [.274, .168]], 8, 7, 1.08)
  g.face(spruce, [[-.064, .57, -.531], [.274, .893, -.531], [.274, .893, -.27]], .73, 1.16)
  const hipPoint = (t, s, lift = 0) => [-.594 + .169 * t, .57 + .323 * t + lift, -.27 + s * .261 * (1 - t)]
  for (let i = 0; i < 7; i++) {
    const a = i / 7, b = (i + 1) / 7
    const row = [hipPoint(a, -1, .007), hipPoint(a, 1, .007), hipPoint(b, 1)]
    if (i < 6) row.push(hipPoint(b, -1))
    g.face(slate, row, 1.12, .67)
    g.face(spruce, [hipPoint(a, -1), hipPoint(a, 1), row[1], row[0]], .63)
  }
  for (const z of [-.531, -.009]) {
    g.beam(0x316961, [-.595, .574, z], [-.425, .895, -.27], .018)
    g.beam(0x204e48, [-.065, .575, z], [.274, .892, -.27], .014)
  }
  g.beam(0x346760, [-.427, .893, -.27], [.274, .893, -.27], .023)
  g.beam(0x346760, [.274, .893, -.535], [.274, .893, .175], .027)
  g.beam(0x598e77, [-.426, .905, -.27], [.274, .905, -.27], .006)
  g.box(0x1a423d, -.595, -.06, .551, .571, -.02, -.005)
  g.box(oak, -.579, -.06, .542, .552, -.034, -.01)
  for (let i = 0; i < 6; i++) {
    const x = -.533 + i * .083
    g.beam(0x90491f, [x, .541, .001], [x, .596, -.127], .025, .022)
  }
  for (const s of [-1, 1]) {
    const x = .274 + s * .338
    g.bar(bark, .274, .831, x - s * .04, .539, .045, .156, .052)
    g.bar(oak, .274, .843, x - s * .032, .547, .028, .168, .042)
    g.bar(straw, .274, .86, x - s * .022, .553, .016, .174, .041)
    g.bar(spruce, .274, .886, x, .565, .038, .18, .026)
    g.bar(0x548572, .274, .901, x, .58, .007, .181, .015)
  }
  g.turn('z', .274, .868, 0, [[.165, .021], [.184, .021, spruce], [.184, .006, spruce],
    [.186, .006, honey], [.186, 0, straw]], 8)
}

function chimneyAndDormer(g) {
  const { box, panel, face } = g
  // Staggered fired brick above a sheet of folded copper flashing.
  box(0x763d29, -.32, -.212, .72, .93, -.274, -.194)
  for (let row = 0; row < 5; row++) {
    const y = .795 + row * .024
    const seam = row % 2 ? -.25 : -.283
    panel(0xa54328, -.32, seam - .0015, y, y + .0215, -.192, .87, 1.08)
    panel(0xbb5530, seam + .0015, -.212, y, y + .0215, -.192, .9, 1.14)
    face(0xd16a3a, [[-.21, y, -.274], [-.21, y, -.194],
      [-.21, y + .0215, -.194], [-.21, y + .0215, -.274]], .76, 1.22)
  }
  box(0x264f46, -.332, -.2, .79, .805, -.264, -.182)
  box(0x8c3824, -.333, -.199, .907, .928, -.287, -.181)
  box(0xd87139, -.34, -.192, .928, .949, -.294, -.174)
  face(bark, [[-.319, .95, -.274], [-.21, .95, -.274], [-.21, .95, -.194], [-.319, .95, -.194]])

  box(0x753724, -.411, -.209, .624, .705, -.129, -.033)
  box(0x613025, -.404, -.216, .641, .705, -.043, -.023)
  panel(0xffbb53, -.394, -.226, .651, .694, -.022, 1.42, .55)
  for (let i = 1; i < 4; i++) box(iron, -.397 + .042 * i, -.391 + .042 * i, .65, .695, -.024, -.018)
  box(bark, -.394, -.226, .673, .678, -.024, -.017)
  box(oak, -.41, -.208, .638, .645, -.048, -.014)
  box(honey, -.42, -.197, .701, .71, -.052, -.01)
  for (let i = 0; i < 3; i++) {
    const z = -.005 - i * .049, y = .711 + .017 * i
    face(slate, [[-.429, y, z], [-.191, y, z], [-.191, y + .014, z - .05], [-.429, y + .014, z - .05]], 1.37, .74)
    box(spruce, -.429, -.191, y - .006, y, z - .008, z)
  }
}

function building(g) {
  const { box, face, panel } = g
  // Foundation blocks break bond at the corner of the projecting gable.
  box(0x5c4741, -.521, .531, -.056, .089, -.483, -.099)
  box(0x5c4741, .001, .537, -.056, .089, -.1, .082)
  const stone = [0x8d7261, 0x9a7964, 0xb28b6d, 0x947360]
  for (let row = 0; row < 2; row++) {
    const y = row ? .036 : -.043
    for (const [a, z] of [[-.521, -.099], [.001, .082]]) {
      for (let i = 0; i < 4 + row; i++) {
        const x = a + .133 * (i - .5 * row)
        box(stone[(i + 2 * row) % 4], Math.max(a - .002, x - .002), Math.min(a + .53, x + .127),
          y, row ? .081 : .032, z - .04, z + .007 + .004 * Math.sin(i * 5))
      }
    }
    for (let i = 0; i < 4; i++) {
      const z = -.483 + i * .141
      box(stone[(i + row) % 4], .51, .544, y, row ? .081 : .032, z, z + .137)
    }
    for (let i = 0; i < 3; i++) {
      const z = -.483 + i * .128
      box(stone[(i + 2 * row) % 4], -.529, -.508, y, row ? .081 : .032, z, z + .124)
    }
  }

  box(bark, -.517, .53, .078, .556, -.485, -.109)
  box(umber, .007, .531, .08, .556, -.48, .048)
  box(bark, -.532, .532, .08, .103, -.496, -.086)
  box(umber, -.008, .543, .079, .108, -.149, .093)
  // The lower lip of each clapboard stands proud of the one underneath.
  for (let i = 0; i < 9; i++) {
    const y = .104 + i * .05
    const wood = [0x9c3d25, 0x8f3524, 0xa64726][i % 3]
    face(wood, [[-.517, y, -.094], [.014, y, -.094], [.014, y + .047, -.107], [-.517, y + .047, -.107]], 1.13, .74)
    panel(wood, -.517, .53, y, y + .047, -.487, .87, .53)
    for (const s of [-1, 1]) {
      const x = s > 0 ? .531 : -.517, z = s > 0 ? .078 : -.109
      face(wood, [[x + .012 * s, y, -.485], [x + .012 * s, y, z],
        [x + .002 * s, y + .047, z], [x + .002 * s, y + .047, -.485]], 1.07, .61)
    }
    if (i === 0 || i > 6) {
      face(cedar, [[.011, y, .084], [.528, y, .084], [.528, y + .047, .073], [.011, y + .047, .073]], 1.33, .84)
    }
  }
  for (const x of [-.518, -.022]) box(umber, x, x + .039, .084, .543, -.133, -.085)
  for (const x of [.002, .504]) {
    box(0x8f4029, x, x + .036, .098, .535, .027, .094)
    box(oak, x + .002, x + .008, .108, .51, .084, .097)
  }
  box(umber, .529, .55, .08, .552, .045, .092)
  box(umber, .528, .55, .08, .552, -.492, -.458)
  box(umber, -.54, -.508, .08, .552, -.126, -.092)
  box(umber, -.54, -.508, .08, .552, -.492, -.458)
  // Spindle and bearing block are anchored in the wall behind the wheel.
  g.bar(0x693023, -.479, .106, -.068, .508, .046, -.081, .025)
  g.bar(0x703729, -.48, .516, -.067, .104, .046, -.082, .025)
  box(umber, axle[0] - .077, axle[0] + .077, .199, .336, -.11, -.064)
  g.turn('z', axle[0], axle[1], 0, [[-.08, .051], [-.06, .051, iron],
    [-.057, .031, honey], [.012, .031, bark]], 10)

  // Timber cheeks close the attic at both ends.
  for (const z of [-.486, .083]) {
    face(bark, [[.006, .529, z], [.54, .529, z], [.54, .611, z], [.274, .867, z], [.006, .611, z]])
    for (let i = 0; i < 16; i++) {
      const x = .006 + .0335 * i, end = x + .031
      const top = a => .861 - Math.abs(a - .274) * .955
      const depth = z < 0 ? -.489 : .086
      face(i % 3 === 1 ? 0xa43b23 : 0xbb4923, [[x, .533, depth], [end, .533, depth],
        [end, top(end), depth], [x, top(x), depth]], 1.27, .59)
    }
  }
  box(bark, -.018, .555, .496, .535, .038, .109)
  box(0xa44523, -.014, .552, .509, .533, .096, .113)
  box(honey, -.014, .552, .531, .537, .099, .117)
  for (const s of [-1, 1]) {
    g.bar(oak, .274 + .232 * s, .545, .274 + .127 * s, .649, .02, .106, .021)
    g.bar(honey, .274 + .222 * s, .544, .274 + .126 * s, .64, .005, .107, 0)
  }
}

function attic(g) {
  const x = .274, y = .669
  const arc = (i, r, z) => [x + r * Math.cos(i * Math.PI / 12), y + r * Math.sin(i * Math.PI / 12), z]
  g.panel(bark, x - .096, x + .096, .551, y, .094)
  g.panel(0xffdc81, x - .079, x + .079, .566, y, .096, 1.34, .87)
  g.face(0xffda76, Array.from({ length: 13 }, (_, i) => arc(i, .081, .096)), 1.26, .82)
  // Bent mouldings follow the fanlight all the way into the jambs.
  for (let i = 0; i < 12; i++) {
    for (const [ink, r, d, outer, front] of [
      [bark, .079, .097, .088, .107], [straw, .088, .107, .099, .112], [oak, .099, .112, .101, .085]
    ]) {
      g.face(ink, [arc(i, r, d), arc(i + 1, r, d), arc(i + 1, outer, front), arc(i, outer, front)])
    }
  }
  for (const s of [-1, 1]) {
    const a = x + s * .094, b = x + s * .026
    g.box(straw, a - .006, a + .006, .556, y, .086, .112)
    g.box(bark, b - .004, b + .004, .56, y, .096, .104)
  }
  for (const i of [3, 6, 9]) {
    const [a, b] = arc(i, .08)
    g.bar(bark, x, y, a, b, .0065, .104, .008)
  }
  g.box(bark, x - .083, x + .083, .609, .615, .096, .105)
  g.box(bark, x - .087, x + .087, y - .006, y + .002, .096, .107)
  g.turn('z', x, y - .003, 0, [[.105, .011], [.108, .011, bark], [.108, .006, oak], [.108, 0, straw]], 8)
  g.box(umber, x - .111, x + .111, .543, .557, .08, .119)
  g.box(straw, x - .115, x + .115, .556, .566, .084, .128)
}

function storefront(g) {
  const { box, bar, face, panel } = g
  const glass = 0xffcc69
  // A shallow room behind the muntins. Keep the articulated desk light,
  // screen and pencil pot silhouetted against the golden back wall.
  box(0x713125, .038, .51, .108, .491, .036, .056)
  panel(glass, .067, .363, .169, .451, .059, 1.55, .64)
  panel(0xffe490, .076, .355, .222, .375, .06, 1.27, .93)
  face(0xffdf8d, [[.145, .388, .061], [.187, .388, .061], [.237, .449, .061], [.216, .449, .061]])
  box(0x824127, .076, .356, .227, .239, .062, .098)
  box(0xd28940, .078, .354, .237, .243, .082, .1)
  box(bark, .189, .25, .242, .248, .063, .083)
  box(iron, .212, .226, .248, .277, .063, .077)
  box(iron, .17, .268, .26, .328, .062, .079)
  panel(0x4b7b74, .177, .261, .268, .32, .08, .74, 1.36)
  face(0x79a99a, [[.179, .269, .081], [.197, .269, .081], [.24, .32, .081], [.221, .32, .081]])
  bar(iron, .126, .244, .093, .302, .007, .085, .01)
  bar(iron, .093, .302, .152, .339, .007, .085, .01)
  g.turn('z', .093, .302, 0, [[.08, .006], [.088, .006, iron], [.088, 0, honey]], 6)
  g.rod(0x226152, [.153, .34, .079], [.164, .326, .079], .012, .025, 8)
  g.rod(0xffef9b, [.164, .326, .079], [.167, .322, .079], .024, .02, 8)
  g.rod(oak, [.318, .241, .076], [.318, .278, .076], .014, .018, 6)
  for (const i of [-1, 0, 1]) bar(umber, .318 + i * .007, .27, .319 + i * .017, .315 - i * i * .008, .004, .077, .005)

  for (const x of [.055, .366, .501]) box(honey, x - .008, x + .008, x === .055 ? .16 : .103, .474, .053, .112)
  for (const x of [.069, .131, .292, .352]) box(iron, x - .005, x + .005, .176, .451, .093, .11)
  for (let i = 0; i < 4; i++) {
    const x = .137 + i * .052
    box(umber, x - .004, x + .004, .38, .446, .086, .105)
  }
  for (const y of [.193, .374, .441]) box(iron, .068, .353, y, y + (y === .193 ? .006 : .011), .098, .111)
  box(oak, .044, .515, .454, .477, .052, .118)
  box(straw, .044, .516, .47, .479, .076, .12)
  box(umber, .042, .38, .146, .164, .058, .126)
  box(straw, .04, .38, .162, .178, .054, .135)
  for (const x of [.067, .334]) box(oak, x - .007, x + .007, .126, .155, .062, .109)

  // Recessed six-light door and brass handle.
  box(0x104541, .376, .493, .1, .454, .055, .092)
  for (const x of [.389, .434]) {
    panel(0x0d302c, x, x + .042, .133, .263, .094)
    box(0x22574b, x + .005, x + .038, .139, .256, .092, .098)
  }
  box(oak, .39, .478, .293, .436, .09, .102)
  panel(glass, .396, .472, .298, .432, .103, 1.34, .66)
  box(iron, .431, .437, .296, .433, .103, .109)
  for (const y of [.34, .385]) box(iron, .395, .473, y, y + .006, .103, .11)
  g.turn('z', .474, .278, 0, [[.091, .01], [.098, .01, bark], [.102, .006, honey],
    [.11, .009, oak], [.115, .006, straw], [.115, 0, 0xffed93]], 8)
  for (let i = 0; i < 4; i++) {
    const x = .435, r = .119 - i * .011, z = .281 - i * .044, y = .025 + i * .027
    box(0x9f6947, x - r, x + r, i ? y - .028 : -.049, y, .063, z)
    box(0xd79a59, x - r - .002, x + r + .002, y - .005, y + .003, z - .043, z + .005)
  }

  // Two windows in the shop and one on the narrower wheelhouse wall.
  for (const [side, z] of [[1, -.337], [1, -.101], [-1, -.295]]) {
    const x = side > 0 ? .553 : -.539
    box(umber, x - side * .028, x - side * .001, .208, .441, z - .079, z + .079)
    face(glass, [[x, .229, z - .065], [x, .229, z + .065],
      [x, .425, z + .065], [x, .425, z - .065]], 1.07, .53)
    box(honey, x - side * .018, x + side * .013, .208, .226, z - .088, z + .088)
    box(honey, x - side * .009, x + side * .009, .427, .44, z - .083, z + .083)
    box(iron, x, x + side * .005, .226, .428, z - .005, z + .005)
    box(iron, x, x + side * .006, .318, .327, z - .066, z + .066)
  }
}

function planter(g) {
  g.turn('y', .05, 0, .165, [
    [-.013, .043], [.008, .044, spruce], [.013, .048, oak], [.019, .048, spruce],
    [.075, .056, 0x257162], [.077, .061, spruce], [.085, .061, oak],
    [.09, .059, honey], [.09, .052, straw], [.085, .051, spruce], [.085, 0, bark]
  ], 10)
  for (const [dx, dy, dz, ink] of [
    [-.075, .081, -.018, 0x347737], [.069, .099, -.027, 0x568e2e],
    [.025, .119, .012, 0x84af37], [-.103, .022, .021, 0x78a62e],
    [.103, .053, .029, 0x629837], [.066, -.014, .073, 0x468033]
  ]) frond(g, [.05, .085, .165], [dx, dy, dz], ink, 5)
}

function mill() {
  const house = craft()
  building(house)
  storefront(house)
  attic(house)
  roof(house)
  chimneyAndDormer(house)
  planter(house)
  const wheel = waterwheel()
  const root = new Group()
  root.add(house.mesh(), wheel)
  root.userData.animate = seconds => {
    wheel.rotation.z = -.28 - seconds * TAU / 10.5
  }
  root.userData.animate(0)
  return root
}

export function create(name) {
  if (name === 'mill') return mill()
  if (name === 'swordfern') return swordfern()
  if (name === 'cascade') return cascade()
}
