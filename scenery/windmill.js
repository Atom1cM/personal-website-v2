import { Group } from 'three'
import { TAU } from '../route.js'
import { craft } from './craft.js'

const { sin, cos } = Math
const mast = -.078, axle = .787, nose = .119
const iron = 0x394349, slate = 0x576771, zinc = 0x9caeac, pewter = 0xd3cfb3
const rust = 0x8b4a31, oxblood = 0x792f24, enamel = 0xb6452d, brass = 0xe6a653

const radial = (a, r, z) => [r * cos(a), r * sin(a), z]

function rivet(g, x, y, z, radius, ink) {
  g.turn('z', x, y, z, [[0, radius], [.004, radius * .8, rust], [.004, 0, ink]], 5, true)
}

// Rolled sheet metal. Each station gives the radius, sweep, half angle
// and pitch of the chord. The narrow returns catch light at either edge.
const stations = [
  [.089, -.059, .113, .014], [.098, -.041, .132, .015],
  [.148, .007, .136, .018], [.195, .028, .133, .020],
  [.208, .032, .131, .021], [.213, .035, .118, .021]
]
const chord = [[-1, -.7], [-.84, -1], [-.43, -.4], [.21, .5], [.81, .8], [1, .64]]

function sail(g, i) {
  const angle = i * TAU / 18
  const rows = stations.map(([r, sweep, w, pitch]) =>
    chord.map(([u, v]) => radial(angle + sweep + u * w, r, v * pitch)))
  const weather = 1 + .094 * sin(i * 4.7) + .067 * cos(i * 2.02)
  const metal = [slate, 0x768d95, 0xaebeb9, 0xd7d6bc, 0xffedc0]
  const paint = [oxblood, 0x9b3927, enamel, 0xcf5634, 0xf48d54]
  const tone = [.52, .8, 1.12, 1, .91, .72]
  for (let j = 1; j < rows.length; j++) {
    const a = rows[j - 1], b = rows[j]
    const ink = j === 4 ? paint : metal
    const low = tone[j - 1] * weather, high = tone[j] * weather
    for (let k = 0; k < chord.length - 1; k++) {
      // Let a few cloudy facets of old zinc show through the brighter
      // folds. Cut chips out of the paint itself, without a decal layer.
      if ((j === 2 && k === 2) || (j === 3 && k === 3)) {
        g.face(ink[k], [a[k], a[k + 1], b[k + 1]], low, high)
        g.face(j === 2 ? 0x9aacaa : 0xc6c5aa, [b[k + 1], b[k], a[k]], high, low)
      } else if (j === 4 && k === 2 && i % 4 === 1) {
        const chip = b[k].map((p, d) => p * .72 + a[k][d] * .28)
        g.face(ink[k], [a[k], a[k + 1], b[k + 1], chip], low, high)
        g.face(metal[k], [b[k], b[k + 1], chip], high, low)
      } else {
        g.face(ink[k], [a[k], a[k + 1], b[k + 1], b[k]], low, high)
      }
    }
  }
  // Fold the cut ends around the back, leaving a dark edge in profile.
  for (const row of [rows[0], rows.at(-1)]) {
    const back = row.map(([x, y, z]) => [x, y, z - .003])
    for (let j = 1; j < row.length; j++) {
      g.face(slate, [back[j - 1], back[j], row[j], row[j - 1]], .42, 1.18)
    }
  }
}

