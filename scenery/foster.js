import { craft } from './craft.js'

const brick = 0xc56240, terra = 0xac482e, sienna = 0x853b2d, shade = 0x572d29
const stone = 0xeab976, cream = 0xffda94, ochre = 0xb87d4f
const slate = 0x35394f, lead = 0x222539, glass = 0x26465c
const bronze = 0x204e45, patina = 0x357467, iron = 0x122e31
const brass = 0xd89133, gold = 0xffc655, glint = 0xffeba0
const sides = [-1, 1]

// Each wall has its own horizontal and outward axes. Cut the same deep
// reveals into both classroom wings and the walls seen on the approach.
function classrooms(g, x, z, dx, dz, span, bays, pitch, sun) {
  const p = (u, y, d = 0) => [x + u * dx - d * dz, y, z + u * dz + d * dx]
  function panel(ink, a, b, y, h, depth, low = 1, high = low) {
    g.face(ink, [p(a, y, depth), p(b, y, depth), p(b, h, depth), p(a, h, depth)], sun * low, sun * high)
  }
  function lip(ink, a, b, y, h) {
    panel(ink, a, b, y, h, .013, .78, 1.13)
    g.face(cream, [p(a, h), p(b, h), p(b, h, .013), p(a, h, .013)], 1.19)
    g.face(ochre, [p(a, y), p(b, y), p(b, y, .013), p(a, y, .013)], .52)
    for (const u of [a, b]) g.face(ink, [p(u, y), p(u, h), p(u, h, .013), p(u, y, .013)], .66)
  }
  function window(u, y) {
    const a = u - .039, b = u + .039, h = y + .124
    panel(glass, a, b, y, h, -.012, .37, 1.64)
    g.face(0x4a7b8e, [p(a, y + .03, -.011), p(b, y + .078, -.011),
      p(b, y + .098, -.011), p(a, y + .058, -.011)], .54 * sun, .97 * sun)
    panel(lead, a, b, h - .01, h, -.01, .79)
    for (const edge of [a, b]) {
      g.face(ochre, [p(edge, y, -.012), p(edge, h, -.012), p(edge, h), p(edge, y)], edge === a ? .56 : 1.25)
      panel(stone, edge - .004, edge + .004, y, h, .001, .85, 1.12)
    }
    panel(cream, u - .003, u + .003, y, h, -.004, .8, 1.03)
    panel(stone, a, b, h - .044, h - .038, -.003)
    panel(sienna, a - .006, b + .006, y - .021, y - .01, .001, 1.18, .68)
    lip(cream, a - .007, b + .007, y - .013, y)
    lip(stone, a - .006, b + .006, h, h + .013)
  }
  panel(brick, -span, span, .084, .149, 0, .71, .93)
  panel(brick, -span, span, .273, .34, 0, 1.11, .79)
  panel(brick, -span, span, .464, .51, 0, 1.06, .42)
  for (const y of [.149, .34]) {
    let a = -span
    for (let i = 0; i <= bays; i++) {
      const u = (i - (bays - 1) / 2) * pitch
      const b = i === bays ? span : u - .039
      panel(brick, a, b, y, y + .124, 0, y < .2 ? .93 : .79, y < .2 ? 1.11 : 1.06)
      // Stagger the occasional fired brick, leaving broad washes of red.
      const off = (i + (y < .2 ? 2 : 0)) % 4
      const row = y + .014 + off * .016
      panel(terra, a + .006, b - .008, row, row + .013, .0008, .97, 1.1)
      panel(0xe58252, a + .003, a + .019, row + .033, row + .044, .0008, .82)
      if (i < bays) window(u, y)
      a = u + .039
    }
  }
}

// Shaded hip planes meet along a ridge. Raised seams continue up the
// sloping roof behind the dormers.
function roof(g, half, back, front, y, rise, inset, ribs, gap = 0) {
  const z = (back + front) / 2, ridge = half - inset, h = y + rise
  const top = s => [s * ridge, h, z]
  for (const s of sides) {
    g.face(slate, [[half * s, y, back], [half * s, y, front], top(s)], s < 0 ? .76 : .51, 1.16)
    const edge = s < 0 ? back : front
    for (const wing of sides) {
      g.face(slate, [[gap * wing, y, edge], [half * wing, y, edge], top(wing), [gap * wing, h, z]],
        s < 0 ? .58 : .78, s < 0 ? 1.02 : 1.63)
    }
    for (let i = -ribs; i <= ribs; i++) {
      if (Math.abs(i * ridge / ribs) < gap) continue
      const x = i * half / ribs
      g.beam(0x484b62, [x, y, edge], [i * ridge / ribs, h, z], .006, .005)
    }
    g.box(lead, s < 0 ? -half : gap, s < 0 ? -gap : half, y - .011, y, back, front)
  }
  g.box(ochre, -ridge - .006, ridge + .006, h - .004, h + .005, z - .007, z + .007)
}

// The intersecting gables are fully enclosed, with a folded rake and
// a warm underside to the projecting bargeboard.
function gable(g, x, y, width, h, back, front, trim, open = false) {
  const apex = y + h
  for (const end of open ? [back] : [back, front]) {
    g.face(brick, [[x - width, y, end], [x + width, y, end], [x, apex, end]], end === front ? 1.07 : .72, .64)
  }
  for (const s of sides) {
    const a = x + s * width
    g.face(slate, [[a, y, back], [a, y, front], [x, apex, front], [x, apex, back]], s < 0 ? .75 : .47, 1.38)
    g.beam(lead, [a, y, back], [a, y, front], trim * .81, trim)
    for (const end of [front, back]) {
      const dir = end === front ? 1 : -1
      // A plumb cut at the peak gives the two boards a clean miter.
      function rake(ink, lift, overhang, depth) {
        const r = .5 * trim * Math.hypot(1, h / width)
        const toe = a + s * trim * overhang, low = y + trim * (lift - overhang * h / width)
        const high = apex + lift * trim
        const section = z => [[toe, low - r, z], [x, high - r, z], [x, high + r, z], [toe, low + r, z]]
        const inside = section(end + dir * trim * (depth - 1)), outside = section(end + dir * trim * depth)
        g.face(ink, inside, .71)
        g.face(ink, outside, .83, 1.14)
        for (const i of [0, 2, 3]) {
          const j = (i + 1) % 4
          g.face(ink, [inside[i], inside[j], outside[j], outside[i]], i === 2 ? 1.47 : .58)
        }
      }
      rake(dir > 0 ? ochre : lead, -.51, 0, .48)
      rake(dir > 0 ? stone : slate, .29, .4, .93)
    }
  }
}

