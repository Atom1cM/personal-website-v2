import { Vector3 } from 'three'
import { TAU, lerp } from '../route.js'
import { craft } from './craft.js'

const { sin, cos } = Math
const shift = ([x, y, z], u, v, w) => [x + u, y + v, z + w]
const mix = (a, b, t) => a.map((v, i) => lerp(v, b[i], t))

// Chipped limestone, gold seed heads and Texas bluebonnets at the feet of
// both landmarks. The flowering spikes taper to a cap of pale unopened buds.
function limestone(g, x, z, w, h, d) {
  const phase = x * 15 + z * 6
  const rim = (i, r, v) => {
    const a = phase + TAU * i / 6
    const u = r * cos(a) * (1 + .16 * sin(3 * a + x))
    return [x + w * (u + v * .13), v, z + d * r * sin(a)]
  }
  const cap = [x - .21 * w, h, z - .09 * d]
  const shoulder = i => rim(i, .83, h * (.66 + .14 * sin(phase + i * TAU / 3)))
  for (let i = 0; i < 6; i++) {
    const a = shoulder(i), b = shoulder(i + 1)
    const glow = .87 - .41 * cos(phase + (i + .5) * TAU / 6)
    const foot = rim(i, 1, -.037)
    g.face(0x85715d, [foot, rim(i + 1, 1, -.037), b], glow * .56, glow)
    g.face(i % 3 ? 0xab9578 : 0x978673, [a, b, foot], glow, glow * .62)
    g.face(i % 3 ? 0xe4cfaa : 0xcab794, [a, b, cap], .67 + glow * .33, 1.24)
  }
}

function grass(g, x, z, h, lean = 0) {
  const colors = [0x79953d, 0xb9b94a, 0x417243, 0xe5b545, 0x70852d, 0x879f41, 0x47633e]
  for (let i = 0; i < colors.length; i++) {
    const a = x * 11 + i * 2.4
    const dx = h * (cos(a) * (.44 + i * .085) + .12), dz = h * .49 * sin(a)
    const base = [x + dx * .15, -.034, z + dz * .17]
    const tip = [x + dx, h * (1.15 - i * .117), z + dz]
    const middle = shift(mix(base, tip, .58), -dx * .24, h * .19, h * .06)
    const edge = shift(middle, h * .072, 0, dz * .21)
    const spine = shift(middle, 0, 0, h * .058)
    for (const side of [edge, mix(edge, middle, 2)]) {
      const light = side === edge ? .86 : 1.18
      g.face(colors[i], [side, spine, base], light, light * .33)
      g.face(colors[i], [side, spine, tip], light, light * 1.56)
    }
  }
  if (!lean) return
  const start = [x, -.028, z], mid = [x + lean * .31, h * 1.19, z + .012]
  const tip = [x + lean, h * 1.81, z + .025]
  g.rod(0xa48439, start, mid, .003, .002, 4)
  g.rod(0xf3c361, mid, tip, .002, .001, 4)
  for (let i = 0; i < 6; i++) {
    const p = mix(mid, tip, i * .166), side = i % 2 ? -1 : 1
    g.leaf(i % 2 ? 0xffda75 : 0xe7a43f, p, shift(p, lean * .21 + side * h * .092,
      h * .23, -.008 * side), h * .094, side * .53, h * .02)
  }
}