function wheel() {
  const g = craft()
  // Two hoops hold six three-sail sections. Spokes come from both sides
  // of the casting, making a shallow truss behind the plane of the fan.
  for (const [r, z] of [[.099, -.014], [.181, -.018]]) {
    g.turn('z', 0, 0, 0, [
      [z - .006, r], [z, r + .0035, iron], [z, r - .0035, zinc], [z - .006, r, slate]
    ], 36, true)
  }
  for (let i = 0; i < 6; i++) {
    const a = i * TAU / 6 - .041
    const joint = radial(a, .098, -.017)
    g.beam(slate, radial(a, .022, .018), joint, .008, .006)
    g.beam(iron, radial(a + .23, .023, -.04), radial(a + .34, .099, -.018), .006, .005)
    g.beam(slate, joint, radial(a + .07, .182, -.021), .007, .006)
  }
  for (let i = 0; i < 18; i++) sail(g, i)

  // Raised spoke flanges, recessed red enamel, and a brass axle nut.
  g.turn('z', 0, 0, 0, [
    [-.044, 0], [-.044, .029, iron], [-.035, .029, oxblood], [-.035, .021, rust],
    [.011, .021, enamel], [.011, .034, iron], [.021, .034, oxblood],
    [.025, .031, 0xe36939], [.025, .019, enamel], [.029, .017, oxblood],
    [.029, .013, pewter], [.034, .012, slate], [.034, 0, iron]
  ], 18, true)
  g.turn('z', 0, 0, 0, [[.033, .01], [.039, .01, rust], [.042, .008, brass],
    [.042, 0, 0xffdc86]], 6, true)
  for (let i = 0; i < 6; i++) {
    const a = i * TAU / 6
    rivet(g, .025 * cos(a), .025 * sin(a), .024, .0037, brass)
  }
  const fan = g.mesh()
  fan.position.set(mast, axle, nose)
  return fan
}

function tail(g) {
  // A furled vane angles back from the hinge. Keep the boom and both
  // sides of the rolled rim visible as the trail goes past the tower.
  const point = (x, y, z = 0) => [x, axle + y, -.019 - (x - mast) * .42 + z]
  for (const side of [-1, 1]) {
    g.beam(slate, point(mast, side * .012), point(.281, side * .041), .009, .008)
  }
  g.beam(iron, point(.042, -.022), point(.135, .029), .006, .005)
  g.beam(zinc, point(.136, .029), point(.182, -.029), .007, .005)
  const rim = [[.148, -.025], [.171, -.034], [.28, -.072], [.301, -.059],
    [.301, .064], [.281, .078], [.171, .043], [.148, .032]]
  const outline = (scale, depth) => rim.map(([x, y]) =>
    point(.235 + (x - .235) * scale, .004 + (y - .004) * scale, depth))
  const back = outline(1, -.005), edge = outline(1, .006)
  const lip = outline(.948, .009), trim = outline(.866, .009), plate = outline(.812, .008)
  const hub = point(.238, .004, .008)
  for (let i = 0; i < rim.length; i++) {
    const k = (i + 1) % rim.length
    const strip = (ink, a, b) => g.face(ink, [a[i], a[k], b[k], b[i]], .83, 1.08)
    strip(i < 4 ? iron : zinc, back, edge)
    strip(i < 4 ? oxblood : 0xe98a50, edge, lip)
    strip(enamel, lip, trim)
    strip(0xeebd75, trim, plate)
    g.face(enamel, [plate[i], plate[k], hub], i < 4 ? .69 : 1.23, 1.02)
    g.face(rust, [back[i], back[k], point(.238, .004, -.007)], .67, 1)
  }
  // The Lone Star is pressed into the sheet, with a crease on each ray.
  const star = (a, r, z) => point(.239 - sin(a) * r, .004 + cos(a) * r, z)
  for (let i = 0; i < 5; i++) {
    const a = i * TAU / 5
    for (const side of [-1, 1]) {
      g.face(side < 0 ? 0xf2d99f : 0xffefc3,
        [star(a, .038, .011), star(a + side * TAU / 10, .016, .011), star(0, 0, .017)], .92, 1.14)
    }
  }
}

const span = y => .128 - y * .154
const levels = [.061, .24, .393, .518, .636]