function dormer(g, x) {
  g.box(terra, x - .056, x + .056, .561, .638, -.116, .027)
  g.panel(sienna, x - .036, x + .036, .566, .638, .028)
  g.panel(glass, x - .025, x + .025, .574, .629, .03, .42, 1.33)
  for (const u of [-.026, 0, .026]) g.box(stone, x + u - .003, x + u + .003, .573, .633, .027, .038)
  g.box(cream, x - .03, x + .03, .629, .637, .026, .039)
  g.box(stone, x - .059, x + .059, .558, .573, -.037, .042)
  gable(g, x, .638, .063, .053, -.138, .04, .01)
}

function tower(g, x) {
  g.box(brick, x - .037, x + .037, .111, .719, .002, .129)
  g.box(ochre, x - .039, x + .039, -.045, .091, -.01, .132)
  g.box(stone, x - .038, x + .038, .09, .136, .003, .133)
  for (const s of sides) {
    const u = x + .028 * s
    g.box(stone, u - .005, u + .005, .135, .711, .126, .134)
  }
  for (let i = 0; i < 12; i++) {
    const y = .163 + i * .044
    const u = x + (i % 2 ? -.009 : .009)
    g.panel(i % 3 ? 0xb25032 : 0xd77845, u - .011, u + .011, y, y + .014, .13)
  }
  for (const y of [.134, .299, .49, .623, .668, .713]) {
    const w = y === .668 || y === .134 ? .047 : .042
    g.panel(sienna, x - .036, x + .036, y - .008, y, .131, 1.31, .74)
    g.box(stone, x - w, x + w, y, y + .016, -.003, .14)
    g.box(cream, x - w - .002, x + w + .002, y + .014, y + .019, -.005, .143)
  }
  // A square spire with a lit arris, slate skirting and copper finial.
  const z = .068
  const corners = [[-1, 1], [1, 1], [1, -1], [-1, -1]]
  for (let i = 0; i < 4; i++) {
    const foot = j => [x + .044 * corners[j][0], .732, z + .072 * corners[j][1]]
    g.face(slate, [foot(i), foot((i + 1) % 4), [x, .831, z]], [.88, .51, .65, 1.39][i], 1.7)
    g.beam(0x55556b, foot(i), [x, .831, z], .003)
  }
  g.rod(ochre, [x, .825, z], [x, .839, z], .004, .002, 6)
}

// The hall and the fanlight over the door share a pointed arch. Work out
// from the glazing through a dark reveal, bevel, and cut sandstone blocks.
const eave = .634, peak = .801, hallWidth = .192

function arch(g, base, spring, radius, rise, trim, door = false) {
  const wall = door ? 0x784032 : brick
  const pane = door ? 0xffbb57 : glass
  const z = door ? .051 : .064
  const front = .09 + trim
  const top = x => [x, door ? .24 : peak - (peak - eave) * Math.abs(x) / hallWidth, .09]
  const profile = [[1, 0], [.973, .22], [.898, .409], [.766, .575], [.563, .73], [.298, .865], [0, 1]]
  for (const s of sides) {
    const line = (i, r, depth) => {
      const [u, v] = profile[i]
      return [s * u * (radius + r), spring + v * (rise + 1.39 * r), depth]
    }
    const inner = i => line(i, 0, z)
    const bevel = i => line(i, trim * .23, front - .009)
    const lip = i => line(i, trim * .42, front)
    const rim = i => line(i, trim, front)
    const outer = i => line(i, trim, .09)
    const upright = (ink, a, b, low, high) => g.face(ink, [
      [a[0], base, a[2]], [b[0], base, b[2]], b, a
    ], low, high)
    upright(ochre, inner(0), bevel(0), .42, .82)
    upright(cream, bevel(0), lip(0), .85, 1.22)
    upright(stone, lip(0), rim(0), .93, 1.07)
    upright(ochre, rim(0), outer(0), .76, .86)
    const shoulder = s * hallWidth
    upright(wall, outer(0), [shoulder, spring, .09], .91, .8)
    g.face(wall, [outer(0), [shoulder, spring, .09], top(shoulder), top(outer(0)[0])], .8, .98)
    for (let i = 0; i < profile.length - 1; i++) {
      const j = i + 1
      const band = (ink, a, b, light) => g.face(ink, [a(i), a(j), b(j), b(i)], light)
      g.face(pane, [[0, spring, z], inner(i), inner(j)], door ? 1.25 : 1.56, door ? .79 : 1.37)
      band(ochre, inner, bevel, .36 + .07 * i)
      band(cream, bevel, lip, 1.28 - .062 * i)
      band(i % 3 === 1 ? 0xf4bf77 : stone, lip, rim, .91 + .065 * i)
      band(stone, rim, outer, .83 + .08 * i)
      const a = outer(i), b = outer(j)
      g.face(wall, [a, b, top(b[0]), top(a[0])], .75, 1)
    }
    if (!door) g.box(cream, s * radius - .025, s * radius + .025, spring - .009, spring + .005, .086, .127)
  }
}

function tracery(g) {
  arch(g, .329, .535, .13, .111, .026)
  g.panel(glass, -.13, .13, .329, .535, .064, .29, 1.56)
  // Long, broken glints cross the panes behind the projecting mullions.
  g.face(0x497993, [[-.13, .428, .065], [.13, .562, .065], [.12, .594, .065], [-.13, .477, .065]], .45, 1)
  g.face(0x426d7d, [[-.13, .392, .065], [.13, .519, .065], [.13, .529, .065], [-.13, .403, .065]], .49, 1.01)
  for (const x of [-.065, 0, .065]) {
    g.box(stone, x - .006, x + .006, .326, x ? .621 : .652, .066, .087)
  }
  for (const y of [.427, .526]) g.box(cream, -.131, .131, y, y + .009, .066, .088)
  g.box(ochre, -.153, .153, .297, .322, .083, .121)
  g.box(cream, -.166, .166, .31, .332, .084, .129)
}