function bluebonnet(g, x, z, h, lean) {
  const stem = t => [x + lean * t, h * t, z + h * .12 * t]
  g.rod(0x5a853a, stem(-.18), stem(.97), h * .027, h * .012, 5)
  for (let i = 0; i < 7; i++) {
    const a = i * 2.4 + 41 * x
    const r = h * (.24 + .16 * sin(i * 7))
    g.leaf([0x287150, 0x568837, 0x44855c][i % 3], stem(.013),
      [x + r * cos(a), h * (.3 + .127 * cos(i * 5)), z + r * sin(a)],
      h * .115, .92 * sin(a), h * .076)
  }
  // Three overlapping, cupped florets per whorl. A white throat on the
  // upper banner peeks out above the two darker folded wings.
  for (let i = 0; i < 6; i++) {
    const base = stem(.423 + .097 * i), r = (.137 - .0031 * i * i) * h
    for (let j = 0; j < 3; j++) {
      const a = TAU * j / 3 + .81 * i + 11 * x
      const p = (u, v, d) => shift(base, r * (d * cos(a) - u * sin(a)), r * v,
        r * (d * sin(a) + u * cos(a)))
      const top = p(0, 1.37, .59), chin = p(0, .08, 1.02)
      const ridge = p(0, .72, .96)
      for (const side of [-1, 1]) {
        const wing = p(.66 * side, .54, .65)
        const tone = side < 0 ? .78 : 1.09
        g.face(i < 4 ? 0x343fba : 0x728cf6, [base, chin, wing], tone * .61, tone)
        g.face(i < 4 ? 0x465fe7 : 0x98acff, [chin, wing, ridge], tone, tone * 1.22)
        g.face(i === 5 ? 0xe5ecff : 0x6880f8, [ridge, wing, top], tone, 1.47)
      }
      if (sin(a) > -.3) g.face(0xfff5df, [p(-.24, .79, .889), p(.24, .79, .889), p(0, 1.23, .701)])
    }
  }
}

// Coordinates on the cloth are measured in flag heights. The union is
// half a height wide, the fly one height wide. Lay the length over a series
// of ridges, shortening the projected width as the cloth folds in depth.
function texasFlag(g) {
  const height = .446
  // Distance from the mast, direction in plan, rise, tilt and light at each fold.
  const folds = [
    [0, 0, 0, 0, .74], [.035, .42, .009, 0, 1.03],
    [.25, .22, .02, 0, 1.19], [.465, -.22, .009, 0, .89],
    [.5, -.47, 0, -.005, .83], [.635, -.68, -.05, -.072, .57],
    [.73, -.37, -.075, -.104, .69], [.805, .14, -.078, -.101, 1.02],
    [1.02, .72, -.025, -.061, 1.16], [1.116, .46, .018, -.004, 1.27],
    [1.208, .065, .031, .066, 1.08], [1.308, -.54, -.002, .107, .8],
    [1.436, -.72, -.061, .098, .55], [1.49, -.21, -.073, .071, .87],
    [1.5, .15, -.071, .064, 1.06]
  ]
  let x = .034, z = .013
  const sections = folds.map(([u, angle, rise, twist, light], i) => {
    if (i) {
      const run = Math.sqrt((u - folds[i - 1][0]) ** 2 - (rise - folds[i - 1][2]) ** 2)
      x += height * run * cos(angle)
      z += height * run * sin(angle)
    }
    return { x, z, rise, twist, light }
  })
  function cloth(i, v, side) {
    const { x, z, rise, twist } = sections[i]
    const curl = (v - .5) * twist
    const pleat = i < 4 ? 0 : sin((i - 4) * .66) * sin(v * TAU) * .023
    return [x + height * .42 * curl, .491 + height * (v + rise + .32 * pleat),
      z + height * (curl + pleat) + side * .0028]
  }
  const navy = 0x123b82, white = 0xfffdf4, red = 0xd91a32
  const levels = [0, .016, .17, .5, .83, .984, 1]
  for (let i = 1; i < folds.length; i++) {
    const low = sections[i - 1].light, high = sections[i].light
    for (let j = 1; j < levels.length; j++) {
      const a = levels[j - 1], b = levels[j]
      const ink = i <= 4 ? navy : b <= .5 ? red : white
      const hem = i === folds.length - 1 || a === 0 || b === 1
      const glow = hem ? 1.21 : [.91, 1, .96, 1.08][j - 2]
      for (const s of [-1, 1]) {
        g.face(ink, [cloth(i - 1, a, s), cloth(i - 1, b, s), cloth(i, b, s), cloth(i, a, s)],
          low * glow, high * glow)
      }
      if (i === 1 || i === folds.length - 1) {
        const k = i === 1 ? 0 : i
        g.face(ink, [cloth(k, a, 1), cloth(k, b, 1), cloth(k, b, -1), cloth(k, a, -1)], .58)
      }
      if (a === 0 || b === 1) {
        const v = a === 0 ? a : b
        g.face(ink, [cloth(i - 1, v, -1), cloth(i - 1, v, 1), cloth(i, v, 1), cloth(i, v, -1)],
          v ? 1.29 : .42)
      }
    }
  }
  // Bisect the Lone Star at the crest of the blue fold. Its circumscribed
  // circle spans three quarters of the hoist stripe on the unfolded cloth.
  for (const side of [-1, 1]) {
    function star(i, lift) {
      const radius = .1875 * (i % 2 ? .381966 : 1)
      const u = radius * sin(i * TAU / 10), v = .5 + radius * cos(i * TAU / 10)
      const p = mix(cloth(2, v, side), cloth(u < 0 ? 1 : 3, v, side), Math.abs(u) / .215)
      return shift(p, 0, 0, side * lift)
    }
    const center = shift(cloth(2, .5, side), 0, 0, side * .004)
    for (let i = 0; i < 10; i++) {
      const a = star(i, .002), b = star(i + 1, .002)
      g.face(white, [a, b, center], i % 2 ? 1.1 : .9, 1.14)
      g.face(0xcdced1, [a, b, star(i + 1, 0), star(i, 0)], .87)
    }
  }
}

