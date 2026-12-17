import { lerp } from '../route.js'
import {
  adjacent, animated, between, board, circle, craft, endPanel, facet, group, models, radial, shift, sides, strip, TAU
} from './craft.js'

const { cos, sin } = Math
const bark = 0x53271e, umber = 0x743522, cedar = 0xa74428
const oak = 0xc27538, straw = 0xffca72, honey = 0xe79c48
const spruce = 0x103b38, slate = 0x164b49, iron = 0x253233

// The pinnae fan out along a bowed central rib. The last pair folds
// towards the tip while the first pair hangs down over the edge of the pot.
function frond(g, x, y, z, dx, dy, dz, ink, pairs = 7) {
  const span = Math.hypot(dx, dy, dz)
  const bend = .32 * Math.abs(dx) + .1 * span
  const along = t => [x + dx * t, y + dy * t + bend * 4 * t * (1 - t), z + dz * t + span * .08 * t * (1 - t)]
  // Measure both the edges and leaflet tips in the local frame of the rib.
  const offset = (t, ahead, out, lift) => {
    const slope = dy + bend * (4 - 8 * t), length = Math.hypot(dx, slope)
    return shift(along(t), (dx * ahead - slope * out) / length, (slope * ahead + dx * out) / length, lift)
  }
  const rib = (t, side, drop = 0) => offset(t, 0, side * (.023 - .016 * t) * span, .012 * span - drop)
  for (let i = 0; i <= pairs; i++) {
    const a = i / (pairs + 1), b = (i + 1) / (pairs + 1)
    g.face(0xb2cc48, [rib(a, -1), rib(a, 1), rib(b, 1), rib(b, -1)], .56 + a * .5, .73 + b * .5)
    if (!i) continue
    for (const side of sides) {
      const blade = t => rib(t, side * (.62 + 4.1 * sin(t * Math.PI)), span * .043)
      g.face(ink, [rib(a, side), rib(b, side), blade(b), blade(a)], .89, side < 0 ? .57 : 1.16)
      const t = a + side * .013
      const fan = sin(.22 + t * 2.87) ** .65
      const out = side * span * fan * .164
      const ahead = span * (.085 + .087 * fan)
      const tip = offset(t, ahead, out, span * (.03 * side + .05 * (1 - t)))
      g.leaf(ink, along(t), tip, span * (.053 + .086 * fan), side * (.54 - .36 * t), span * .024)
    }
  }
  g.leaf(ink, along(.82), along(1.056), span * .087, -.3, span * .025)
}

// Both banks are cut from the same grey-green basalt. The breaks on the
// shoulders of a stone continue into the folded edge of its moss cap.
function crag(g, x, y, z, rx, h, rz, seed, moss = 0) {
  const rock = [0x565a50, 0x6d6755, 0x424f48, 0x686c59]
  const cap = Math.min(.186, .069 / h)
  const rings = circle(8, (angle, i) => {
    const a = angle + seed * .38
    const r = 1 + .076 * sin(i * 33 + seed)
    const u = cos(a) * r, v = sin(a) * r
    const lip = .977 - .081 * Math.abs(u) + .039 * sin(13 * a)
    const cut = (radius, level) => [x + rx * (radius * u + .12 * level * sin(seed)),
      y + h * level, z + rz * (radius * v - .09 * level)]
    return [
      cut(.9, 0), cut(1, .32 + .14 * cos(3 * a)),
      cut(.74, lip - cap * .63), cut(.89, lip - cap * (1 + .48 * sin(5 * a))),
      cut(.81, lip), cut(.6, lip + .054)
    ]
  })
  rings.forEach((a, i) => {
    const b = rings[(i + 1) % rings.length]
    const ink = rock[(seed + i) % 4]
    g.face(ink, strip(a, b, 0), .43, .86)
    g.face(ink, [a[1], b[1], a[2]], .87, 1.03)
    g.face(ink, [b[1], a[2], b[2]], 1.19, .97)
    if (moss) {
      g.face(0x405321, strip(a, b, 2), .59, .75)
      g.face(moss, strip(a, b, 3), .53, .87)
      g.face(moss, strip(a, b, 4), .93, 1.26)
    } else g.face(0x858069, strip(a, b, 2, 5), .74, 1.24)
    g.face(moss || 0x827e65, [a[5], b[5], [x, y + h, z]], 1.16, 1.3)
  })
}