function entrance(g) {
  arch(g, .061, .154, .081, .05, .016, true)
  g.panel(shade, -.081, .081, .059, .154, .051)
  for (const s of sides) {
    const x = .035 * s, u = .157 * s
    // Paneled oak doors, diagonal reflections, fanlight and brass pulls.
    g.box(0x9b4526, x - .033, x + .033, .061, .154, .05, .058)
    g.panel(0x612723, x - .025, x + .025, .068, .092, .059, 1.5, .73)
    g.panel(glass, x - .025, x + .025, .101, .147, .059, .49, 1.41)
    g.face(0x54798c, [[x - .025, .107, .06], [x + .025, .13, .06], [x + .025, .146, .06], [x - .025, .122, .06]], .6, 1)
    g.box(gold, x * .3 - .003, x * .3 + .003, .097, .118, .059, .068)
    g.bar(shade, .042 * s, .154, .033 * s, .197, .006, .062, .01)
    g.panel(glass, .108 * s, .129 * s, .084, .191, .091, .23, 1.22)
    g.box(stone, u - .021, u + .021, .062, .24, .115, .161)
    g.box(ochre, u - .025, u + .025, .059, .104, .111, .164)
    for (const y of [.102, .226]) g.box(cream, u - .028, u + .028, y, y + .01, .108, .166)
  }
  g.box(shade, -.081, .081, .151, .158, .05, .062)
  g.box(shade, -.003, .003, .155, .204, .049, .061)
  // A sheltered landing, then three receding stone nosings and a short apron.
  g.box(ochre, -.184, .184, -.043, .061, .047, .182)
  g.box(stone, -.187, .187, .052, .063, .049, .184)
  for (let i = 0; i < 3; i++) {
    const w = .194 + .009 * i, top = .047 - .016 * i, z = .21 + .028 * i
    g.box(ochre, -w, w, -.039, top, z - .028, z)
    g.box(stone, -w - .003, w + .003, top - .006, top + .001, z - .027, z + .003)
  }
  g.box(0xe6b57c, -.173, .173, -.033, .006, .265, .304)
  g.box(ochre, -.183, .183, .232, .25, .087, .173)
  g.box(cream, -.188, .188, .245, .256, .08, .18)
  roof(g, .192, .032, .184, .265, .042, .042, 4)
}

function pennant(g) {
  const purple = 0x552578
  g.turn('y', 0, 0, .069, [[.785, .008], [.825, .008, brass], [.969, .004, ochre],
    [.973, .008, gold], [.984, .008, brass], [.987, 0, gold]], 8)
  g.oval(gold, [0, .984, .069], [.016, .015, .016], 8, 4)
  // The letter and cloth share the same folds, keeping the W legible from
  // oblique angles as well as from the middle of the quad.
  const cuts = [
    // x, hem, head, depth, light, bottom and top of the gold inlay
    [.006, .837, .985, .069, .66],
    [.028, .842, .988, .078, .89, .947, .947],
    [.053, .85, .99, .086, 1.04, .897, .952],
    [.068, .855, .991, .089, 1.09, .88, .918],
    [.085, .862, .991, .088, 1.08, .883, .955],
    [.105, .869, .989, .082, .99, .927, .958],
    [.131, .878, .984, .068, .85, .892, .922],
    [.148, .882, .98, .059, .78, .894, .961],
    [.174, .887, .972, .05, .7, .96, .96],
    [.202, .89, .962, .049, .73],
    [.231, .89, .951, .061, .94],
    [.27, .897, .936, .081, 1.31],
    [.302, .91, .931, .089, 1.06]
  ]
  for (let i = 1; i < cuts.length; i++) {
    const [x, a, b, z, k, l, h] = cuts[i - 1], [u, c, d, v, m, r, t] = cuts[i]
    g.face(purple, [[x, a, z], [u, c, v], [u, d, v], [x, b, z]], k * .71, m * 1.21)
    g.face(0x8859a6, [[x, b - .003, z + .0006], [u, d - .003, v + .0006], [u, d, v + .0006], [x, b, z + .0006]], m)
    if (l && r) {
      const points = [[x, l, z + .001], [u, r, v + .001]]
      if (r !== t) points.push([u, t, v + .001])
      if (l !== h) points.push([x, h, z + .001])
      g.face(glint, points, .96, 1.18)
      g.face(gold, points.map(([x, y, z]) => [x, y, z - .002]), .88, 1.07)
    }
  }
  g.face(purple, [[.302, .91, .089], [.343, .924, .084], [.302, .931, .089]], .76, 1.14)
}

function school(g) {
  // The sandstone basement continues to the rear of both wings.
  g.box(0x956344, -.644, .644, -.055, .058, -.407, .067)
  function course(ink, w, bottom, top, back, front) {
    g.box(ink, -w, w, bottom, top, back, .042)
    for (const s of sides) {
      const a = s < 0 ? -w : .18, b = s < 0 ? -.18 : w
      g.box(ink, a, b, bottom, top, .042, front)
    }
  }
  course(0xcf9464, .642, .055, .102, -.405, .068)
  course(stone, .65, .102, .117, -.411, .075)
  course(cream, .652, .116, .122, -.413, .078)
  for (let i = 2; i <= 6; i++) {
    for (const s of sides) g.panel(ochre, s * .097 * i, s * .097 * i + .003, .056, .101, .069)
  }
  g.box(ochre, -.644, .644, .295, .307, -.404, .069)
  g.box(stone, -.646, .646, .304, .311, -.406, .072)
  course(sienna, .65, .493, .511, -.41, .074)
  course(stone, .66, .505, .515, -.415, .079)
  for (const s of sides) {
    classrooms(g, s * .444, .064, 1, 0, .196, 3, .118, 1)
    classrooms(g, s * .64, -.168, 0, -s, .232, 3, .141, s < 0 ? .81 : .66)
    for (const z of [-.389, .053]) {
      const u = .631 * s
      g.box(0xd37247, u - .014, u + .014, .12, .493, z - .014, z + .014)
    }
    tower(g, s * .218)
    dormer(g, s * .412)
  }
  classrooms(g, 0, -.4, -1, 0, .64, 10, .126, .72)
  roof(g, .672, -.432, .088, .523, .142, .109, 6, .147)

  g.box(terra, -hallWidth, hallWidth, .053, eave, -.376, .032)
  g.box(terra, -.191, .191, .506, eave, -.411, -.373)
  for (const x of [-.108, 0, .108]) {
    g.box(stone, x - .033, x + .033, .538, .619, -.418, -.406)
    g.panel(glass, x - .026, x + .026, .547, .61, -.42, .51, 1.2)
    g.panel(stone, x - .003, x + .003, .547, .61, -.421)
  }
  g.panel(terra, -hallWidth, hallWidth, .24, .329, .09)
  gable(g, 0, eave, hallWidth, peak - eave, -.411, .09, .023, true)
  for (const [x, y] of [[-.079, .667], [-.048, .683], [-.021, .734], [.022, .709], [.074, .662]]) {
    g.panel(0xcb714a, x - .015, x + .015, y, y + .013, .091, .83, .96)
  }
  tracery(g)
  entrance(g)
  pennant(g)
}