// A split, a few strips of sun-bleached grain and a dark knot follow the
// face of each plank. Local u runs along the timber and v across the cut.
function weather(g, face, phase, knot) {
  for (let i = 0; i < 8; i++) {
    const t = sin(i * 4.1 + phase) * .256 + .5
    const y = (i - 3.5) * .19 + .067 * cos(i * 8 + phase)
    const dx = .061 + .173 * (.5 + .5 * cos(3 * i + phase))
    const dy = .064 * sin(7 * i + phase)
    const a = face(t - dx, y - dy), b = face(t + dx, y + dy)
    const c = face(t, y - .069, .0017), d = face(t + dx * .32, y + .066, .0017)
    const ink = [0x713921, 0xffc181, 0x975127, 0xeda560][i % 4]
    g.face(ink, [a, c, d], .75, .91)
    g.face(ink, [b, c, d], .96, 1.1)
  }
  const check = .46 * cos(phase * 2)
  g.face(0x653326, [face(1, check + .15), face(.91, check), face(1, check)], .76)
  g.face(0x6e3829, [face(.915, check + .084), face(.838, check + .121), face(.928, check - .011)], .95)
  if (!knot) return
  const center = face(knot, -.13, .0045)
  function point(i, r) {
    const a = TAU * i / 8
    return face(knot + cos(a) * r * .059 * (1 + .25 * cos(a)),
      -.13 + r * sin(a) * .32, .004 - r * .0018)
  }
  for (let i = 0; i < 8; i++) {
    g.face(i < 4 ? 0x97502f : 0xe6a064,
      [point(i, 1), point(i + 1, 1), point(i + 1, .58), point(i, .58)])
    g.face(0x6f3928, [point(i, .58), point(i + 1, .58), center], .72, 1.17)
  }
}

// The arrises of the planks are cut back to catch a narrow line of light.
// The two runs meet at the centre post and sit in front of the uprights.
function timber(g, at, vertical, ink, phase, knot) {
  const cut = [[-.8, 1], [.81, 1], [1, .77], [1, -.75], [.79, -1],
    [-.8, -1], [-1, -.81], [-1, .72]]
  const shades = vertical ? [.92, .61, .44, .36, .55, .84, 1.05, 1.42]
    : [.94, 1.48, 1.72, 1.21, .6, .42, .32, .61]
  const a = cut.map(([v, w]) => at(0, v, w)), b = cut.map(([v, w]) => at(1, v, w))
  for (let i = 0; i < 8; i++) {
    const j = (i + 1) % 8, k = shades[i]
    g.face(ink, [a[i], b[i], b[j], a[j]], k * .66, k * 1.14)
  }
  g.face(0x8b5333, a, .67, .95)
  g.face(vertical ? 0xeeb776 : 0xa3663c, b, .92, 1.13)
  for (let i = 0; i < 3; i++) {
    const x = .51 * i - .49
    g.face(vertical ? 0xb17349 : 0x76422c, [at(1.002, x, -.67), at(1.002, x + .12, -.71),
      at(1.002, .13 + x, .71 - i * .21)], .75, .93)
  }
  const face = (u, v, lift = .0012) => shift(at(u, v, 1), 0, 0, lift)
  weather(g, face, phase, knot)
  for (let i = 0; i < 4; i++) {
    const u = .035 + .23 * i, length = .153 + .063 * cos(i * 13 + phase)
    g.face(vertical ? 0x85472a : 0xffc277, [face(u, .806), face(u + length, .805),
      face(u + .041, .711 + .043 * sin(i + phase), .002)], 1.16, .85)
    const v = (i - 1.5) * .4 + cos(i + phase) * .11
    const back = (s, t) => shift(at(s, t, -1), 0, 0, -.001)
    g.face(i % 2 ? 0xb57649 : 0x6e3722, [back(u, v), back(u + length * 1.23, v + .12),
      back(u + .052, v + .145)], .71, .55)
  }
  if (vertical) return
  // A thin shadow below each bevel and a check at the scarfed end.
  g.face(0x6c3120, [face(0, -.795), face(1, -.795), face(1, -.703), face(0, -.753)], .67)
  g.face(0x793924, [face(0, -.44), face(.196, -.426), face(0, -.22)], .58, .83)
  g.face(0xce7a45, [face(.036, -.445, .002), face(.11, -.481, .002), face(.31, -.451)], 1.04, .67)
}