function rosette(g, x, y, z, r) {
  for (let i = 0; i < 7; i++) {
    const a = i * TAU / 7 + .18
    const h = i % 2 ? .92 : .54
    const d = i % 2 ? .57 : 1
    g.leaf([0x789f33, 0xb0bd34, 0x507d2b][i % 3], [x, y, z],
      [x + r * d * cos(a), y + r * h, z + r * d * sin(a)], r * .52, sin(a) * .77, r * .085)
  }
}

function fiddlehead(g, x, y, z, h, direction) {
  const path = [[0, 0], [-.037, .26], [.016, .51], [.067, .71]]
  for (let i = 0; i <= 16; i++) {
    const a = i * TAU / 12, r = .161 - i * .008
    path.push([.205 - r * cos(a), .839 + r * sin(a)])
  }
  const rows = path.map(([u, v], i) => {
    const p = path[i - 1] ?? path[i], q = path[i + 1] ?? path[i]
    const dx = q[0] - p[0], dy = q[1] - p[1]
    const scale = .044 * (1 - .024 * i) / Math.hypot(dx, dy)
    return [-1, 0, 1].map(s => [x + (u - dy * scale * s) * h * direction,
      y + (v + dx * scale * s) * h, z + h * (.004 * i + (s ? 0 : .037))])
  })
  adjacent(rows, (a, b) => {
    g.face(0xd3d64a, strip(a, b, 0), .72, 1.17)
    g.face(0x91ad31, strip(a, b, 2, 1), .72, 1.17)
  })
}

function trillium(g, x, y, z, size, tilt) {
  const heart = [x, y, z]
  const stem = [x - .41 * size, y - 2.2 * size, z - size * .4]
  g.rod(0x5d862c, stem, heart, size * .092, size * .064, 5)
  for (const side of sides) {
    g.leaf(side > 0 ? 0x387e38 : 0x589333, stem, [x + side * 1.31 * size, y - .31 * size, z - .03],
      1.19 * size, side * .48, .21 * size)
    g.leaf(0x699f3c, stem, [x + side * .59 * size, y - .67 * size, z + .047], size, -.5 * side, size * .064)
  }
  for (let i = 0; i < 3; i++) {
    const a = tilt + i * TAU / 3
    const at = (u, v, lift) => [x + size * (u * cos(a) - v * sin(a)),
      y + size * (u * sin(a) + v * cos(a)), z + size * lift]
    g.leaf(0x54853b, at(0, 0, -.27), at(-1.12, 0, -.12), size * .57, i * .31, size * .09)
    const crease = at(.63, 0, .045)
    const tip = at(1, .045, .24)
    for (const side of sides) {
      const edge = at(.54, .435 * side, .19), corner = at(.84, .342 * side, .24)
      g.face(0xffe5a8, [heart, at(.25, .255 * side, .092), edge, crease], .85, 1.27)
      g.face(side > 0 ? 0xfffae0 : 0xffefca, [crease, edge, corner, at(.96, .172 * side, .26), tip], 1.16, 1.03)
    }
  }
  g.oval(0xffb422, [x, y, z + size * .14], [size * .223, size * .223, size * .13], 7, 4)
}

function swordfern(g) {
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
  for (const leaf of [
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
  ]) frond(g, ...leaf)
  fiddlehead(g, -.268, .45, .067, .406, -1)
  fiddlehead(g, -.278, .433, .087, .272, 1)
  fiddlehead(g, .417, .314, .086, .231, 1)
  for (const plant of [
    [-.57, .385, .162, .219], [-.302, .424, .127, .151], [-.089, .407, .097, .143],
    [.34, .321, .157, .172], [.606, .189, .153, .161], [.772, .176, .109, .131],
    [-.814, .058, .189, .125], [-.316, .025, .283, .149], [.259, .022, .288, .106]
  ]) rosette(g, ...plant)
  trillium(g, .208, .688, .052, .147, .221)
  trillium(g, -.047, .593, .146, .107, -.112)
  trillium(g, -.004, .7, .117, .077, .42)
}

