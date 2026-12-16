import { craft } from './craft.js'

// Work along the roadway (+X towards the city, +Z towards the viewer).
// Turn the completed span into the bay's coordinates just once.
const span = Math.hypot(.87, 2.15)
const approach = -3.2
const landing = 1.85 * span / .87
const deck = .225
const halfWidth = .09
const saddle = .93

// Each hanger lands on a truss joint. Pick out the upper of the two
// approach cables with lamps, then follow the near edge into the city.
const sections = [
  { a: approach, b: 0, bays: 30, lights: -1, low: deck + .006, lowAt: 0 },
  { a: 0, b: span, bays: 18, lights: 1, low: .45, lowAt: .5 },
  { a: span, b: landing, bays: 16, lights: 1, low: deck + .006, lowAt: 1 }
]

// Floodlights wash up each panel of International Orange steel. The short
// return faces catch the cool purple of the sky, even on the bright piers.
const steel = [0xde512d, 0xba3c30, 0x802535, 0x562334, 0x932e2b, 0xa1352c, 0xc7492e, 0xff9853]
const stone = [0x75383a, 0x66353d, 0x45263c, 0x38233b, 0x502836, 0x663036, 0x884437, 0xa3533b]

function block(g, x, z, run, width, a, b, cut, inks, low, high) {
  const ring = y => [
    [x - run, y, z - width + cut], [x - run, y, z + width - cut],
    [x - run + cut, y, z + width], [x + run - cut, y, z + width],
    [x + run, y, z + width - cut], [x + run, y, z - width + cut],
    [x + run - cut, y, z - width], [x - run + cut, y, z - width]
  ]
  const foot = ring(a), head = ring(b)
  for (let i = 0; i < 8; i++) {
    const j = (i + 1) % 8
    g.face(inks[i], [foot[i], foot[j], head[j], head[i]], low, high)
  }
  g.face(inks[3], foot, .65)
  g.face(inks[0], head, 1.43)
}

// Each tiny frosted globe has an amber underside and a creamy crown.
function lamp(g, x, y, z, r) {
  const lower = [], upper = []
  for (let i = 0; i < 4; i++) {
    const a = i * Math.PI / 2
    const u = x + r * Math.cos(a), v = z + r * Math.sin(a)
    lower.push([u, y - r * .5, v])
    upper.push([u, y + r * .5, v])
  }
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4
    g.face(0xffeea1, [lower[i], lower[j], upper[j], upper[i]], .98, 1.26)
    g.face(0xffdd87, [upper[i], upper[j], [x, y + r, z]], 1.2, .94)
    g.face(0xffb443, [lower[i], lower[j], [x, y - r, z]], 1.34, .8)
  }
}

function crossbeam(g, x, y, h, d) {
  // Deep plate girder with a rolled lip beneath, a thinner sill above
  // and a small gusset in each re-entrant corner of the opening.
  const w = halfWidth + d
  block(g, x, 0, d + .002, w, y, y + h, .004, steel, 1.38, .42)
  block(g, x, 0, d + .004, w + .003, y - .002, y + .002, .004, steel, 1.72, 1.24)
  g.box(0xea6436, x - d - .004, x + d + .004, y + h - .002, y + h + .001, -w - .002, w + .002)
  for (const side of [-1, 1]) {
    const z = side * (halfWidth - d + .004)
    const a = x - d + .004, b = x + d - .004
    const foot = y - .017, tip = z - side * .021
    for (const u of [a, b]) {
      g.face(0x9a382e, [[u, foot, z], [u, y, tip], [u, y, z]], .72, 1.26)
    }
    g.face(0x782330, [[a, foot, z], [b, foot, z], [b, y, tip], [a, y, tip]], .6, 1.14)
    // Cover plates above the column flanges, with punched rivet heads.
    const front = x - d - .003
    g.face(0xe96532, [[front, y, side * w], [front, y, z],
      [front, y + h, z], [front, y + h, side * w]], 1.38, .45)
    g.face(0x9b3429, [[front, y, side * w], [a, y, side * (w - .001)],
      [a, y + h, side * (w - .001)], [front, y + h, side * w]], 1.12, .54)
    for (const v of [-.011, .011]) {
      const pin = side * halfWidth + v
      g.rod(0xff9853, [front, y + .008, pin], [front - .003, y + .008, pin], .003, 0, 4)
    }
  }
}