// Sweep a folded strip along an outline. The shared cross sections keep
// the joins continuous along the crook, mudguards, and leather straps.
function sweep(g, ink, path, r, depth = r, count = 6) {
  let previous
  for (let i = 0; i < path.length; i++) {
    const [x, y, z] = path[i]
    const a = path[Math.max(0, i - 1)], b = path[Math.min(path.length - 1, i + 1)]
    const dx = b[0] - a[0], dy = b[1] - a[1], length = Math.hypot(dx, dy)
    const u = dy / length, v = -dx / length
    const row = []
    for (let j = 0; j < count; j++) {
      const angle = j * Math.PI * 2 / count
      row.push([x + r * u * Math.cos(angle), y + r * v * Math.cos(angle), z + depth * Math.sin(angle)])
    }
    if (previous) for (let j = 0; j < count; j++) {
      const k = (j + 1) % count, angle = (j + .5) * Math.PI * 2 / count
      const light = .89 + (.48 * v - .31 * u) * Math.cos(angle) + .18 * Math.sin(angle)
      g.face(ink, [previous[j], previous[k], row[k], row[j]], light, light * 1.06)
    }
    if (!i || i === path.length - 1) g.face(ink, row, .7)
    previous = row
  }
}

function lamppost(g) {
  const z = -.049, x = .003, lamp = -.231
  g.turn('y', x, 0, z, [[-.028, .067], [.012, .067, iron], [.022, .063, bronze],
    [.026, .061, brass], [.031, .053, patina], [.042, .048, bronze], [.068, .042, iron],
    [.175, .033, bronze], [.187, .04, patina], [.195, .04, brass], [.203, .032, bronze],
    [.211, .031, gold], [.22, .023, patina], [.616, .017, bronze], [.621, .023, brass],
    [.65, .023, patina], [.657, .025, gold], [.686, .025, bronze], [.693, .025, brass],
    [.726, .024, patina], [.733, .024, gold], [.751, .016, bronze]], 10)
  const bend = [[x, .746], [x, .836], [-.002, .872], [-.016, .899], [-.038, .92],
    [-.068, .935], [-.103, .942], [-.14, .943], [-.176, .938], [-.205, .923],
    [-.224, .905], [lamp, .88]]
  const curl = [[x, .721], [-.03, .75], [-.055, .778], [-.072, .81], [-.074, .842],
    [-.066, .868], [-.047, .879], [-.029, .873], [-.021, .859], [-.026, .846], [-.04, .844]]
  sweep(g, patina, bend.map(([x, y]) => [x, y, z]), .016, .016, 8)
  sweep(g, bronze, curl.map(([x, y]) => [x, y, z]), .01)
  g.turn('z', -.042, .851, z, [[-.015, 0], [-.015, .016, iron], [.013, .016, patina],
    [.018, .011, gold], [.022, 0, brass]], 8)

  // Flared six-light lantern. Each amber pane is framed by its own
  // scalloped spandrels and catches a warm, nearly white central glint.
  g.turn('y', lamp, 0, z, [[.595, 0], [.605, .016, brass], [.62, .019, gold],
    [.63, .025, bronze], [.637, .036, brass], [.644, .037, patina], [.662, .096, bronze],
    [.666, .111, gold], [.674, .111, brass], [.68, .099, iron]], 6)
  g.turn('y', lamp, 0, z, [[.789, .113], [.794, .134, iron], [.802, .135, brass],
    [.808, .128, patina], [.851, .045, bronze], [.857, .034, patina], [.861, .034, gold],
    [.871, .024, bronze], [.882, .019, brass], [.886, 0, gold]], 6)
  for (let i = 0; i < 6; i++) {
    const a = i * Math.PI / 3, b = a + Math.PI / 3
    const point = (u, v, offset = 0) => {
      const r = .097 + .018 * v + offset
      return [lamp + r * ((1 - u) * Math.cos(a) + u * Math.cos(b)), .676 + .117 * v,
        z + r * ((1 - u) * Math.sin(a) + u * Math.sin(b))]
    }
    g.face(0xffb548, [point(0, 0), point(1, 0), point(1, 1), point(0, 1)], 1.25, .81)
    const pane = [[.06, .04], [.94, .04], [.91, .6], [.77, .758], [.5, .89], [.23, .758], [.09, .6]]
      .map(([u, v]) => point(u, v, .001))
    for (let j = 0; j < pane.length; j++) {
      g.face(0xffe08c, [pane[j], pane[(j + 1) % pane.length], point(.5, .381, .003)], .97, 2.5)
    }
    g.face(0xfffacf, [point(.28, .18, .004), point(.72, .18, .004), point(.739, .437, .004),
      point(.5, .671, .004), point(.261, .437, .004)], .97, 1.13)
    for (const u of [0, 1]) {
      g.face(bronze, [point(u, 1, .002), point(.5, 1, .002), point(.5, .921, .002),
        point(.2 + .6 * u, .785, .002), point(u, .56, .002)], .72, .98)
    }
    g.rod(bronze, point(0, 0, .001), point(0, 1, .001), .006, .008, 6)
    g.beam(patina, [lamp + .127 * Math.cos(a), .808, z + .127 * Math.sin(a)],
      [lamp + .044 * Math.cos(a), .851, z + .044 * Math.sin(a)], .005)
  }
}

const ruby = 0xdf3923, red = 0xf2572c, oxblood = 0x8d271d
const tyre = 0x16242a, steel = 0xbbad91
const axle = .138, frameZ = .049, rear = -.238, front = .247