// The far bank slopes into the bend. Each section follows the same fault
// from the submerged foot, under the overhang, up to the wooded shoulder.
function cascadeBanks(g) {
  const edge = [
    [-.86, .041, -.42], [-.58, .196, -.38], [-.37, .37, -.42], [-.29, .68, -.47],
    [-.2, .734, -.403], [-.098, .843, -.472], [-.052, .748, -.51], [.087, .714, -.539],
    [.217, .73, -.527], [.261, .869, -.408], [.38, .897, -.361], [.487, .98, -.415],
    [.69, .932, -.34], [.761, .795, -.231], [.993, .768, -.317], [1.12, .62, -.14],
    [1.32, .564, -.037], [1.45, .33, -.051], [1.73, .19, .021], [1.88, -.02, -.12]
  ]
  const wall = edge.map(([x, y, z], i) => {
    const fold = sin(i * 2.76), slant = cos(i * 4.1)
    return [[x, -.16, z + .11], [x - .062, .34 * y, z + .034 * slant],
      [x - .023, .7 * y + .04 * fold, z - .042], [x, y - .056 - .024 * slant, z - .012],
      [x, y - .032, z + .014], [x + .016, y, z - .042], [x + .082, y + .044 * fold, z - .33],
      [x + .17, -.14, z - 1.06]]
  })
  adjacent(wall, (a, b, i) => {
    const rock = [0x465347, 0x365450, 0x515e51, 0x626653][i % 4]
    const moss = [0x39764a, 0x527f3a, 0x698e40][i % 3]
    g.face(0x273f3c, strip(a, b, 0), .43, 1)
    g.face(rock, [a[1], b[1], a[2]], .82, 1.11)
    g.face(rock, [b[1], b[2], a[2]], .62, 1.23)
    g.face(rock, strip(a, b, 2), .89, .56)
    g.face(0x293d24, strip(a, b, 3), .75, 1.15)
    g.face(moss, strip(a, b, 4), .74, 1.18)
    g.face(moss, strip(a, b, 5), 1.14, .83)
    g.face(0x427345, strip(a, b, 6), .89, .62)
  })

  // A ledge splits the stream. The broken ends step down to half-sunken
  // stones in the shallows, with a dark wet face below each patch of moss.
  for (const [x, y, z, w, d, moss] of [
    [-.026, .263, -.354, .344, .208], [.054, .278, -.115, .054, .075],
    [-.624, .163, -.249, .243, .159, 0x547f40], [-.68, .044, -.05, .151, .12],
    [-.168, .53, -.383, .121, .16, 0x59863c], [.475, .76, -.315, .138, .12, 0x819539],
    [-.285, .542, -.341, .143, .193, 0x789633], [-.423, .298, -.209, .122, .169, 0x669535],
    [-.334, .182, -.112, .107, .171, 0x799a3a], [-.451, .099, -.051, .11, .138, 0x516f3e],
    [-.352, .043, .097, .077, .067], [.402, .62, -.27, .18, .177, 0x638935],
    [.627, .475, -.159, .248, .155, 0x6d9335], [.301, .355, -.186, .131, .167, 0x87a637],
    [.393, .179, .004, .19, .122, 0x799636], [.293, .067, .103, .108, .074],
    [.497, .081, .178, .098, .091], [.707, .261, .053, .205, .174, 0x668c37],
    [.907, .419, -.107, .216, .25, 0x5d8c42], [1.21, .23, .107, .32, .17, 0x497b42],
    [.946, .113, .209, .171, .142, 0x59793d], [.715, .045, .284, .079, .046]
  ]) crag(g, x, -.135, z, w, y + .135, d, Math.round(w * 100), moss)

  for (const [x, y, z, r] of [
    [-.19, .716, -.475, .107], [-.27, .483, -.299, .145], [-.435, .249, -.148, .115],
    [.322, .851, -.444, .169], [.537, .923, -.466, .138], [.397, .563, -.194, .188],
    [.663, .432, -.127, .108], [.339, .31, -.154, .107], [.469, .144, .021, .142],
    [.818, .233, .112, .142], [.972, .354, -.027, .189], [1.27, .181, .16, .134]
  ]) {
    rosette(g, x, y, z, r * .64)
    for (const side of sides) frond(g, x, y, z, side * r, r * (.56 + side * .28), .041,
      side > 0 ? 0x649433 : 0x91ad38, 4)
  }
  rosette(g, -.662, .13, -.204, .095)
  rosette(g, 1.035, .084, .242, .113)
  trillium(g, .376, .259, .088, .047, .3)
  trillium(g, .444, .24, .096, .032, -.16)
  fiddlehead(g, -.326, .468, -.238, .142, -1)
  fiddlehead(g, .58, .408, -.092, .159, 1)
}