function fence(g) {
  const z = x => .009 + (x < 0 ? .083 : -.038) * x
  for (const [x, y, width, lean] of [[-.664, .418, .055, -.012], [0, .422, .057, 0], [.664, .395, .052, .014]]) {
    const post = (u, v, w) => [x + u * lean + width * v,
      lerp(-.054, y + .009 * v * sin(4 * x) - .007 * w, u), z(x) + w * .044]
    timber(g, post, true, x < 0 ? 0xae693e : 0xa05c36, 17 * x, 0)
  }
  for (const side of [-1, 1]) for (const upper of [false, true]) {
    const y = upper ? .303 : .148, h = upper ? .038 : .033
    const rise = side < 0 ? (upper ? .024 : .017) : (upper ? -.014 : -.021)
    const rail = (u, v, w) => {
      const x = side * (.001 + .766 * u + .005 * v * u)
      return [x, y + u * rise + h * v, z(x) + .064 + w * .022]
    }
    timber(g, rail, false, upper ? 0xc27c49 : 0xb67143, side + y * 32,
      upper && side > 0 ? .63 : !upper && side < 0 ? .42 : 0)
    for (const u of [.035, .875]) {
      const [x, v, w] = rail(u, .048 * sin(u * 13 + y + side), 1)
      g.turn('z', x, v, w, [[-.003, .017], [.003, .017, 0x623726], [.004, .013, 0x88512d],
        [.008, .013, 0x43322c], [.012, .009, 0x75635b], [.012, 0, 0x473a38]], 6)
      g.face(0xe8bd82, [[x - .008, v, w + .013], [x, v + .008, w + .013],
        [x - .002, v + .003, w + .013]])
    }
  }
  // Turned ash mast, old brass ferrules and the hoist lashings.
  g.turn('y', 0, 0, .009, [[.396, .037], [.435, .037, 0x674334], [.44, .036, 0xb78146],
    [.442, .03, 0xffd679], [.478, .029, 0xb47642], [.942, .019, 0xcf8e4c],
    [.948, .024, 0x613526], [.96, .024, 0xce892c], [.964, .015, 0xffe190],
    [.97, .015, 0xac6c32], [.98, .021, 0xc9862f], [.994, .015, 0xf9b936], [1, 0, 0xffdd7f]], 10)
  for (const y of [.502, .926]) {
    const r = y > .7 ? .022 : .031
    g.turn('y', 0, y, .009, [[-.01, r - .004], [-.007, r, 0x623327], [.003, r, 0xde9b43],
      [.007, r + .001, 0xffdc83], [.01, r - .004, 0x87502a]], 9)
    g.rod(0xdea857, [0, y, .009], [.042, y, .014], .007, .005, 6)
  }
  texasFlag(g)
}