function pier(g, x, z) {
  // Tapered limestone block with a chamfer around the top and an iron shoe.
  const square = (y, r) => [[x - r, y, z + r], [x + r, y, z + r], [x + r, y, z - r], [x - r, y, z - r]]
  const base = square(-.026, .027), shoulder = square(.021, .023), cap = square(.027, .018)
  const stone = [0xb4936b, 0x8a7259, 0x947557, 0xd6b080]
  for (let j = 0; j < 4; j++) {
    const k = (j + 1) % 4
    g.face(stone[j], [base[j], base[k], shoulder[k], shoulder[j]], .52, 1.05)
    g.face(stone[j], [shoulder[j], shoulder[k], cap[k], cap[j]], 1.1, 1.54)
  }
  g.face(0xe9cb94, cap)
  g.box(rust, x - .016, x + .016, .026, .034, z - .016, z + .016)
}

function leg(g, sx, sz) {
  pier(g, mast + sx * .125, sz * .125)
  // Each corner is one length of folded angle iron, with the returns
  // facing into the tower. The patina darkens close to the footings.
  const section = (y, w) => [[.56, 1], [-1, 1], [-1, .52], [.54, .52], [.54, -1], [1, -1], [1, .56]]
    .map(([u, v]) => [mast + sx * (span(y) + u * w), y, sz * (span(y) + v * w)])
  const foot = section(.032, .01), knee = section(.106, .0095), crown = section(.677, .0065)
  const metals = [sz > 0 ? slate : 0x687170, pewter, iron, 0x435256, zinc,
    sx < 0 ? zinc : iron, sx < 0 ? pewter : 0x859698]
  for (let j = 0; j < foot.length; j++) {
    const k = (j + 1) % foot.length
    g.face(j === 0 ? 0x745542 : metals[j], [foot[j], foot[k], knee[k], knee[j]], .56, .86)
    g.face(metals[j], [knee[j], knee[k], crown[k], crown[j]], .81, 1.14)
  }
}

function lattice(g) {
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) leg(g, sx, sz)
  for (const side of [-1, 1]) for (const crosswise of [true, false]) {
    const front = crosswise && side > 0
    const at = (end, y, offset) => {
      const u = span(y) * end, v = side * (span(y) + offset)
      return crosswise ? [mast + u, y, v] : [mast + v, y, u]
    }
    const roll = crosswise ? 0 : TAU / 4
    for (let i = 0; i < levels.length; i++) {
      const y = levels[i]
      g.beam(front ? slate : 0x637373, at(-1, y, .006), at(1, y, .006), .012, .006, roll)
      if (i === 0) continue
      // The crossed tie straps pass on opposite sides of each other.
      const low = levels[i - 1]
      for (const end of [-1, 1]) {
        const offset = .001 + end * .003
        g.beam(front ? iron : 0x687778, at(end, low, offset), at(-end, y, offset),
          front ? .009 : .006, .0035, roll)
      }
    }
  }
  for (const y of levels) for (const side of [-1, 1]) {
    const x = mast + side * span(y), z = span(y) + .012
    g.box(iron, x - .01, x + .01, y - .01, y + .01, z - .008, z)
    rivet(g, x, y, z - .001, .0048, pewter)
  }

  // The left front upright doubles as one stile of the service ladder.
  const ladder = (y, dx) => [mast - span(y) + dx, y, span(y) + .005]
  g.beam(0x6d4b38, ladder(.052, -.05), ladder(.534, -.05), .008, .008)
  for (let i = 0; i < 15; i++) {
    const y = .064 + i * .032
    g.beam(i % 4 === 0 ? rust : 0x986b42, ladder(y, -.052), ladder(y, -.005), .006, .006)
  }
}

function platform(g) {
  // A few sun-bleached planks over a pair of steel joists.
  for (const side of [-1, 1]) {
    const z = side * .045
    g.box(iron, mast - .102, mast + .102, .514, .529, z - .006, z + .006)
    for (const end of [-1, 1]) {
      g.beam(slate, [mast + end * span(.435), .435, side * span(.435)],
        [mast + end * .093, .523, z], .008, .006)
    }
  }
  const boards = [0xaf6937, 0xbd793e, 0xe3a65b, 0x99512a, 0xb77a4b, 0xdb9a58, 0xb66c3c]
  boards.forEach((ink, i) => {
    const x = mast + (i - 3) * .031
    g.box(ink, x - .0147, x + .0147, .526, .541, -.073, .072 + .004 * sin(i * 4))
  })
}