function bicycleWheel(g, x) {
  // Hollow tyres, rolled brass beads and staggered spoke ends at the hub.
  g.turn('z', x, axle, frameZ, [[-.008, .119], [-.012, .129, tyre], [-.008, .137, 0x28353a],
    [0, .141, tyre], [.009, .138, 0x334246], [.014, .13, tyre], [.013, .123, brass],
    [.011, .118, glint], [-.005, .116, steel], [-.008, .119, iron]], 32)
  for (let i = 0; i < 14; i++) {
    const a = i * Math.PI / 7, s = i % 2 ? -1 : 1
    const at = (angle, r, z) => [x + r * Math.cos(angle), axle + r * Math.sin(angle), frameZ + z]
    g.beam(i % 3 ? steel : 0x556367, at(a + .34 * s, .014, s * .009), at(a, .118, 0), .0039, .003)
  }
  g.turn('z', x, axle, frameZ, [[-.036, 0], [-.036, .012, brass], [-.026, .019, iron],
    [.025, .019, bronze], [.031, .017, iron], [.037, .012, gold], [.039, 0, brass]], 10)
  const start = x === rear ? .78 : .58
  const path = []
  for (let i = 0; i <= 13; i++) {
    const a = start + i / 13 * (3.26 - start)
    path.push([x + .154 * Math.cos(a), axle + .154 * Math.sin(a), frameZ])
  }
  sweep(g, ruby, path, .009, .024, 8)
  const [u, v] = path[0]
  g.rod(gold, [u - .002, v + .003, frameZ], [u + .002, v - .003, frameZ], .012, .012, 6)
}

function drive(g) {
  const x = -.05, y = .112
  // The two chain runs follow different tangents around the large front cog.
  for (const s of sides) {
    g.rod(iron, [rear - .002, axle + .017 * s, .081], [x, y + .043 * s, .081], .0046, .0046, 5)
    g.bar(brass, rear, axle + .017 * s, x, y + .043 * s, .0025, .086, 0)
  }
  g.turn('z', x, y, 0, [[.073, .027], [.073, .045, iron], [.082, .046, tyre],
    [.087, .041, brass], [.089, .032, gold], [.085, .027, bronze], [.073, .027, iron]], 16)
  for (let i = 0; i < 5; i++) {
    const a = i * Math.PI * .4
    g.bar(brass, x, y, x + .032 * Math.cos(a), y + .032 * Math.sin(a), .008, .085, .008)
  }
  g.turn('z', x, y, frameZ, [[-.043, 0], [-.043, .015, iron], [.046, .017, bronze],
    [.05, .011, gold], [.055, 0, brass]], 8)
  for (const s of sides) {
    const z = frameZ + .045 * s
    g.rod(iron, [x, y, z], [x - .033 * s, y - .053 * s, z], .008, .006, 6)
    g.box(tyre, x - .033 * s - .022, x - .033 * s + .022, y - .053 * s - .007,
      y - .053 * s + .006, z - .019, z + .019)
    g.panel(gold, x - .033 * s - .015, x - .033 * s + .015, y - .053 * s - .004,
      y - .053 * s + .001, z + .02)
  }
}

function saddle(g) {
  g.rod(steel, [-.128, .367, frameZ], [-.151, .444, frameZ], .01, .01, 8)
  for (const s of sides) {
    const z = frameZ + .021 * s
    g.rod(iron, [-.188, .44, z], [-.147, .423, z], .006, .006, 5)
    g.rod(iron, [-.147, .423, z], [-.088, .437, z], .006, .006, 5)
  }
  // A hand-cut leather saddle, broad behind the post and narrow at the nose.
  let last
  for (const [x, y, w, h] of [[-.214, .455, .037, .012], [-.194, .459, .056, .02],
    [-.157, .455, .051, .021], [-.117, .452, .023, .015], [-.072, .453, .016, .011]]) {
    const ring = [[-1, .5], [-.73, 1], [.73, 1], [1, .5], [.91, -.52], [.61, -1], [-.61, -1], [-.91, -.52]]
      .map(([u, v]) => [x, y + h * v, frameZ + w * u])
    if (!last) g.face(0x964323, ring)
    else for (let i = 0; i < 8; i++) {
      const j = (i + 1) % 8
      const ink = [0xc96733, 0xde743d, 0xf09a52, 0xbb552c, 0x81371d, shade, shade, 0x8f4024][i]
      g.face(ink, [last[i], last[j], ring[j], ring[i]], .87, 1.11)
    }
    last = ring
  }
  g.face(0x914324, last)
  for (const s of sides) g.oval(gold, [-.188, .457, frameZ + s * .055], [.005, .005, .003], 6, 3)
}

function handlebars(g) {
  g.rod(steel, [.133, .376, frameZ], [.114, .464, frameZ], .011, .011, 8)
  g.rod(iron, [.112, .456, frameZ], [.157, .476, frameZ], .012, .01, 8)
  for (const s of sides) {
    const y = .498 - .026 * s
    const end = [.147, y, frameZ + .092 * s]
    g.rod(patina, [.156, .475, frameZ], end, .008, .007, 6)
    g.rod(brass, end, [.13, y, end[2]], .011, .011, 6)
    g.rod(0x964524, [.132, y, end[2]], [.078, y - .005, end[2]], .012, .014)
    g.rod(gold, [.086, y - .004, end[2]], [.081, y - .004, end[2]], .015, .015, 6)
  }
  g.turn('y', .152, .475, .088, [[0, .012], [.008, .018, iron], [.015, .018, gold],
    [.023, .012, brass], [.027, 0, glint]], 8)
  sweep(g, iron, [[.134, .472, .14], [.18, .477, .127], [.207, .465, .112], [.221, .45, .092],
    [.221, .412, .078], [.204, .38, .067], [.166, .33, .062]], .0032, .0032, 5)
  g.rod(iron, [.172, .294, frameZ], [.226, .35, frameZ], .006, .006, 5)
  g.turn('x', .234, .354, frameZ, [[-.028, 0], [-.018, .02, iron], [.002, .026, bronze],
    [.007, .026, gold], [.014, .022, brass], [.018, .015, glint], [.021, 0, 0xfffac4]], 10)
}