function lonestar(g) {
  fence(g)
  limestone(g, -.683, .028, .087, .068, .063)
  limestone(g, -.521, .07, .061, .043, .046)
  limestone(g, .043, .106, .093, .072, .069)
  limestone(g, -.061, .124, .05, .035, .047)
  limestone(g, .573, .055, .088, .09, .084)
  limestone(g, .689, .082, .082, .056, .056)
  grass(g, -.699, -.062, .125, -.061)
  grass(g, -.639, .087, .117)
  grass(g, -.472, .092, .106, .061)
  grass(g, -.105, .061, .141, -.082)
  grass(g, .105, .088, .092)
  grass(g, -.002, .169, .062)
  grass(g, .49, .048, .088)
  grass(g, .628, .135, .086)
  grass(g, .687, -.016, .12, .058)
  bluebonnet(g, -.589, .102, .213, -.043)
  bluebonnet(g, -.533, .114, .252, .006)
  bluebonnet(g, -.448, .137, .179, .052)
  bluebonnet(g, .153, .112, .146, .043)
  bluebonnet(g, .505, .136, .189, -.035)
  bluebonnet(g, .569, .161, .146, .023)
}

const sunlight = new Vector3(-.53, .81, .26).normalize()
const bark = [0x62322b, 0x894633, 0x6d392d, 0x925632, 0x794235, 0x562c2a]

// Transport the cross section along a crooked limb, following its bends
// in three dimensions. Alternate ridges of bark twist out of the furrows.
function limb(g, path, sides = 5) {
  const along = new Vector3(), across = new Vector3(), front = new Vector3()
  const radial = new Vector3()
  let last
  for (let j = 0; j < path.length; j++) {
    const p = path[j], a = path[j - 1] || p, b = path[j + 1] || p
    along.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize()
    if (!j) across.set(along.y, -along.x, 0).normalize()
    else across.addScaledVector(along, -along.dot(across)).normalize()
    front.crossVectors(across, along)
    const spin = .23 * sin(.99 * j) + j * .043
    const ring = []
    function normal(i) {
      const angle = i * TAU / sides + spin
      return radial.copy(across).multiplyScalar(cos(angle)).addScaledVector(front, sin(angle))
    }
    for (let i = 0; i < sides; i++) {
      const r = p[3] * (i % 2 ? 1.09 : .93) * (1 + .058 * cos(i * 8.3 + j))
      const n = normal(i)
      ring.push(shift(p, r * n.x, r * n.y, r * n.z))
    }
    if (last) for (let i = 0; i < sides; i++) {
      const k = (i + 1) % sides
      const n = normal(i + .5)
      const light = .89 + .56 * n.dot(sunlight)
      const ink = sides < 7 ? 0x673629 : bark[i % bark.length]
      g.face(ink, [last[i], last[k], ring[k], ring[i]], .82 * light, light)
      if (sides < 7 || (i + j) % 4 === 0) continue
      // The raised lip splits into light and dark strips of broken length.
      const start = mix(last[i], last[k], .08), end = mix(ring[i], ring[k], .11)
      const t = .48 + .21 * sin(i * 3 + j * 5)
      const edge = mix(mix(last[i], ring[i], t), mix(last[k], ring[k], t), .43)
      const r = p[3] * .087
      const tip = shift(edge, r * n.x, r * n.y, r * n.z)
      g.face(i % 3 ? 0x46252a : 0xb56a39, [start, end, tip], .67 * light, light)
      if (i % 2 && sides >= 9) {
        const glint = mix(mix(last[i], last[k], .67), mix(ring[i], ring[k], .63), .52)
        g.face(light > .96 ? 0xe6a457 : 0x8d4c32, [tip, glint, end], .95 * light, .51 * light)
      }
    }
    if (j === path.length - 1) g.face(0x673829, ring)
    last = ring
  }
}