function tower(g, x) {
  // Chamfered tide line, projecting coping and the two masonry pedestals.
  block(g, x, 0, .071, .146, -.012, .022, .019, stone, .32, .82)
  block(g, x, 0, .073, .148, .021, .027, .019, stone, .92, 1.5)
  const beams = [
    [.103, .023], [.303, .041], [.45, .04], [.596, .04], [.741, .039], [.849, .04]
  ]
  for (const side of [-1, 1]) {
    const z = side * halfWidth
    block(g, x, z, .051, .044, .026, .066, .009, stone, .52, 1.17)
    block(g, x, z, .053, .046, .065, .07, .009, stone, 1.52, 1.23)
    block(g, x, z, .032, .033, .069, .078, .006, steel, .58, 1.11)

    // Stepped shafts narrow towards the cable saddles. The folded strip
    // on their leading edge keeps the legs legible against the city.
    let base = .077
    for (const [y, h] of [...beams, [.945, 0]]) {
      const d = .024 - .006 * y
      block(g, x, z, d, d + .001, base, y, .004, steel, 1.35, .53)
      for (const sign of [-1, 1]) {
        const edge = x - d - .002, v = z + sign * (d - .004)
        const crease = v - sign * .003
        g.face(sign < 0 ? 0xff9852 : 0xc23e2d, [[edge, base, v], [edge, base, crease],
          [edge, y, crease], [edge, y, v]], 1.36, .61)
        g.face(0x9e302c, [[edge, base, crease], [x - d, base, crease],
          [x - d, y, crease], [edge, y, crease]], 1.1, .67)
      }
      base = y + h
    }

    // Recessed saddle housing and the little beacons above the cornice.
    block(g, x, z, .025, .026, .939, .948, .004, steel, .74, 1.56)
    block(g, x, z, .029, .029, .947, .967, .004, steel, 1.47, .6)
    block(g, x, z, .025, .026, .966, .973, .004, steel, .94, 1.61)
    block(g, x, z, .014, .014, .972, .994, .003, steel, .75, 1.6)
    lamp(g, x - .012, .991, z + .005, .009)
  }
  for (const [y, h] of beams) crossbeam(g, x, y, h, .024 - .006 * y)
}

function roadway(g) {
  g.box(0x48243a, approach, landing, .206, deck, -.088, .088)
  g.box(0xbc6547, approach, landing, deck - .001, deck + .001, -.002, .002)
  for (const side of [-1, 1]) {
    const z = side * halfWidth
    g.box(0x942f2f, approach, landing, .204, .22, z - .007, z + .007)
    g.box(side > 0 ? 0xf46435 : 0xbb4229, approach, landing, .218, .23, z - .009, z + .009)
    g.box(side > 0 ? 0xff9b4e : 0xdd602d, approach, landing, .229, .233, z - .006, z + .006)
    g.box(0x62263a, approach, landing, .162, .169, z - .003, z + .003)
  }

  // Open Warren trusses on both edges of the road. Transverse floor beams
  // and the dark return truss are visible through the bright diagonals.
  for (const { a, b, bays } of sections) {
    const pitch = (b - a) / bays
    for (let i = 0; i < bays; i++) {
      const x = a + i * pitch, mid = x + pitch / 2
      if (i % 2) g.box(0x662538, mid - .004, mid + .004, .165, .174, -halfWidth, halfWidth)
      for (const side of [-1, 1]) {
        const z = side * halfWidth
        const ink = side > 0 ? 0xd54f36 : 0x652438
        for (const u of [x, x + pitch]) {
          g.beam(ink, [mid, .166, z], [u, .21, z], .009, .007)
        }
        if (side > 0) {
          const v = z + .0045
          g.face(0xed6d45, [[mid - .007, .164, v], [mid + .007, .164, v],
            [mid + .011, .174, v], [mid - .011, .174, v]], .61, 1.13)
          lamp(g, mid, .232, z + .005, .007)
        }
      }
    }
  }
}

// Sweep a hexagonal section around a parabolic cable. The top ridge
// catches a long gold glint, with a darker second cable across the road.
function cable(g, side, { a, b, bays, lights, low, lowAt }) {
  const z = side * halfWidth, lit = side === lights
  const curve = (saddle - low) / Math.max(lowAt, 1 - lowAt) ** 2
  const inks = lit
    ? [0xfe913d, 0xd8512a, 0x9e3425, 0x762230, 0xb63a26, 0xff8037]
    : [0xd65a31, 0xb33d2d, 0x762132, 0x582235, 0x932b2a, 0xe46234]
  const r = lit ? .008 : .0065
  const hot = lit ? 1.63 : 1.17
  let last
  for (let i = 0; i <= 2 * bays; i++) {
    const t = i / (2 * bays)
    const x = a + (b - a) * t, y = low + curve * (t - lowAt) ** 2
    const slope = 2 * curve * (t - lowAt) / (b - a)
    const up = r / Math.hypot(1, slope)
    const ring = []
    for (let j = 0; j < 6; j++) {
      const angle = j * Math.PI / 3, v = up * Math.cos(angle)
      ring.push([x - v * slope, y + v, z + r * Math.sin(angle)])
    }
    if (last) for (let j = 0; j < 6; j++) {
      const k = (j + 1) % 6
      g.face(inks[j], [last[j], last[k], ring[k], ring[j]], i % 2 ? hot : .65, i % 2 ? .65 : hot)
    }
    last = ring
    if (i === 0 || i === 2 * bays || i % 2) continue
    const radius = lit ? .0035 : .0023
    g.rod(lit ? 0xd94d2a : 0x893138, [x, deck, z], [x, y, z], radius, radius, 3)
    if (lit) {
      g.oval(0xff9c36, [x, y, z + .002], [.022, .009, .009], 5, 3, Math.atan(slope))
      lamp(g, x, y + .001, z + .009, i % 6 ? .0085 : .01)
    }
  }
}

export function createGate() {
  const g = craft()
  roadway(g)
  for (const x of [0, span]) tower(g, x)
  for (const section of sections) for (const side of [-1, 1]) cable(g, side, section)
  const gate = g.mesh(false)
  gate.geometry.rotateY(Math.atan2(2.15, .87))
  return gate
}