function bicycleRack(g) {
  for (const s of sides) {
    const z = frameZ + s * .036
    g.rod(iron, [rear, axle, z], [-.338, .329, z], .0044, .005, 5)
    g.rod(bronze, [rear, axle, z], [-.206, .329, z], .0043, .005, 5)
    g.rod(iron, [-.369, .326, z], [-.133, .335, z], .006, .005, 6)
  }
  g.box(bronze, -.367, -.184, .327, .338, .002, .097)
  g.box(ruby, -.382, -.366, .305, .328, .03, .069)
  // The books sit over the rear wheel, under a buckled leather strap.
  binding(g, -.274, .338, .048, .091, .054, .022, .027, 0x3d3362)
  binding(g, -.285, .36, .048, .086, .054, .022, -.038, patina)
  binding(g, -.274, .382, .048, .078, .054, .022, .043, sienna)
  g.box(0x743c22, -.318, -.298, .33, .409, -.01, .107)
  g.box(brass, -.321, -.295, .36, .377, .107, .111)
  g.panel(shade, -.315, -.301, .365, .373, .112)
  g.panel(ruby, -.236, -.225, .355, .397, .104)
}

function campus(g) {
  lamppost(g)
  bicycleWheel(g, rear)
  bicycleWheel(g, front)
  const pedal = [-.05, .112, frameZ], seat = [-.128, .365, frameZ]
  const stem = [.131, .381, frameZ], fork = [.163, .287, frameZ]
  g.rod(ruby, pedal, seat, .016, .015)
  g.rod(ruby, seat, stem, .017, .016)
  g.rod(red, pedal, fork, .018, .016)
  g.rod(oxblood, [.169, .275, frameZ], [.125, .399, frameZ], .017, .019)
  g.rod(ruby, fork, stem, .018, .019)
  for (const s of sides) {
    const hub = [rear, axle, frameZ + s * .024]
    g.rod(ruby, hub, [-.05, .112, frameZ + s * .019], .009, .012, 6)
    g.rod(red, hub, seat, .008, .011, 6)
    g.rod(ruby, [front, axle, frameZ + s * .024], [.208, .177, frameZ + s * .025], .009, .011, 6)
    g.rod(red, [.208, .177, frameZ + s * .025], [.162, .292, frameZ + s * .02], .011, .013, 6)
  }
  // Enamel pinstripes and the ivory bands wrap the frame tubes.
  function band(a, b, start, end, ink, r) {
    const at = t => a.map((v, i) => v + t * (b[i] - v))
    g.rod(ink, at(start), at(end), r, r, 8)
  }
  band(pedal, seat, .68, .724, gold, .0165)
  band(pedal, seat, .92, 1.06, brass, .017)
  band(seat, stem, .69, .89, cream, .0175)
  band(seat, stem, .87, .91, gold, .018)
  band(pedal, fork, .652, .86, cream, .0185)
  band(pedal, fork, .614, .654, gold, .019)
  band(stem, fork, -.12, .04, gold, .02)
  band(stem, fork, .82, 1.04, brass, .021)
  g.rod(iron, [-.092, .119, .031], [-.147, -.006, -.039], .005, .007, 6)
  bicycleRack(g)
  drive(g)
  saddle(g)
  handlebars(g)
}

const seatHeight = .417
function timber(g, ink, y, z, height, depth, index, seat = false) {
  const h = y + height, back = z - depth, w = seat ? .822 : .854
  const edge = [
    [y, back + .008], [y, z - .01], [y + .01, z], [h - .009, z],
    [h, z - .009], [h, back + .008], [h - .008, back], [y + .009, back]
  ]
  const ring = (x, scale) => edge.map(([v, d]) => [
    x, (v - y - height / 2) * scale + y + height / 2, (d - z + depth / 2) * scale + z - depth / 2
  ])
  const shades = [.36, .62, .94, 1.54, 1.27, .97, .7, .54]
  let last
  for (const [x, scale] of [[-w, .78], [-w + .012, 1], [w - .012, 1], [w, .78]]) {
    const row = ring(x, scale)
    if (last) for (let i = 0; i < 8; i++) {
      const j = (i + 1) % 8, light = shades[i] * (scale === 1 ? 1 : .68)
      g.face(ink, [last[i], row[i], row[j], last[j]], light * .86, light * 1.11)
    }
    if (scale < 1) g.face(ink, row, x > 0 ? .65 : .87)
    last = row
  }

  // A few tapered cuts in the grain and brass carriage bolts.
  for (let i = 0; i < 6; i++) {
    const x = -.735 + i * .25 + .043 * Math.cos(index * 5 + i)
    const v = .019 + .016 * (1 + Math.sin(i * 8 + index))
    const at = (u, a) => seat ? [x + u, h + .0008, z - .014 - v + a] : [x + u, y + v + a, z + .0008]
    g.face(i % 2 ? 0xf0a05a : 0x984023, [at(0, .002), at(.076, -.002), at(.195, .001), at(.084, .004)], .81, .98)
  }
  if (!seat || index === 3) for (const s of sides) {
    g.turn('z', .763 * s, y + height * .5, z, [[0, .014], [.004, .012, shade],
      [.009, .009, brass], [.011, 0, gold]], 7)
  }
}

function benchEnd(g, s) {
  const x = .786 * s
  // Shape the casting in its own side elevation, then turn it to face out.
  const side = {
    face(ink, points, ...light) {
      g.face(ink, points.map(([z, y, x]) => [x, y, z]), ...light)
    }
  }
  function rail(ink, path, r, depth) {
    sweep(side, ink, path.map(([z, y]) => [z, y, x]), r, depth)
  }
  for (const dir of sides) {
    const z = .219 * dir
    g.box(iron, x - .058, x + .058, -.033, .012, z - .048, z + .048)
    g.box(patina, x - .05, x + .05, .012, .026, z - .04, z + .04)
    rail(bronze, [[z, .02], [.211 * dir, .123], [.19 * dir, .196],
      [.145 * dir, .264], [.105 * dir, .337]], .038, .047)
  }
  rail(patina, [[-.216, .074], [-.164, .171], [-.09, .22], [0, .237],
    [.09, .22], [.164, .171], [.216, .074]], .015, .025)
  rail(iron, [[-.232, .328], [.105, .328], [.137, .317], [.232, .317]], .038, .052)
  rail(bronze, [[-.238, .328], [-.257, .576], [-.323, .817]], .026, .035)
  rail(patina, [[-.245, .553], [-.16, .59], [-.044, .611], [.076, .615],
    [.172, .606], [.233, .583], [.261, .551], [.25, .517], [.218, .509]], .025, .043)
  rail(bronze, [[-.191, .424], [-.13, .486], [-.045, .536], [.065, .56], [.183, .569], [.233, .577]], .018, .027)
  rail(bronze, [[.216, .52], [.201, .475], [.196, .435], [.175, .41]], .022, .033)
  rail(iron, [[-.165, .409], [-.21, .46], [-.22, .555]], .017, .032)
  g.box(bronze, x - .054, x + .054, .405, .431, .12, .228)
  g.turn('z', x, .544, .273, [[0, .024], [.014, .023, bronze], [.021, .013, brass], [.026, 0, glint]], 8)
  for (const z of [-.153, .153]) {
    g.turn('x', x, .321, z, [[s * .039, .018], [s * .055, .016, patina], [s * .062, 0, brass]], 6)
  }
}