function oakBoughs(g) {
  limb(g, [[.008, -.053, .007, .133], [.008, .021, .007, .11], [.017, .084, .012, .086],
    [.029, .156, .008, .076], [.014, .221, .014, .084], [-.028, .286, .014, .082],
    [-.065, .363, -.006, .062], [-.056, .436, -.02, .053], [-.109, .514, -.022, .041],
    [-.122, .623, -.045, .03], [-.071, .707, -.062, .023], [-.135, .844, -.07, .009]], 14)
  for (let i = 0; i < 7; i++) {
    const a = TAU * i / 7 + .15, extension = 1 + .18 * cos(4 * i)
    const root = (r, y, width, angle) => [.013 + r * extension * cos(a + angle),
      y, r * .82 * sin(a + angle), width]
    limb(g, [root(.043, .154 + .042 * sin(i * 4.1), .045, -.16), root(.097, .051, .045, -.06),
      root(.15, .015, .022, .08), root(.238, -.023, .008, -.092)], 6)
  }
  // The lower limbs spread almost level with the soil before turning back
  // into the light. Leave a window between each one and its upper fork.
  limb(g, [[-.019, .25, .03, .061], [-.115, .314, .055, .045], [-.203, .324, .076, .039],
    [-.314, .303, .081, .031], [-.393, .328, .114, .027], [-.476, .395, .136, .021],
    [-.563, .404, .153, .014], [-.646, .487, .121, .005]], 9)
  limb(g, [[-.203, .323, .076, .027], [-.288, .393, .042, .019], [-.33, .465, .018, .015],
    [-.439, .494, -.007, .012], [-.498, .585, -.063, .005]], 6)
  limb(g, [[-.394, .33, .112, .021], [-.451, .331, .078, .016],
    [-.537, .3, .037, .011], [-.629, .365, .007, .005]])
  limb(g, [[-.473, .394, .135, .013], [-.478, .448, .21, .009], [-.417, .538, .29, .004]])
  limb(g, [[-.315, .305, .082, .012], [-.359, .357, .183, .008], [-.395, .375, .249, .003]])
  limb(g, [[.006, .204, .005, .062], [.108, .284, -.009, .049], [.167, .375, -.025, .039],
    [.257, .411, -.019, .032], [.34, .404, .008, .031], [.408, .447, .04, .026],
    [.503, .45, .025, .018], [.555, .531, .018, .013], [.634, .578, .007, .005]], 9)
  limb(g, [[.103, .283, -.006, .033], [.202, .305, .062, .028], [.303, .278, .112, .023],
    [.378, .286, .154, .018], [.447, .333, .182, .014], [.54, .35, .194, .011],
    [.595, .439, .174, .005]], 7)
  limb(g, [[.448, .332, .18, .011], [.508, .413, .212, .009], [.502, .47, .265, .005]])
  limb(g, [[.34, .405, .008, .022], [.376, .492, -.039, .017],
    [.438, .531, -.074, .012], [.473, .656, -.12, .005]])
  limb(g, [[.404, .447, .04, .018], [.42, .493, .134, .011], [.328, .621, .202, .005]])
  limb(g, [[.168, .372, -.029, .021], [.242, .449, -.147, .015],
    [.384, .491, -.242, .013], [.518, .574, -.262, .004]])

  // Upper scaffold and the limbs that reach out of the picture towards us.
  limb(g, [[-.046, .319, -.011, .051], [.042, .398, -.109, .042], [.079, .495, -.148, .034],
    [.183, .532, -.192, .028], [.253, .645, -.237, .019], [.357, .77, -.176, .006]], 8)
  limb(g, [[.077, .485, -.149, .026], [.029, .576, -.247, .021],
    [-.057, .623, -.336, .015], [-.133, .709, -.389, .006]])
  limb(g, [[-.062, .359, -.009, .037], [-.162, .431, -.028, .033], [-.22, .519, -.034, .023],
    [-.326, .56, -.105, .019], [-.412, .631, -.134, .012], [-.53, .652, -.2, .005]], 7)
  limb(g, [[-.214, .513, -.035, .02], [-.236, .626, -.072, .016],
    [-.326, .697, -.068, .012], [-.356, .81, -.021, .007]])
  limb(g, [[-.06, .435, -.014, .032], [.042, .497, .07, .027], [.101, .562, .178, .022],
    [.214, .602, .251, .015], [.292, .702, .326, .006]], 7)
  limb(g, [[.099, .56, .178, .019], [.048, .618, .27, .012], [-.065, .625, .358, .006]])
  limb(g, [[-.107, .513, -.022, .028], [-.152, .557, .13, .02],
    [-.27, .599, .21, .015], [-.337, .659, .301, .005]])
  limb(g, [[-.031, .284, .011, .026], [-.118, .364, -.125, .023], [-.238, .416, -.21, .018],
    [-.356, .411, -.258, .013], [-.506, .513, -.235, .006]])
  limb(g, [[-.118, .62, -.04, .026], [-.039, .641, .044, .02],
    [.045, .773, .069, .012], [.147, .837, .096, .005]])

  // A long healed scar with a ridge of lighter bark curling round the lip.
  function scar(i, radius, z) {
    const a = TAU * i / 9, y = cos(a) * radius
    return [.011 + .021 * radius * sin(a) + .007 * y, .151 + .052 * y, z + .006 * y * y]
  }
  for (let i = 0; i < 9; i++) {
    const a = scar(i, .63, .099), b = scar(i + 1, .63, .099)
    g.face(i > 4 ? 0xb06839 : 0x5a2b22, [scar(i, 1.24, .079), scar(i + 1, 1.24, .079), b, a], .59, 1.15)
    g.face(i < 5 ? 0x884129 : 0x462326, [a, b, [.014, .143, .091]], .95, .55)
  }
}