function gearbox(g) {
  g.box(iron, mast - .041, mast + .041, .663, .68, -.041, .041)
  g.turn('y', mast, 0, 0, [
    [.676, .032], [.691, .032, slate], [.691, .022, zinc], [.729, .019, iron],
    [.729, .025, rust], [.739, .025, enamel], [.739, .017, brass], [.775, .019, slate]
  ], 10)
  g.turn('z', mast, axle, 0, [
    [-.045, 0], [-.045, .022, iron], [-.034, .034, slate], [.013, .036, zinc],
    [.017, .033, pewter], [.021, .033, rust], [.031, .026, slate],
    [.031, .016, iron], [.062, .016, zinc], [.065, .021, brass], [.078, .021, iron]
  ], 12)
}

function pump(g) {
  // The polished rod runs through the centre of the tower into the well.
  g.rod(0xad8155, [mast, .142, 0], [mast, .672, 0], .0055, .0055, 6)
  g.turn('y', mast, 0, 0, [
    [-.024, .034], [.018, .034, 0x9f815d], [.021, .029, 0xe4c486],
    [.021, .023, iron], [.031, .023, rust], [.031, .016, slate], [.116, .016, 0x46615f],
    [.12, .021, zinc], [.145, .021, 0x446662], [.149, .014, iron],
    [.154, .014, brass], [.154, .008, rust]
  ], 8)
  // Threaded pipe with a downturned elbow over the tank.
  g.turn('x', mast, .133, 0, [
    [.015, .011], [.033, .011, rust], [.033, .008, slate], [.18, .008, zinc],
    [.18, .011, iron], [.198, .011, slate], [.202, .007, zinc], [.202, 0, iron]
  ], 8)
  g.turn('y', mast + .191, 0, 0, [
    [.103, 0], [.103, .01, iron], [.11, .01, rust], [.11, .008, slate],
    [.124, .008, zinc], [.124, .011, iron], [.133, .011, slate]
  ], 8)
}

function stockTank(g) {
  const x = .172, z = .029, count = 20
  const point = (i, r, h) => [x + r * cos(i * TAU / count), h, z + r * sin(i * TAU / count)]
  const cedar = [0xb86e35, 0x99562d, 0xc38448, 0xc0743f, 0xab5d2e, 0xd38e50, 0xb96532]
  for (let i = 0; i < count; i++) {
    const angle = (i + .5) * TAU / count
    const light = .79 - .41 * cos(angle) + .27 * sin(angle)
    const stain = cedar[i % cedar.length]
    const high = .089 + .0016 * sin(i * 2.17)
    // Each cedar stave has a dark joint, two bevels and a strip of end grain.
    const ring = y => [point(i, .111, y), point(i + .08, .115, y),
      point(i + .92, .115, y), point(i + 1, .111, y)]
    const low = ring(-.025), top = ring(high)
    for (let j = 0; j < 3; j++) {
      g.face([0x643925, stain, 0xd99251][j], [low[j], low[j + 1], top[j + 1], top[j]],
        light * .38, light * 1.18)
    }
    const a = point(i, .104, high), b = point(i + 1, .104, high)
    g.face(0xe2ab69, [...top, b, a], 1.28, .99)
    g.face(0x774228, [point(i, .104, .068), point(i + 1, .104, .068), b, a], .48, 1.14)
    // A split following the grain, between the two bands.
    const u = .41 + .16 * cos(i * 2.2)
    g.face(i % 2 ? 0x794021 : 0xe0a263, [point(i + u, .1155, .023),
      point(i + u + .066, .1155, .023), point(i + u + .11, .1155, .053 + .012 * cos(i))],
      light * .55, light)
    g.face(0x367f85, [point(i, .105, .083), point(i + 1, .105, .083), [x, .083, z]], .86, 1.58)
  }
  for (const h of [.016, .068]) {
    g.turn('y', x, h, z, [[-.005, .11], [-.005, .119, iron], [.004, .119, slate],
      [.006, .117, zinc], [.006, .11, pewter]], count)
    g.box(iron, x - .011, x + .011, h - .007, h + .007, z + .116, z + .122)
    rivet(g, x, h, z + .121, .004, brass)
  }
  for (const [u, v, w] of [[-.051, .009, .022], [.017, .038, .036], [.034, -.039, .021]]) {
    g.face(0xade4c9, [[x + u - w, .084, z + v], [x + u, .084, z + v + .005],
      [x + u + w, .084, z + v], [x + u + .009, .084, z + v - .002]])
  }
}