function bench(g) {
  g.box(iron, -.787, .787, .288, .348, -.176, -.129)
  g.box(bronze, -.79, .79, .3, .342, .157, .208)
  for (let i = 0; i < 4; i++) {
    const thick = i === 3 ? .083 : .06
    timber(g, [0xc5783d, 0xd28647, 0xce7036, 0xc36231][i], seatHeight - thick, -.104 + .116 * i, thick, .109, i, true)
  }
  for (let i = 0; i < 3; i++) {
    timber(g, [0xb9572e, 0xc66936, 0xd97b3f][i], .533 + .101 * i, -.195 - i * .021, .093, .057, i)
  }
  for (const s of sides) benchEnd(g, s)
  // Soft brown contact strips stop at the gaps between slats.
  for (const [x, w, from, to] of [[.09, .202, -.146, .17], [.519, .2, -.058, .223]]) {
    for (let i = 0; i < 4; i++) {
      const z = -.114 + .116 * i
      const a = Math.max(z - .09, from), b = Math.min(z, to)
      if (a >= b) continue
      const depth = seatHeight + .0013
      g.face(0x934a29, [[x - w, depth, a], [x + w, depth, a], [x + w - .018, depth, b],
        [x - w + .018, depth, b]], .64, 1.14)
    }
  }
}

const violet = 0x60398d, plum = 0x37204f, lilac = 0x9268bb

// The schoolbag and its smaller front pocket use nested, rounded canvas
// gussets. A raised binding follows each seam all the way over the crown.
function pouch(g, x, y, back, front, w, h, ink) {
  const section = [[-.83, 0], [-.97, .043], [-1, .163], [-.99, .604], [-.932, .751],
    [-.8, .865], [-.596, .947], [-.337, .987], [0, 1], [.337, .987], [.596, .947],
    [.8, .865], [.932, .751], [.99, .604], [1, .163], [.97, .043], [.83, 0]]
  const ring = (z, scale) => section.map(([u, v]) => [x + u * w * scale, y + (.5 + (v - .5) * scale) * h, z])
  const loops = [ring(back, .84), ring(back + .028, .99), ring(front - .022, 1), ring(front, .88)]
  g.face(plum, loops[0], .66, 1.13)
  for (let i = 1; i < loops.length; i++) {
    for (let j = 0; j < section.length; j++) {
      const k = (j + 1) % section.length, a = loops[i - 1], b = loops[i]
      const tone = .61 + .66 * section[j][1] - .22 * section[j][0]
      g.face(ink, [a[j], a[k], b[k], b[j]], tone * .78, tone * (i === 3 ? 1.14 : .97))
    }
  }
  const face = loops[3]
  for (let i = 0; i < face.length; i++) {
    const k = (i + 1) % face.length
    g.face(ink, [face[i], face[k], [x, y + .52 * h, front + .005]], .78 + .27 * section[i][1], 1.1)
  }
  sweep(g, 0x7c53a6, face.slice(1, -1), .005, .006, 5)
}

function backpack(g) {
  const x = .09
  // Rolled grab handle, rear straps and the loose shoulder strap that
  // spills over the edge of the seat.
  sweep(g, violet, [[.025, .844, -.056], [.03, .89, -.06], [.047, .919, -.061], [.082, .93, -.06],
    [.118, .923, -.056], [.138, .899, -.055], [.15, .852, -.054]], .015, .019)
  for (const s of sides) {
    sweep(g, plum, [[x + s * .046, .801, -.133], [x + s * .167, .782, -.162],
      [x + s * .224, .722, -.124], [x + s * .231, .615, -.102],
      [x + s * .216, .534, -.076], [x + s * .127, .459, -.052]], .023, .037)
  }
  sweep(g, violet, [[-.043, .531, .108], [-.101, .523, .162], [-.155, .498, .214],
    [-.18, .449, .26], [-.178, .354, .283], [-.172, .285, .286], [-.143, .246, .287],
    [-.098, .233, .286], [-.047, .245, .285], [-.01, .279, .279],
    [.011, .329, .267], [.018, .405, .259], [.011, .45, .123]], .015, .024)
  g.box(0x64361f, -.202, -.157, .309, .35, .261, .309)
  for (const y of [.311, .339]) g.box(brass, -.202, -.156, y, y + .009, .307, .313)

  pouch(g, x, .455, -.139, .124, .193, .404, violet)
  // Chestnut leather base and stitched binding.
  const leather = (h, w, d) => [[-.83, 1], [.83, 1], [1, .72], [1, -.72],
    [.83, -1], [-.83, -1], [-1, -.72], [-1, .72]].map(([u, v]) => [x + u * w, h, .007 + v * d])
  const base = leather(seatHeight, .16, .131)
  const edge = leather(.43, .184, .149)
  const rim = leather(.478, .19, .148)
  g.face(shade, base)
  g.face(0x9e512a, rim)
  for (let i = 0; i < 8; i++) {
    const j = (i + 1) % 8, light = [1, .8, .68, .6, .64, .72, .91, 1.1][i]
    g.face(0x8f4626, [base[i], base[j], edge[j], edge[i]], light * .76, light)
    g.face(0xb86234, [edge[i], edge[j], rim[j], rim[i]], light * .81, light * 1.12)
  }
  for (let i = 0; i < 13; i++) {
    const u = -.056 + .023 * i
    g.panel(0xe9a159, u, u + .012, .463, .467, .157)
  }
  // Main zipper and pull.
  sweep(g, plum, [[-.081, .558, .122], [-.079, .692, .122], [-.063, .746, .122],
    [-.025, .796, .122], [.028, .826, .122], [.089, .836, .122], [.15, .826, .122],
    [.205, .796, .122], [.243, .746, .122], [.259, .692, .122], [.261, .602, .122]], .006)
  g.rod(gold, [.234, .761, .125], [.251, .718, .144], .009, .006, 6)
  g.oval(brass, [.252, .711, .144], [.01, .014, .006], 6, 3, .22)
  for (let i = -8; i <= 8; i++) {
    const u = i * .015, h = .673 - 1.9 * u * u
    g.bar(lilac, x + u - .004, h + .014 * u, x + u + .004, h - .014 * u, .003, .13, 0)
  }
  pouch(g, x, .476, .108, .193, .142, .165, 0x684198)
  g.panel(plum, -.026, .206, .593, .605, .2)
  g.panel(lilac, -.024, .203, .605, .61, .2)
  g.box(gold, -.018, -.004, .564, .601, .2, .214)
  g.panel(ochre, -.014, -.008, .569, .579, .215)
  // Enamel bottle tucked in a gathered side pocket.
  g.turn('y', .289, 0, .026, [[.496, .046], [.629, .046, brass], [.651, .04, gold],
    [.663, .03, cream], [.67, .03, bronze], [.676, .038, patina], [.694, .037, bronze], [.696, 0, patina]], 10)
  g.turn('y', .284, 0, .026, [[.45, 0], [.464, .046, plum], [.51, .057, violet],
    [.591, .057, violet], [.599, .061, lilac], [.61, .061, violet], [.611, .042, plum]], 10)
}