const deep = [0x183e36, 0x28573f, 0x427044, 0x718f42, 0xaeaf58]
const myrtle = [0x1c4336, 0x2b5a3c, 0x537b37, 0x91a448, 0xd1c764]
const sage = [0x274e39, 0x426943, 0x79943e, 0xacb64e, 0xe9d877]

// Broad overlapping fans of evergreen leaves. Each has a fluted skirt,
// a sunny shoulder and a scattering of smaller folds around its perimeter.
function foliage(g, ink, x, y, z, w, h, d, lift) {
  const phase = x * 23 + y * 58 + z * 11
  const count = w > .17 ? 12 : w > .12 ? 10 : 8
  const point = (a, r, v) => [x + w * cos(a) * r,
    y + h * v + lift * r * cos(a), z + d * sin(a) * r]
  const crest = point(phase + 1, .17, 1.02), heel = point(phase, .13, -.94)
  const ring = []
  for (let i = 0; i < count; i++) {
    const a = TAU * i / count + .11 * sin(phase + 5 * i) + phase
    const swell = sin(phase * 1.7 + i * 4.3), cut = i % 2 ? 1 : 0
    ring.push({
      a,
      shoulder: point(a + .13, .73 + .093 * swell, .72 + .17 * sin(3 * a) - cut * .166),
      edge: point(a, 1.03 + .06 * swell - .164 * cut, .21 * swell - .136 * cut),
      rim: point(a - .094, .8 + .11 * sin(5 * a) - .123 * cut, -.62 + .23 * swell + .09 * cut)
    })
  }
  for (let i = 0; i < count; i++) {
    const { a, shoulder, edge, rim } = ring[i], next = ring[(i + 1) % count]
    const light = .97 - .27 * cos(a + .22) + .093 * sin(phase + 4 * i)
    g.face(ink[0], [rim, next.rim, heel], light, .66)
    g.face(ink[1], [rim, next.rim, next.edge, edge], light * .76, light * 1.23)
    g.face(ink[2], [edge, next.edge, next.shoulder, shoulder], light * .74, light * 1.34)
    g.face(ink[3], [shoulder, next.shoulder, crest], .38 + .66 * light, 1.16)
    if (i % 2) {
      // Dapple the sunward faces with shorter, lighter slips of paper.
      if (sin(a) - .42 * cos(a) > .03) {
        const turn = sin(phase + 3.57 * i), skew = cos(a * 4 + phase)
        const center = mix(edge, shoulder, .39 + .26 * skew)
        const at = (u, v, r) => {
          const spread = u * (turn < 0 ? -1 : 1) * (.87 + .31 * skew)
          return shift(center, w * (r * cos(a) - spread * sin(a)),
            h * (v + u * turn * .87), d * (r * sin(a) + spread * cos(a)))
        }
        const color = ink[light > 1.14 && turn > -.63 ? 4 : 3]
        const tip = at(.31, .241, .12)
        g.face(color, [center, at(.17, .01, .17), tip], light * .73, light * 1.07)
        g.face(color, [center, at(.074, .19, .13), tip], light * .59, light)
        g.face(ink[3], [center, at(-.16, -.018, .131), at(-.12, .23, .15)], .67, light)
      }
      continue
    }

    // Break the outline with paired leaf tips on the outer folds. Their
    // angle follows the fan, including the edges seen only on the way past.
    const high = sin(i * 2 + phase) > .34
    const base = high ? shoulder : mix(edge, rim, .14)
    const size = .81 + .23 * sin(phase * 9 + i * 4)
    const leaf = (u, v, t) => shift(base, size * w * (t * cos(a) - u * sin(a)),
      size * h * v, size * d * (t * sin(a) + u * cos(a)))
    for (const side of [-1, 1]) {
      const lean = .288 * side + .124 * cos(a)
      const rise = .219 + side * .24 * sin(3 * a)
      const tip = leaf(lean, rise, .127)
      const mid = leaf(lean * .68, rise * .21 - .077, .162)
      const color = ink[(high || light > 1.14 ? 3 : 2) + (side < 0 ? 1 : 0)]
      g.face(color, [base, mid, tip], light * .83, light * 1.12)
      g.face(color, [base, leaf(lean * .31, .13 + rise * .47, .095), tip], light * .73, light)
    }
  }
}