function limestone(g, x, z, r, h) {
  const base = [], crown = []
  for (let i = 0; i < 6; i++) {
    const a = i * TAU / 6 + x * 18, length = r * (.95 + .14 * sin(i * 2.36))
    const dx = length * cos(a), dz = length * .7 * sin(a)
    base.push([x + dx, -.012, z + dz])
    crown.push([x + dx * .71 - r * .09, h * (.92 + .19 * cos(a)), z + dz * .68])
  }
  g.face(0xddbe87, crown, 1.18, .93)
  for (let i = 0; i < 6; i++) {
    const k = (i + 1) % 6
    g.face(0xac906c, [base[i], base[k], crown[k], crown[i]], .51, .92 - .34 * cos(i + x * 18))
  }
}

function grass(g, x, z, h) {
  const greens = [0x72812e, 0xb2a537, 0x607828, 0x829538, 0xd1b34a, 0x47652f, 0x8c9c39]
  greens.forEach((ink, i) => {
    const a = i * 2.4 + x * 12, lean = .29 + .58 * cos(3.11 * i)
    const y = h * (.72 + .26 * sin(i * 1.96))
    g.leaf(ink, [x, -.009, z], [x + h * lean * cos(a), y, z + h * lean * sin(a)],
      h * .25, .85 * sin(a), h * .12)
  })
}

function bluebonnet(g, x, z, h, lean) {
  const stalk = t => [x + t * lean, h * t, z]
  g.rod(0x517433, stalk(-.08), stalk(.98), .0027, .0014, 4)
  // Descending tiers of blue petals, capped by the little white flag.
  for (let i = 0; i < 5; i++) {
    const t = .48 + i * .112, r = h * (.153 - .014 * i)
    const ink = [0x343879, 0x3f54b2, 0x5364d5, 0x889df4, 0xfef2ce][i]
    for (let j = 0; j < 3; j++) {
      const a = i * 1.55 + j * TAU / 3
      const [u, y] = stalk(t)
      const tip = [u + r * cos(a), y + h * .07, z + r * sin(a)]
      g.leaf(ink, stalk(t - .06), tip, r * 1.11, a, r * .26)
    }
  }
}

function prairie(g) {
  for (const [x, z, r, h] of [[-.18, .145, .041, .032], [-.133, .162, .026, .018],
    [-.243, -.053, .034, .032], [.026, .146, .027, .019], [.244, .149, .032, .022]]) {
    limestone(g, x, z, r, h)
  }
  for (const [x, z, h] of [[-.248, .137, .063], [-.218, -.09, .068], [-.164, .17, .045],
    [-.031, .094, .054], [.072, .149, .042], [.221, .153, .036], [.262, .126, .05]]) {
    grass(g, x, z, h)
  }
  bluebonnet(g, -.246, .152, .113, -.022)
  bluebonnet(g, -.26, .136, .082, -.031)
  bluebonnet(g, -.231, .163, .075, .009)
  bluebonnet(g, .264, .132, .072, .027)
}

export function create(name) {
  if (name !== 'windmill') return
  const root = new Group(), frame = craft(), fan = wheel()
  lattice(frame)
  platform(frame)
  gearbox(frame)
  tail(frame)
  pump(frame)
  stockTank(frame)
  prairie(frame)
  root.add(frame.mesh(), fan)
  root.userData.animate = seconds => {
    fan.rotation.z = .12 - seconds * TAU / 18
  }
  root.userData.animate(0)
  return root
}