const foam = 0xc0ead9, mist = 0x91d5c6, jade = 0x5abbaf, teal = 0x288291

// Follow a single stream from the run above the lip to the plunge pool.
// The water keeps its forward speed as gravity stretches the falling sheet.
function spill(bank, glints, x, y, z, width, dx, fall, dz, phase) {
  const large = fall > .4
  const seams = [-.5, -.463, -.397, -.312, -.241, -.193, -.06, .018, .144, .23, .304, .357, .44, .5]
  const inks = [teal, jade, mist, jade, 0xa7dfcd, 0x41a9ae, 0x7dcfbd, mist, 0x48afa9, teal, mist, jade, 0x246d78]
  const profile = [-.86, -.39, -.12, 0, .22, .47, .73, .91, 1.055]
  const columns = seams.map((u, i) => profile.map((t, j) => {
    const rush = Math.max(0, t)
    const fold = sin(i * 5.72 + phase) * .009 + .004 * sin(i + j * 1.7)
    return [x + dx * t + width * u * (1 + .18 * t) + fold * rush,
      y - fall * t * (t < 0 && large ? .037 : .18 + .82 * rush) + fold * .76,
      z + dz * t + (i % 2 ? .006 : -.003) + fold - u * .027]
  }))
  const light = [.74, .93, 1.12, 1.06, .91, 1.1, .86, 1.16, .94]
  adjacent(columns, (a, b, i) => {
    for (let k = 0; k < profile.length - 1; k++) {
      const tone = k === 0 ? teal : k === 2 ? (i % 3 ? mist : foam) : inks[i - 1]
      bank.face(tone, strip(a, b, k), light[k], light[k + 1])
      if (k > 2 && k < 7 && (i + k) % 4 === 0) {
        const pin = (from, to, t) => shift(between(from, to, t), 0, 0, .002)
        bank.face(i % 3 ? foam : teal, [pin(a[k], b[k], .1), pin(a[k], b[k], .65), pin(a[k], b[k + 1], .93)])
      }
    }
  })
  for (const edge of [columns[0], columns.at(-1)]) {
    const back = edge.map(p => shift(p, 0, -.04, -.065))
    for (let i = 0; i < edge.length - 1; i++) bank.face(0x18677a, strip(back, edge, i), .67, 1.12)
  }

  // Independent, staggered glints share a small position buffer. Taper
  // each stroke to nothing at both ends of its run before it wraps.
  const count = large ? 21 : 12
  const start = glints.length
  for (let i = 0; i < count; i++) {
    const u = (i + .5) / count - .5
    const speed = (large ? 1.42 : 2.07) + .24 * sin(i * 17)
    glints.push((p, seconds) => {
      const t = (seconds * speed + phase + i * .618) % 1
      const a = x + dx * t + width * u * (1 + .18 * t)
      const b = y - fall * t * (.18 + .82 * t)
      const c = z + dz * t + .017 - u * .027
      const r = sin(Math.PI * t) * (.0038 + i % 3 * .0015)
      const h = r * (12 + i % 4 * 3)
      const v = fall * (.18 + 1.64 * t) * h
      const k = 4 * (start + i)
      p.setXYZ(k, a - r, b, c)
      p.setXYZ(k + 1, a - dx * h, b + v, c - dz * h)
      p.setXYZ(k + 2, a + r, b, c)
      p.setXYZ(k + 3, a + dx * h, b - v, c + dz * h)
    })
  }
}