function binding(g, x, y, z, w, d, height, angle, ink) {
  const c = Math.cos(angle), s = Math.sin(angle)
  const p = (u, h, v) => [x + u * c - v * s, y + h * height, z + u * s + v * c]
  function layer(material, a, b, base, top) {
    const corners = [[-a, b], [a, b], [a, -b], [-a, -b]]
    const lower = corners.map(([u, v]) => p(u, base, v))
    const upper = corners.map(([u, v]) => p(u, top, v))
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4
      const light = [.96, .81, .49, .75][i]
      g.face(i === 3 ? ink : material, [lower[i], lower[j], upper[j], upper[i]], light * .86, light * 1.11)
    }
    if (material === ink) {
      g.face(material, upper, 1.25)
      g.face(material, lower, .51)
    }
  }
  layer(ink, w, d, 0, .2)
  layer(0xffdfa0, w - height * .13, d - height * .16, .2, .8)
  layer(ink, w, d, .8, 1)
}

function books(g) {
  binding(g, .533, seatHeight, .085, .181, .134, .056, .115, bronze)
  binding(g, .539, seatHeight + .056, .063, .167, .126, .056, -.107, oxblood)

  // Curved page blocks open at a shallow valley. Individual folds catch
  // the daylight along the turned corners, with a ribbon over the fore-edge.
  const spine = .532
  const at = (u, v, h) => [spine + u - v * .024, .541 + h + v * .036, .206 - v * .241 - u * .089]
  const fold = [[0, 0], [.029, .029], [.066, .045], [.117, .049], [.18, .04]]
  for (const s of sides) {
    for (let i = 1; i < fold.length; i++) {
      const [a, h] = fold[i - 1], [b, k] = fold[i]
      const p = (u, v, y) => at(s * u, v, y)
      const tone = i === 1 ? .73 : i < 4 ? 1.07 : .92
      g.face(0xffefa9, [p(a, 0, h), p(b, 0, k), p(b, 1, k), p(a, 1, h)], tone, tone * 1.1)
      g.face(0x9a552e, [p(a, 0, h - .025), p(b, 0, k - .025), p(b, 1, k - .025), p(a, 1, h - .025)], .7)
      for (const v of [0, 1]) {
        g.face(cream, [p(a, v, h - .019), p(b, v, k - .019), p(b, v, k), p(a, v, h)], .68, 1.12)
        g.face(0xc68649, [p(a, v, h - .025), p(b, v, k - .025), p(b, v, k - .019), p(a, v, h - .019)])
      }
      if (i < 3) continue
      for (let j = 0; j < 5; j++) {
        const v = .23 + .118 * j
        g.face(0xe7c484, [p(a, v, h + .001), p(b, v, k + .001), p(b, v + .018, k + .001), p(a, v + .018, h + .001)])
      }
    }
    g.face(cream, [at(.18 * s, 0, .015), at(.18 * s, 1, .015), at(.18 * s, 1, .04), at(.18 * s, 0, .04)], .79, 1.01)
  }
  sweep(g, ruby, [[spine - .004, .561, .166], [spine, .555, .207], [.522, .51, .242],
    [.507, .412, .261], [.491, .32, .269]], .009, .004, 4)
}

function quad(g) {
  bench(g)
  backpack(g)
  books(g)
  // Fallen blossoms echo the cherry trees without closing the open seat.
  for (const [x, z, tilt] of [[-.692, .004, .7], [-.634, -.014, -.36], [-.473, .134, .28],
    [-.312, -.087, -.47], [-.203, .155, .18], [.342, .204, -.56]]) {
    g.oval(0xf8a7a4, [x, seatHeight + .006, z], [.024, .005, .014], 6, 3, tilt * .26)
    g.leaf(0xffd1bb, [x - .016, .425, z], [x + .019, .431, z + .016 * tilt], .018, 1.18)
  }
  for (const x of [-.716, .844]) {
    for (let i = -2; i <= 2; i++) {
      g.leaf(i % 2 ? 0x71933b : 0xa2b640, [x, -.018, -.173],
        [x + i * .04, .093 - .016 * Math.abs(i), -.191 + .04 * Math.sin(i * 3.6)], .033, i * .73, .014)
    }
    g.oval(0xffb4af, [x, .018, -.155], [.022, .011, .014], 6, 3, .23)
  }
}

export function create(name) {
  const g = craft()
  if (name === 'school') school(g)
  else if (name === 'campus') campus(g)
  else if (name === 'quad') quad(g)
  else throw new Error('Unknown Foster landmark ' + name)
  return g.mesh()
}