function canopy(g) {
  // Rear limb, high crown and its offset second peak.
  foliage(g, deep, -.479, .545, -.221, .175, .116, .176, .031)
  foliage(g, deep, -.277, .614, -.311, .223, .158, .162, .014)
  foliage(g, myrtle, -.122, .725, -.338, .196, .133, .184, -.013)
  foliage(g, deep, .125, .644, -.25, .231, .147, .196, .037)
  foliage(g, myrtle, .357, .676, -.236, .197, .152, .209, -.031)
  foliage(g, deep, .511, .575, -.202, .189, .098, .146, -.049)
  foliage(g, myrtle, -.388, .728, -.102, .223, .137, .206, .06)
  foliage(g, sage, -.319, .853, -.049, .154, .092, .185, .018)
  foliage(g, myrtle, -.124, .811, -.095, .238, .165, .228, .004)
  foliage(g, sage, -.096, .911, -.007, .174, .078, .153, -.014)
  foliage(g, sage, .124, .85, -.049, .178, .089, .216, -.038)
  foliage(g, myrtle, .303, .777, -.056, .171, .141, .212, .022)
  foliage(g, sage, .441, .773, -.083, .149, .103, .169, -.048)

  // The left arm hangs lower than the rest, reaching back down to the grass.
  foliage(g, deep, -.616, .364, .021, .11, .097, .132, .051)
  foliage(g, myrtle, -.612, .487, .118, .11, .096, .138, .069)
  foliage(g, sage, -.56, .603, -.028, .134, .104, .153, .033)
  foliage(g, deep, -.456, .53, .167, .171, .103, .149, -.021)
  foliage(g, myrtle, -.419, .624, .185, .133, .104, .194, .054)
  foliage(g, deep, -.398, .422, .244, .116, .072, .108, -.018)
  foliage(g, myrtle, -.519, .493, .277, .091, .072, .084, -.023)

  // Stagger the leaves across the front to reveal the dark scaffold below.
  foliage(g, deep, -.244, .671, .224, .206, .139, .185, .032)
  foliage(g, myrtle, -.258, .791, .187, .194, .127, .159, .028)
  foliage(g, myrtle, -.077, .669, .32, .15, .112, .147, -.05)
  foliage(g, deep, .069, .768, .198, .199, .137, .246, .046)
  foliage(g, myrtle, .016, .83, .186, .143, .105, .16, -.021)
  foliage(g, deep, .235, .682, .227, .185, .121, .167, .015)
  foliage(g, myrtle, .286, .726, .27, .16, .111, .163, -.042)
  foliage(g, sage, .369, .686, .147, .133, .079, .141, -.038)
  foliage(g, deep, .482, .566, .092, .193, .113, .195, -.023)
  foliage(g, myrtle, .588, .611, .015, .137, .108, .163, -.036)
  foliage(g, deep, .572, .447, .164, .139, .094, .145, -.034)
  foliage(g, myrtle, .473, .497, .275, .114, .089, .117, .017)
  foliage(g, deep, .64, .435, .123, .085, .069, .091, .02)
}

function liveoak(g) {
  oakBoughs(g)
  canopy(g)
  grass(g, -.201, -.029, .086, -.049)
  grass(g, -.154, .072, .086)
  grass(g, -.089, .15, .056)
  grass(g, .104, .163, .052)
  grass(g, .154, -.055, .094)
  grass(g, .205, .052, .083, .047)
  bluebonnet(g, -.21, .064, .111, -.027)
  bluebonnet(g, -.175, .109, .132, .006)
  bluebonnet(g, .154, .098, .093, .028)
}

export function create(name) {
  const g = craft()
  const makers = { liveoak, lonestar }
  makers[name](g)
  return g.mesh()
}