// Froth gathers at the base of each drop. The low front edge spreads
// across the pool while individual beads of spray arc back into it.
function plunge(g, glints, x, y, z, width, height, steps = 19) {
  const rows = []
  for (let i = 0; i <= steps; i++) {
    const t = i / steps
    const a = x + width * (t - .5), depth = z + height * .28 * sin(i * 2.4)
    if (!i || i === steps) {
      rows.push([[a, y, depth]])
      continue
    }
    const h = height * (.81 + .32 * cos(i * 5.2) + .24 * sin(i * 7.8)) * sin(Math.PI * t) ** .47
    rows.push([[a, y, depth - h], [a + h * .22 * sin(i), y + h, depth],
      [a, y + h * .38, depth + h * .64], [a, y, depth + height * (1 + .64 * cos(i))]])
    if (!glints || i % 3 === 2) continue
    const k = 4 * glints.length
    glints.push((p, seconds) => {
      const f = (seconds * (1.46 + .27 * sin(i * 8)) + t * 4.76 + width) % 1
      const u = a + (2 * t - 1) * f * height
      const v = y + h * f * (1 - f) * 7.6
      const d = depth + height * f * 1.58
      const r = height * .129 * sin(f * Math.PI)
      p.setXYZ(k, u - r, v, d)
      p.setXYZ(k + 1, u, v + r * 1.39, d)
      p.setXYZ(k + 2, u + r, v, d)
      p.setXYZ(k + 3, u, v - r * 1.58, d)
    })
  }
  adjacent(rows, (a, b, i) => {
    g.face(jade, strip(a, b, 0), .91, 1.23)
    g.face(i % 3 ? foam : mist, strip(a, b, 1), 1.08, .93)
    g.face(i % 3 ? mist : jade, strip(a, b, 2), 1.08, .88)
  })
}

// Broken reflections curve away from the rocks. The wash narrows and
// follows the channel downstream, just above the sloping river surface.
function outwash() {
  const g = craft()
  const point = (u, d, lift = .004) => [u, lift - u * .006 - d * .01, d]
  const layers = [0x297e99, 0x369eaa, 0x50b2af, 0x7bcebb]
  for (let i = 0; i < 4; i++) {
    const rim = circle(22, (angle, j) => {
      const reach = .26 - i * .058 + .017 * sin(j * 4 + i)
      return point(-.018 + (.367 - .028 * i) * cos(angle), .088 + reach * sin(angle), i * .001)
    })
    g.face(layers[i], rim, .91, 1.05)
  }
  for (const [i, ink] of [mist, 0x82ccbc].entries()) {
    const radius = .245 + i * .094
    const arc = (a, r) => point((.33 + i * .014) * cos(a) + .022 * sin(i + 2 * a),
      .027 + r * sin(a), .007 - i * .0006)
    for (let j = 1; j < 21; j++) {
      const a = Math.PI * j / 22, b = a + Math.PI / 22
      if (cos(j * .85 + 4 * i) > .64 - i * .19) continue
      const w = .037 + .032 * cos(j * 1.4)
      g.face(ink, [arc(a, radius), arc(b, radius), arc(b, radius - w), arc(a, radius - .018)])
    }
  }
  // Two broken columns of light below the split in the falls.
  for (const [x, z, width, ink] of [
    [-.132, .431, .214, 0x79cdbe], [.164, .442, .146, mist],
    [-.077, .556, .156, 0x6ac2ba], [.193, .59, .094, jade],
    [.036, .637, .101, 0x4eabb2], [.202, .724, .093, 0x4aa5b0]
  ]) {
    const at = (t, depth) => point(x + t * width, z - .6 * t * width + depth)
    g.face(ink, [at(-.5, 0), at(.19, -.044), at(.5, .006), at(-.11, .056)], 1.06, .82)
  }
  return g.mesh(false)
}

function cascade(bank) {
  cascadeBanks(bank)
  const glints = [], moving = craft()
  spill(bank, glints, .1, .781, -.49, .28, -.098, .5, .211, .37)
  spill(bank, glints, -.107, .257, -.157, .274, -.03, .25, .176, .13)
  spill(bank, glints, .143, .247, -.15, .137, .021, .24, .171, .58)
  plunge(bank, glints, .002, .279, -.277, .419, .049)
  plunge(bank, glints, -.122, .004, .032, .478, .066)
  plunge(bank, glints, .162, .005, .042, .237, .043)

  // Reserve one quad per glint. The bank encloses their entire flight.
  const quad = Array(4).fill([0, 0, 0])
  glints.forEach((_, i) => moving.face(i % 5 ? foam : mist, quad))
  const rocks = bank.mesh(), streaks = moving.mesh(false), wash = outwash()
  streaks.geometry.boundingBox.copy(rocks.geometry.boundingBox)
  const points = streaks.geometry.attributes.position
  return animated(group(rocks, streaks, wash), seconds => {
    for (const move of glints) move(points, seconds)
    points.needsUpdate = true
    wash.scale.z = 1 + .067 * sin(6.1 * seconds)
    wash.position.x = .012 * sin(4.8 * seconds)
  })
}

// The race is centred just in front of the west wall. The projecting
// boards dip into it while the two cheeks of the wheel stay clear.
const axle = [-.344, .267, .036]

function waterwheel() {
  const { face, turn, mesh } = craft()
  const count = 16
  const step = TAU / count

  // A stave is a solid board cut along a radius. The paddle ends stand
  // proud of both rims, so the buckets have depth even seen from below.
  function stave(a, r, end, half, back, front, wood, grain) {
    const c = cos(a), s = sin(a)
    const at = (u, v, z) => [c * u - s * v, s * u + c * v, z]
    const corners = z => [at(r, -half, z), at(end, -half, z), at(end, half, z), at(r, half, z)]
    const near = corners(front), far = corners(back)
    face(wood, near, .74, 1.23)
    face(umber, far)
    for (let k = 0; k < 4; k++) {
      face(k === 1 ? honey : wood, facet(far, near, k), .39, k === 2 ? .98 : .69)
    }
    if (!grain) return
    const thread = ([t, v]) => at(r + (end - r) * t, half * v, front + .001)
    face(straw, [[.08, .82], [1, .69], [1, .94], [.38, .98]].map(thread))
    face(0x93441d, [[.24, -.13], [.52, -.33], [.96, -.19], [.5, -.12]].map(thread))
    face(honey, [[.51, .22], [.79, .08], [.94, .32]].map(thread))
  }

  for (const side of sides) {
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
    const at = (t, r, z = .071) => radial(a + t * step, r, z)
    for (const s of sides) {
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
    const [x, y] = radial(i * TAU / 4, .033)
    turn('z', x, y, 0, [[.086, .004], [.086, 0, honey]], 5, true)
  }
  return mesh()
}

// A pitch is laid out between two lines in plan. Each course tilts up
// from the roof deck, leaving a dark cut edge above the course below.
function shingles(g, eave, ridge, rows, columns, shade) {
  const at = (u, t, lift = 0) => {
    const mix = k => lerp(lerp(eave[0][k], eave[1][k], u), lerp(ridge[0][k], ridge[1][k], u), t)
    return [mix(0), .57 + .323 * t + lift, mix(1)]
  }
  const edge = h => [at(0, 0, h), at(1, 0, h), at(1, 1, h), at(0, 1, h)]
  const top = edge(0), bottom = edge(-.022)
  g.face(0x0b302f, top, shade * .63)
  g.face(bark, bottom, .53)
  // The projecting ridge timber covers the join between roof decks.
  for (const i of [0, 1, 3]) g.face(spruce, facet(bottom, top, i), .62, 1.12)
  for (let row = 0; row < rows; row++) {
    const t = row / rows, next = (row + 1) / rows
    const offset = (row % 2) * .5
    const base = (.82 + .37 * t) * shade
    for (let i = 0; i < columns + offset; i++) {
      const a = Math.max(0, (i - offset + .012) / columns)
      const b = Math.min(1, (i + 1 - offset - .012) / columns)
      const k = base * (1 + .13 * sin(13 * row + 4 * i))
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
  for (const s of sides) {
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
    face(0xd16a3a, endPanel(-.274, -.194, y, y + .0215, -.21), .76, 1.22)
  }
  box(0x264f46, -.332, -.2, .79, .805, -.264, -.182)
  box(0x8c3824, -.333, -.199, .907, .928, -.287, -.181)
  box(0xd87139, -.34, -.192, .928, .949, -.294, -.174)
  face(bark, board(-.319, -.21, .95, .95, -.274, -.194))

  box(0x753724, -.411, -.209, .624, .705, -.129, -.033)
  box(0x613025, -.404, -.216, .641, .705, -.043, -.023)
  panel(0xffbb53, -.394, -.226, .651, .694, -.022, 1.42, .55)
  for (let i = 1; i < 4; i++) box(iron, -.397 + .042 * i, -.391 + .042 * i, .65, .695, -.024, -.018)
  box(bark, -.394, -.226, .673, .678, -.024, -.017)
  box(oak, -.41, -.208, .638, .645, -.048, -.014)
  box(honey, -.42, -.197, .701, .71, -.052, -.01)
  for (let i = 0; i < 3; i++) {
    const z = -.005 - i * .049, y = .711 + .017 * i
    face(slate, board(-.429, -.191, y, y + .014, z, z - .05), 1.37, .74)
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
    const y = row ? .036 : -.043, h = row ? .081 : .032
    for (const [a, z] of [[-.521, -.099], [.001, .082]]) {
      for (let i = 0; i < 4 + row; i++) {
        const x = a + .133 * (i - .5 * row)
        box(stone[(i + 2 * row) % 4], Math.max(a - .002, x - .002), Math.min(a + .53, x + .127),
          y, h, z - .04, z + .007 + .004 * sin(i * 5))
      }
    }
    for (const [a, b, count, pitch, offset] of [[.51, .544, 4, .141, row], [-.529, -.508, 3, .128, 2 * row]]) {
      for (let i = 0; i < count; i++) {
        const z = -.483 + i * pitch
        box(stone[(i + offset) % 4], a, b, y, h, z, z + (pitch - .004))
      }
    }
  }

  box(bark, -.517, .53, .078, .556, -.485, -.109)
  box(umber, .007, .531, .08, .556, -.48, .048)
  box(bark, -.532, .532, .08, .103, -.496, -.086)
  box(umber, -.008, .543, .079, .108, -.149, .093)
  // The lower lip of each clapboard stands proud of the one underneath.
  for (let i = 0; i < 9; i++) {
    const y = .104 + i * .05, h = y + .047
    const wood = [0x9c3d25, 0x8f3524, 0xa64726][i % 3]
    face(wood, board(-.517, .014, y, h, -.094, -.107), 1.13, .74)
    panel(wood, -.517, .53, y, h, -.487, .87, .53)
    for (const s of sides) {
      const x = s > 0 ? .531 : -.517, z = s > 0 ? .078 : -.109
      face(wood, endPanel(-.485, z, y, h, x + .012 * s, x + .002 * s), 1.07, .61)
    }
    if (i === 0 || i > 6) face(cedar, board(.011, .528, y, h, .084, .073), 1.33, .84)
  }
  for (const x of [-.518, -.022]) box(umber, x, x + .039, .084, .543, -.133, -.085)
  for (const x of [.002, .504]) {
    box(0x8f4029, x, x + .036, .098, .535, .027, .094)
    box(oak, x + .002, x + .008, .108, .51, .084, .097)
  }
  box(umber, .529, .55, .08, .552, .045, .092)
  box(umber, .528, .55, .08, .552, -.492, -.458)
  for (const z of [-.126, -.492]) box(umber, -.54, -.508, .08, .552, z, z + .034)
  // Spindle and bearing block are anchored in the wall behind the wheel.
  g.bar(0x693023, -.479, .106, -.068, .508, .046, -.081, .025)
  g.bar(0x703729, -.48, .516, -.067, .104, .046, -.082, .025)
  box(umber, axle[0] - .077, axle[0] + .077, .199, .336, -.11, -.064)
  g.turn('z', axle[0], axle[1], 0, [[-.08, .051], [-.06, .051, iron],
    [-.057, .031, honey], [.012, .031, bark]], 10)

  // Timber cheeks close the attic at both ends.
  const top = a => .861 - Math.abs(a - .274) * .955
  for (const [z, depth] of [[-.486, -.489], [.083, .086]]) {
    face(bark, [[.006, .529, z], [.54, .529, z], [.54, .611, z], [.274, .867, z], [.006, .611, z]])
    for (let i = 0; i < 16; i++) {
      const x = .006 + .0335 * i, end = x + .031
      face(i % 3 === 1 ? 0xa43b23 : 0xbb4923, [[x, .533, depth], [end, .533, depth],
        [end, top(end), depth], [x, top(x), depth]], 1.27, .59)
    }
  }
  box(bark, -.018, .555, .496, .535, .038, .109)
  box(0xa44523, -.014, .552, .509, .533, .096, .113)
  box(honey, -.014, .552, .531, .537, .099, .117)
  for (const s of sides) {
    g.bar(oak, .274 + .232 * s, .545, .274 + .127 * s, .649, .02, .106, .021)
    g.bar(honey, .274 + .222 * s, .544, .274 + .126 * s, .64, .005, .107, 0)
  }
}

function attic(g) {
  const x = .274, y = .669
  const arc = (i, r, z = 0) => shift(radial(i * Math.PI / 12, r, z), x, y, 0)
  g.panel(bark, x - .096, x + .096, .551, y, .094)
  g.panel(0xffdc81, x - .079, x + .079, .566, y, .096, 1.34, .87)
  g.face(0xffda76, Array.from({ length: 13 }, (_, i) => arc(i, .081, .096)), 1.26, .82)
  // Bent mouldings follow the fanlight all the way into the jambs.
  const moulding = Array.from({ length: 13 }, (_, i) =>
    [arc(i, .079, .097), arc(i, .088, .107), arc(i, .099, .112), arc(i, .101, .085)])
  adjacent(moulding, (a, b) => [bark, straw, oak].forEach((ink, j) => g.face(ink, strip(a, b, j))))
  for (const s of sides) {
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
  const shade = [.164, .326, .079]
  g.rod(0x226152, [.153, .34, .079], shade, .012, .025)
  g.rod(0xffef9b, shade, [.167, .322, .079], .024, .02)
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
    const frame = (ink, a, b, y, h, w) => box(ink, x + side * a, x + side * b, y, h, z - w, z + w)
    frame(umber, -.028, -.001, .208, .441, .079)
    face(glass, endPanel(z - .065, z + .065, .229, .425, x), 1.07, .53)
    frame(honey, -.018, .013, .208, .226, .088)
    frame(honey, -.009, .009, .427, .44, .083)
    frame(iron, 0, .005, .226, .428, .005)
    frame(iron, 0, .006, .318, .327, .066)
  }
}

function planter(g) {
  g.turn('y', .05, 0, .165, [
    [-.013, .043], [.008, .044, spruce], [.013, .048, oak], [.019, .048, spruce],
    [.075, .056, 0x257162], [.077, .061, spruce], [.085, .061, oak],
    [.09, .059, honey], [.09, .052, straw], [.085, .051, spruce], [.085, 0, bark]
  ], 10)
  for (const blade of [
    [-.075, .081, -.018, 0x347737], [.069, .099, -.027, 0x568e2e],
    [.025, .119, .012, 0x84af37], [-.103, .022, .021, 0x78a62e],
    [.103, .053, .029, 0x629837], [.066, -.014, .073, 0x468033]
  ]) frond(g, .05, .085, .165, ...blade, 5)
}

function mill(house) {
  for (const build of [building, storefront, attic, roof, chimneyAndDormer, planter]) build(house)
  // A low crest stays in the race as the paddles lift out downstream.
  plunge(house, null, axle[0] - .025, .002, axle[2] + .062, .211, .018, 10)
  const wheel = waterwheel()
  wheel.position.set(...axle)
  return animated(group(house.mesh(), wheel), seconds => {
    wheel.rotation.z = -.28 - seconds * TAU / 10.5
  })
}

export const create = models({ mill, swordfern, cascade })
