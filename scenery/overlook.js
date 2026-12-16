import { craft } from './craft.js'

const tau = Math.PI * 2
const mix = (a, b, t) => a + (b - a) * t
const cedar = 0xb76535, pitch = 0x683124, honey = 0xe9a355, straw = 0xffd988

// Split granite, with a broken shoulder and a lighter plane along the top.
// The same outcrop runs under the lookout, the boundary rope and the pine.
function stone(g, x, z, w, h, d, phase, warm = false) {
  const inks = warm ? [0x756954, 0x958775, 0xb8ac88, 0xe4d6a8] : [0x4c5962, 0x75818a, 0x9fa9a7, 0xd3d3b9]
  function rim(i, r, y, spin) {
    const a = phase + i * tau / 6 + spin
    const k = r * (1 + .16 * Math.sin(3 * a + phase))
    return [x + w * Math.cos(a) * k, y, z + d * Math.sin(a) * k]
  }
  const peak = [x - w * .23, h, z + d * .08]
  const foot = i => rim(i, 1, -.046, 0)
  const ledge = i => rim(i, .81, h * (.65 + .16 * Math.cos(phase + i * tau / 3)), .27)
  for (let i = 0; i < 6; i++) {
    const a = ledge(i), b = ledge(i + 1)
    const sun = .91 - .27 * Math.cos(phase + (i + .5) * tau / 6)
    g.face(inks[1], [foot(i), foot(i + 1), a], sun * .65, sun)
    g.face(inks[i % 3 ? 1 : 0], [foot(i + 1), b, a], sun, sun * 1.32)
    g.face(inks[i % 3 ? 2 : 3], [a, b, peak], sun, 1.26)
  }
}

function blades(g, x, y, z, size) {
  const green = [0x447042, 0x94af44, 0x3e8560, 0xc4bd50, 0x6f9c44, 0x35734e, 0xe2b543]
  for (let i = 0; i < green.length; i++) {
    const a = i * 2.4 + x
    const reach = size * (.38 + i * .09)
    const tip = [x + reach * Math.sin(a), y + size * (1.15 - i * .115), z + reach * Math.cos(a)]
    g.leaf(green[i], [x, y, z], tip, size * .28, .55 * Math.sin(a), size * .13)
  }
}

function bloom(g, x, y, z, h, r, ink) {
  const foot = [x - .24 * h, y - h, z - r]
  g.rod(0x6e9336, foot, [x, y, z], r * .125, r * .06, 5)
  g.leaf(0x539055, foot, [x - h * .46, y - h * .2, z], r * .76, -.3, r * .5)
  for (let i = 0; i < 6; i++) {
    const a = (i + .25) * tau / 6
    g.leaf(ink, [x, y, z], [x + r * Math.cos(a), y + r * Math.sin(a), z + r * .25], r * .79, 0, r * .26)
  }
  g.rod(0xffbd39, [x, y, z], [x, y, z + r * .44], r * .35, r * .23, 7)
}

function oat(g, x, y, z, h, lean) {
  const p = t => [x + lean * t * t, y + h * t, z + h * .06 * t]
  const bend = p(.5), tip = p(1)
  g.rod(0xc99b39, p(0), bend, h * .024, h * .018, 5)
  g.rod(straw, bend, tip, h * .018, h * .009, 5)
  for (let i = 0; i < 7; i++) {
    const [u, v, w] = bend.map((a, j) => mix(a, tip[j], .04 + i * .122))
    const side = i % 2 ? -1 : 1
    g.leaf(i % 2 ? 0xe3a236 : 0xffdb63, [u, v, w],
      [u + lean * .26 + side * h * .1, v + h * .16, w + h * .04], h * .087, side * .45, h * .02)
  }
}

// The tower is built square to its own deck. Turn the finished carpentry
// once so both the glazed corner and the open flight of stairs face the path.
function trestle(g) {
  for (const i of [-1, 1]) for (const j of [-1, 1]) {
    const x = i * .214, z = j * .205
    const base = [x, .044, z], top = [i * .172, .53, j * .165]
    g.beam(j > 0 ? cedar : 0x914e32, base, top, .039)
    // A sunlit arris and a split in the timber run with the taper.
    for (const edge of [-.016, .009]) {
      g.beam(edge < 0 ? honey : 0x8b4328,
        [x + edge, .075, z + .018], [top[0] + edge, .497, top[2] + .023], edge < 0 ? .005 : .0025, .003)
    }
    g.box(0x523932, x - .024, x + .024, .044, .079, z - .024, z + .024)
    g.box(pitch, top[0] - .028, top[0] + .028, .477, .513, top[2] - .027, top[2] + .027)
    for (const [u, v, w] of [[x, .065, z], [top[0], .491, top[2]]]) {
      g.rod(0xb3976c, [u, v, w + .022], [u, v, w + .03], .006, .005, 6)
      g.rod(0xbaa174, [u - .02, v, w], [u - .03, v, w], .006, .005, 6)
    }
    stone(g, x, z, .106, .083, .098, i + j * .5, true)
  }
  for (const side of [-1, 1]) {
    // Scarf the X braces on opposite faces of the posts.
    for (const k of [-1, 1]) {
      const ink = k > 0 ? 0xc97539 : 0xa5552c
      const a = side * .198 + k * .015, b = side * .171 + k * .015
      g.beam(side > 0 ? ink : pitch, [-k * .214, .088, a], [k * .172, .484, b], .024, .016)
      g.beam(side < 0 ? ink : pitch, [a + side * .01, .089, -k * .205],
        [b, .483, k * .165], .023, .016)
    }
    g.box(cedar, -.224, .224, .069, .088, side * .196 - .01, side * .196 + .01)
    g.box(cedar, side * .208 - .01, side * .208 + .01, .068, .089, -.207, .207)
    g.box(0x743524, -.255, .255, .498, .529, side * .163 - .019, side * .163 + .019)
    g.box(0x894029, side * .174 - .016, side * .174 + .016, .51, .536, -.249, .249)
  }
}

function gallery(g) {
  // Floor joists, plank ends and the projecting landing at the head of the flight.
  g.box(0x71301f, -.261, .253, .523, .54, -.244, .246)
  for (let i = 0; i < 13; i++) {
    const x = -.263 + i * .04
    g.box(i % 2 ? 0xbb6730 : 0xce773d, x, x + .039, .537, .553, -.246, i < 2 ? .361 : .248)
  }
  g.box(cedar, -.259, -.182, .521, .539, .235, .359)
  const inner = .241, outer = .351, start = -.184
  function fence(x, z, u, w, n, last = false) {
    // Adjacent sides share their corner post. Mortise the rail ends into it.
    for (let i = 0; i < n + Number(last); i++) {
      const a = mix(x, u, i / n), b = mix(z, w, i / n)
      const r = !i || i === n ? .009 : .006
      g.box(0xc5783d, a - r, a + r, .534, .637, b - r, b + r)
    }
    function rail(ink, y, h, half) {
      const inset = half === .008 ? .0085 : .008
      const a = x === u ? -half : inset, b = z === w ? -half : inset
      g.box(ink, Math.min(x, u) + a, Math.max(x, u) - a, y, h, Math.min(z, w) + b, Math.max(z, w) - b)
    }
    rail(cedar, .571, .581, .004)
    rail(0xdc8640, .599, .607, .0045)
    rail(0xc57638, .62, .632, .007)
    rail(straw, .631, .636, .008)
  }
  fence(start, outer, -.251, outer, 1)
  fence(-.251, outer, -.251, -.236, 7)
  fence(-.251, -.236, .245, -.236, 6)
  fence(.245, -.236, .245, inner, 6)
  fence(.245, inner, start, inner, 5, true)
  const steps = 15, run = .431, fall = .493
  const x = t => start + run * t, y = t => .553 - fall * t
  for (const z of [inner, outer]) {
    g.beam(0x89402a, [x(0), .523, z], [x(1), .03, z], .029, .019)
    g.beam(0xd3793a, [x(0), .536, z], [x(1), .043, z], .007, .021)
    for (let i = 1; i <= 5; i++) {
      const t = i / 5, u = x(t)
      g.box(cedar, u - .006, u + .006, y(t) - .042, y(t) + .077, z - .006, z + .006)
      g.rod(0x6e402a, [u, y(t) - .03, z + .009], [u, y(t) - .03, z + .013], .005, .004, 6)
    }
    g.beam(0xd88b43, [x(0), .629, z], [x(1), .136, z], .014, .017)
    g.beam(straw, [x(0), .637, z], [x(1), .144, z], .004, .019)
  }
  for (let i = 1; i <= steps; i++) {
    const a = x((i - 1) / steps), b = x(i / steps), h = y(i / steps)
    g.box(i % 2 ? cedar : 0xac5727, a - .005, b + .004, h - .011, h, inner - .005, outer + .005)
    g.box(0xf5bc67, a - .0075, a + .003, h - .007, h + .001, inner - .0075, outer + .0075)
  }
  stone(g, .245, .289, .09, .057, .113, .21, true)
}

function cabin(g) {
  const wall = .178
  g.box(0x7c3a27, -wall, wall, .552, .767, -wall, wall)
  for (let i = 0; i < 4; i++) {
    const y = .554 + i * .022
    g.box(i % 2 ? 0xc16c39 : 0xdb8744, -.18, .18, y, y + .019, -.18, .18)
  }
  g.box(honey, -.187, .187, .637, .65, -.187, .187)
  for (const s of [-1, 1]) {
    for (const t of [-1, 1]) {
      g.box(0xe09c53, s * wall - .01, s * wall + .01, .549, .765, t * wall - .01, t * wall + .01)
    }
    // A continuous reflected ridgeline across the panes, interrupted by
    // real projecting glazing bars. The sheltered side is cooler and darker.
    for (const side of [false, true]) {
      const p = (x, y, d) => side ? [s * d, y, x] : [x, y, s * d]
      const ridge = side ? [.698, .68, .714, .703, .685, .717] : [.708, .682, .702, .681, .712, .686]
      for (let k = 0; k < 5; k++) {
        const a = -.17 + k * .068, b = a + .068, h = ridge[k], j = ridge[k + 1]
        const pane = (ink, y0, y1, y2, y3, depth, low, high) => g.face(ink,
          [p(a, y0, depth), p(b, y1, depth), p(b, y2, depth), p(a, y3, depth)], low, high)
        pane(side ? 0x529baa : 0x80c4c7, .647, .647, .76, .76, .179, .49, 1.31)
        pane(side ? 0x154456 : 0x236273, .648, .648, j, h, .18, .58, 1.22)
        pane(0x143f4c, .649, .649, j - .018, h - .026, .181, .6, 1)
        if (k % 2 === 0) {
          g.face(side ? 0x9ccece : 0xfff2bc, [p(a + .01, .704, .182), p(a + .021, .705, .182),
            p(b - .002, .748, .182), p(b - .019, .748, .182)], .66, 1.22)
        }
        if (k) g.beam(0xf0b56b, p(a, .647, .184), p(a, .764, .184), .009, .011)
      }
    }
  }
  // A boarded door with an amber latch sits just off the stair landing.
  g.box(pitch, -.19, -.177, .551, .754, .087, .166)
  g.box(0xac5930, -.193, -.188, .562, .646, .095, .157)
  g.box(0x397481, -.194, -.189, .659, .744, .095, .157)
  g.rod(straw, [-.192, .623, .148], [-.204, .623, .148], .005, .006, 6)
}

function roof(g) {
  g.box(pitch, -.212, .212, .751, .778, -.212, .212)
  g.box(0x57291e, -.235, .235, .774, .788, -.235, .235)
  g.box(0xdf8543, -.242, .242, .785, .798, -.242, .242)
  for (const side of [false, true]) for (const s of [-1, 1]) {
    const p = (x, y, z) => side ? [s * z, y, x] : [x, y, s * z]
    const peak = p(0, .947, 0)
    for (let i = 0; i < 10; i++) {
      const a = -.244 + i * .0488, b = a + .0488
      const ink = side ? 0x0e655f : 0x148479
      g.face(ink, [p(a, .798, .244), p(b, .798, .244), peak], i % 2 ? .75 : .91, 1.25)
      // Standing seams run straight up the pitch and die into the hips.
      const t = Math.max(.03, Math.abs(a) / .244)
      if (i) g.beam(side ? 0x398e80 : 0x52ab94,
        p(a, .8, .244), p(a, .949 - t * .149, t * .244), .0048, .005)
      if (i % 2) g.beam(0xb56733, p(a, .744, .187), p(a, .779, .231), .016, .015)
    }
    const edge = side ? .241 : .249, trim = side ? .243 : .247
    g.beam(0x0f534c, p(-edge, .797, .244), p(edge, .797, .244), .008, side ? .007 : .008)
    g.beam(0x46a28a, p(-trim, .802, .244), p(trim, .802, .244), .0035, .005)
  }
  for (const i of [-1, 1]) for (const j of [-1, 1]) {
    g.beam(0x35947e, [i * .244, .8, j * .244], [i * .006, .946, j * .006], .012, .009)
  }
  g.turn('y', 0, 0, 0, [[.938, .014], [.948, .013, 0x197466], [.955, 0, 0x43977b]], 8)
  // Copper weather hood over the little brick flue.
  g.box(0x94472b, -.152, -.111, .844, .914, -.15, -.108)
  g.box(0xda783e, -.155, -.108, .872, .884, -.153, -.105)
  g.box(0x603321, -.16, -.103, .91, .923, -.158, -.1)
  g.box(0xe98c39, -.166, -.097, .921, .929, -.163, -.095)
  for (const s of [-1, 1]) {
    const x = -.131 + .035 * s, z = -.129 + .035 * s, peak = [-.131, .949, -.129]
    g.face(0xe58335, [[x, .929, -.164], [x, .929, -.094], peak], .96, 1.35)
    g.face(0xf8b74b, [[-.166, .929, z], [-.096, .929, z], peak], .88, 1.42)
  }
}

function lookout(g) {
  trestle(g)
  gallery(g)
  cabin(g)
  roof(g)
  stone(g, -.09, .08, .24, .084, .17, 1, true)
  stone(g, .09, .2, .16, .071, .133, .67, true)
  stone(g, -.24, -.085, .084, .055, .131, .35, true)
  for (const [x, z, h] of [[-.253, .246, .073], [-.275, .141, .076], [-.161, .289, .063],
    [.074, .291, .058], [.201, .367, .067], [.299, .213, .074], [-.292, -.12, .085]]) {
    blades(g, x, .004, z, h)
  }
  for (const [x, z] of [[-.278, .14], [.211, .375], [-.302, -.113]]) {
    bloom(g, x, .089, z, .074, .018, 0xee4827)
  }
  const tower = g.mesh()
  tower.geometry.rotateY(.75).translate(-.044, 0, -.052)
  return tower
}

// Unpeeled posts with a broad bevel on the sawn end, growth rings and
// long splinters of pale wood showing through the darker bark.
function bollard(g, x, h, z, r) {
  const bark = [0x884126, 0xad5527, 0xc97939, 0xa04b25, 0xd9883d, 0x8d442c]
  function point(i, y, k, crown = 0) {
    const a = i * tau / 12
    const radius = r * k * (1 + .055 * Math.cos(5 * a + h * 8))
    const u = radius * Math.cos(a), v = radius * Math.sin(a)
    return [x + u + .02 * (y - h), y - crown * (.22 * v + .075 * u), z + v]
  }
  const bands = [[-.044, 1.09], [h - .027, 1, cedar], [h, .93, straw],
    [h, .78, 0xefab58], [h, .71, 0xa75e30], [h, .49, 0xd68d48], [h, .42, 0xad6933], [h, 0, honey]]
  for (let i = 0; i < 12; i++) {
    for (let j = 1; j < bands.length; j++) {
      const [a, w] = bands[j - 1], [b, d, ink] = bands[j]
      const band = [point(i, a, w, j > 1), point(i + 1, a, w, j > 1), point(i + 1, b, d, 1)]
      if (d) band.push(point(i, b, d, 1))
      if (j === 1) {
        g.face(bark[i % 6], band, .48, 1.27)
        const u = (i % 3) * .051
        g.face(i % 2 ? 0xffb855 : 0x75361e,
          [point(i + .15, .18 + u, 1.09), point(i + .43, .4 + u, 1.08),
            point(i + .25, h - .053, 1.029, 1)], .55, 1.15)
      } else g.face(ink, band, .91, 1.25)
    }
  }
  for (const i of [2, 8]) {
    g.face(pitch, [point(i, h + .002, .89, 1), point(i + .21, h + .002, .89, 1),
      point(i + .7, h + .002, .28, 1)])
  }
  g.oval(0x8c4724, [x - r * .21, h * .45, z + r], [r * .23, r * .36, r * .06], 7, 3, .23)
  g.oval(0x532b22, [x - r * .21, h * .46, z + r * 1.05], [r * .12, r * .19, r * .04], 6, 3, .23)
}

function lashing(g, x, h, z, r, end) {
  // Three touching coils of hemp. Carry the upper turn down the front
  // through a pair of crossed hitches and tease out the free end.
  function strand(i, j) {
    const a = tau * i / 12, b = tau * j / 6
    const radius = r * 1.1 + .023 * Math.cos(b)
    return [x + Math.cos(a) * radius, h - .087 - .038 * i / 12 + .023 * Math.sin(b), z + Math.sin(a) * radius]
  }
  for (let i = 0; i < 36; i++) for (let j = 0; j < 6; j++) {
    const ink = [0xf2bd66, 0xffdc89, 0xe6a354, 0x9c5426, 0x9b5b32, 0xc77b37][j]
    g.face(ink, [strand(i, j), strand(i + 1, j), strand(i + 1, j + 1), strand(i, j + 1)], .79, 1.1)
  }
  const front = z + r * 1.26
  for (const s of [-1, 1]) {
    g.rod(s < 0 ? honey : 0xffcf78, [x - .051 * s, h - .201, front],
      [x + .038 * s, h - .09, front - .016], .021, .018, 7)
  }
  if (!end) return
  const knot = [x + r * end, h - .15, z + .035]
  const tip = [x + r * 1.34 * end, h - .28, z + .061]
  g.rod(0xcb853c, knot, tip, .032, .019, 7)
  for (let i = -1; i <= 1; i++) {
    g.rod(i ? honey : 0xffcc74, tip, [tip[0] + i * .018, tip[1] - .055 + .016 * i, tip[2] + .008], .01, .005, 4)
  }
}

function hawser(g, start, end, sag) {
  const [x, y, z, r] = start, [u, v, w, d] = end
  const run = u - d - x - r
  // A rotating three-lobed section traces the lay of the rope. Each
  // cross-section is normal to the tangent of its parabolic span.
  function section(t) {
    const angle = Math.atan2(v - y + sag * (8 * t - 4), run)
    return Array.from({ length: 9 }, (_, j) => {
      const a = tau * (j / 9 + 4.5 * t)
      const radius = j % 3 ? .032 : .021
      const b = Math.cos(a) * radius
      return [x + r + run * t - b * Math.sin(angle),
        mix(y, v, t) - .144 - 4 * sag * t * (1 - t) + b * Math.cos(angle),
        mix(z, w, t) + radius * Math.sin(a)]
    })
  }
  let prev = section(0)
  for (let i = 1; i <= 51; i++) {
    const next = section(i / 51)
    for (let j = 0; j < 9; j++) {
      const k = (j + 1) % 9
      const light = 1 + .42 * Math.cos(tau * ((j + .5) / 9 + 4.5 * (i - .5) / 51))
      g.face([0xad5f2c, 0xf5bf68, 0xe09d4a][j % 3], [prev[j], next[j], next[k], prev[k]], light * .84, light * 1.16)
    }
    prev = next
  }
}

function boundary(g) {
  const posts = [[-.759, .89, .008, .108], [.074, .812, -.024, .101], [.742, .755, .011, .093]]
  posts.forEach((post, i) => {
    bollard(g, ...post)
    lashing(g, ...post, i - 1)
    if (i) hawser(g, posts[i - 1], post, i === 1 ? .175 : .141)
  })
  for (const [x, z, w, h] of [[-.79, .079, .203, .164], [-.425, -.051, .22, .218], [-.51, .139, .16, .083],
    [.021, -.03, .18, .231], [.197, .075, .202, .113], [.68, .042, .205, .161], [.871, .08, .13, .087]]) {
    stone(g, x, z, w, h, w * .69, x * 13)
  }
  for (const [x, z, h] of [[-.92, .15, .146], [-.746, .196, .122], [-.6, .163, .226], [-.042, .13, .142],
    [.205, .183, .115], [.529, .1, .143], [.755, .183, .165], [.876, .026, .199]]) {
    blades(g, x, 0, z, h)
  }
  oat(g, -.862, .094, -.01, .29, -.088)
  for (const [x, h, r] of [[-.6, .355, .071], [-.463, .298, .059], [.849, .279, .057], [.919, .21, .049]]) {
    bloom(g, x, h, .084, h - .045, r, 0x9398ff)
  }
  return g.mesh()
}

// A point on an open signature. Both halves roll up from the gutter,
// then fan out a little at the fore-edge. The stack leans away from us.
function folio(u, v, layer = 0, lift = 0) {
  const t = Math.abs(u), arch = 4 * t * (1 - t)
  return [-.099 + (.457 + .018 * layer) * u - .032 * v,
    .151 + .642 * v + (.121 - .047 * layer) * arch + .026 * t - .158 * layer,
    .048 - .232 * v + .106 * arch + .07 * t - .126 * layer + lift]
}

function binding(g) {
  const stack = [[0], [.04, 0xffeba4], [.13, 0xf9cc7d], [.16, 0xb77c42], [.35, 0xffdc8e],
    [.38, 0xc08851], [.6, 0xffda89], [.66, 0xb16d33], [.82, 0xe9ae5e], [.86, 0x914223],
    [.93, 0x23665e], [.96, 0xd7964c], [1, 0x153f40]]
  for (const side of [-1, 1]) {
    for (let i = 0; i < 8; i++) {
      const a = side * i / 8, b = side * (i + 1) / 8
      const glow = [.73, .95, 1.01, 1.045, 1.04, 1, .98, .93][i]
      g.face(0xffedb5, [folio(a, 0), folio(b, 0), folio(b, 1), folio(a, 1)], glow * .91, glow * 1.12)
      g.face(0x1c514b, [folio(a, 0, 1), folio(b, 0, 1), folio(b, 1, 1), folio(a, 1, 1)], .69, 1.12)
      for (let j = 1; j < stack.length; j++) {
        const [d, ink] = stack[j], [f] = stack[j - 1]
        for (const v of [0, 1]) {
          g.face(ink, [folio(a, v, d), folio(b, v, d), folio(b, v, f), folio(a, v, f)], glow * .75, glow)
        }
        if (i === 7) g.face(ink, [folio(b, 0, d), folio(b, 0, f), folio(b, 1, f), folio(b, 1, d)], .77, 1.03)
      }
    }
  }
  g.beam(0xc58243, folio(0, 0, .06), folio(0, 1, .06), .014, .024)
  // The satin bookmark bends around the page edges and has a forked cut.
  const a = folio(-.65, 0, .24), b = folio(-.47, 0, .24)
  const c = [-.371, .132, .252], d = [-.274, .138, .244], e = [-.352, .048, .283]
  g.face(0xe64322, [a, b, d, c], .51, 1.09)
  g.face(0xe83c1c, [c, d, e], 1.16, .9)
  g.face(0xc9301a, [c, e, [-.418, .016, .268]], .95, .78)
  g.face(0xe13c1d, [e, d, [-.306, .004, .291]], .98, .8)
  g.beam(0xff9844, c, [-.418, .016, .268], .006)
}

function fieldSketch(g) {
  // Match the drawn paper inlays to the individual facets of the leaf.
  // Clipping at every rib keeps thin contour lines seated even at the fold.
  function clip(points, u, side) {
    const out = []
    let a = points.at(-1)
    for (const b of points) {
      if ((a[0] - u) * (b[0] - u) < 0) out.push([u, mix(a[1], b[1], (u - a[0]) / (b[0] - a[0]))])
      if (side * (b[0] - u) >= 0) out.push(b)
      a = b
    }
    return out
  }
  function print(ink, lift, points) {
    const xs = points.map(p => p[0])
    const first = Math.floor(Math.min(...xs) * 8), last = Math.ceil(Math.max(...xs) * 8)
    for (let i = first; i < last; i++) {
      const a = i / 8, b = (i + 1) / 8
      const patch = clip(clip(points, a, 1), b, -1)
      if (patch.length < 3) continue
      g.face(ink, patch.map(([u, v]) => {
        const left = folio(a, v, 0, lift), right = folio(b, v, 0, lift)
        return left.map((c, k) => mix(c, right[k], (u - a) * 8))
      }))
    }
  }
  function stroke(ink, lift, a, b, width) {
    const x = b[0] - a[0], y = b[1] - a[1]
    const w = width / Math.hypot(x, y)
    print(ink, lift, [[a[0] + y * w, a[1] - x * w], [b[0] + y * w, b[1] - x * w],
      [b[0] - y * w, b[1] + x * w], [a[0] - y * w, a[1] + x * w]])
  }
  function contour(ink, lift, points, width) {
    // Paired edges share the same join even where the slope reverses.
    for (let i = 1; i < points.length; i++) {
      const [x, y] = points[i - 1], [u, v] = points[i]
      print(ink, lift, [[x, y - width], [u, v - width], [u, v + width], [x, y + width]])
    }
  }
  // Topographic lines, a jade lake, snowy peaks and the near bank of firs.
  for (const [u, v, r] of [[-.77, .93, .252], [.58, .914, .292], [.957, .458, .233], [-.24, .121, .141]]) {
    for (let j = 0; j < 3; j++) {
      const line = []
      for (let k = 0; k <= 7; k++) {
        const t = k / 7
        const b = [u + r * (2 * t - 1), v - j * .03 + .037 * Math.sin(7 * t + u * 4)]
        if (Math.abs(b[0]) < .969) line.push(b)
      }
      contour(0xd89a56, .002, line, .0034)
    }
  }
  const bank = [[-.827, .4, .511], [-.62, .357, .481], [-.31, .362, .476],
    [0, .446, .542], [.242, .415, .534], [.446, .474, .566]]
  for (let i = 1; i < bank.length; i++) {
    const [a, y, h] = bank[i - 1], [b, v, w] = bank[i]
    print(0x289b9c, .005, [[a, y], [b, v], [b, w], [a, h]])
  }
  contour(0x82d0b7, .007, bank.map(([x, y]) => [x, y + .019]), .007)
  print(0x186164, .009, [[-.827, .464], [-.442, .787], [.07, .511], [-.344, .44]])
  print(0x15484f, .011, [[-.442, .787], [.07, .511], [-.215, .49]])
  print(0x29827c, .01, [[-.08, .491], [.291, .703], [.458, .502]])
  for (const [x, y, w] of [[-.442, .77, .135], [.291, .687, .081]]) {
    const snow = [[x, y], [x + .008, y - .061]]
    print(0xfff9d6, .013, [...snow, [x - w, y - .113]])
    print(0xfff9d6, .013, [...snow, [x + w, y - .088]])
    print(0xc9e0ca, .014, [[x - .008, y - .051], [x + .014, y - .087], [x + w, y - .088]])
  }
  for (const u of [-.787, -.711, -.631, -.191, -.105, .037, .106, .197, .384]) {
    const v = .453 + (u > 0 ? .056 : 0), h = .126 + .05 * Math.cos(u * 24)
    print(0x124541, .016 + .001 * Math.sin(25 * u), [[u - .063, v], [u, v + h], [u + .059, v]])
  }
  for (const [a, b, y] of [[-.687, -.568, .41], [-.478, -.311, .388], [.17, .299, .453]]) {
    stroke(0xfff8d4, .018, [a, y], [b, y + .009], .006)
  }
  // A vermilion route, picked out as short separate ink strokes.
  const trail = [[-.77, .189], [-.586, .25], [-.4, .236], [-.196, .166], [.014, .236],
    [.192, .238], [.377, .323], [.554, .392], [.551, .58], [.658, .753]]
  for (let i = 1; i < trail.length; i++) {
    const a = trail[i - 1], b = trail[i]
    const point = t => [mix(a[0], b[0], t), mix(a[1], b[1], t)]
    stroke(0xc4371b, .019, a, point(.34), .011)
    stroke(0xc4371b, .019, point(.5), point(.84), .011)
  }
  for (const [u, v] of [trail[0], trail.at(-1)]) {
    const ring = (j, r) => [u + r * Math.cos(tau * j / 12), v + r * .74 * Math.sin(tau * j / 12)]
    for (let j = 0; j < 12; j++) {
      print(0xae3419, .02, [ring(j, .049), ring(j + 1, .049), ring(j + 1, .023), ring(j, .023)])
    }
  }
  // Lift a single turned corner away from the page beneath it.
  const a = folio(.737, 1, 0, .012), b = folio(1, .807, 0, .017)
  const c = folio(.741, .775, 0, .066)
  print(0xc98d4a, .005, [[.737, 1], [1, .807], [.701, .748]])
  g.face(0xffda82, [a, b, c], .81, 1.35)
  g.beam(0xfff1bd, a, b, .009, .007)
}

function compass(g) {
  const brass = 0xe6a337, gold = 0xffdb78, burnished = 0xa65422, shade = 0x69391f
  const x = .247, y = .264, z = .255
  // Watch bow, suspension post and stepped brass bezel.
  g.turn('z', x + .154, y + .312, z, [
    [-.05, .039], [-.05, .073, burnished], [-.03, .076, brass], [-.017, .064, gold],
    [-.017, .044, brass], [-.034, .039, burnished], [-.05, .039, shade]
  ], 18)
  g.rod(brass, [x + .102, y + .209, z - .032], [x + .129, y + .265, z - .032], .045, .035, 10)
  g.turn('z', x, y, z, [
    [-.118, 0], [-.118, .211, shade], [-.103, .247, burnished], [-.09, .263, brass],
    [-.081, .264, gold], [-.072, .256, shade], [-.035, .258, burnished], [-.025, .27, brass],
    [-.01, .27, burnished], [.008, .263, gold], [.015, .245, brass], [.016, .236, burnished],
    [.012, .228, gold], [-.002, .224, shade], [-.002, .219, 0x59938a], [-.002, 0, 0x0c414d]
  ], 36)
  function polar(a, r, relief) {
    return [x + r * Math.sin(a), y + r * Math.cos(a), z + relief]
  }
  for (let i = 0; i < 40; i++) {
    const a = i * tau / 40, cardinal = i % 10 === 0
    const w = cardinal ? .05 : .017, h = cardinal ? .164 : i % 5 ? .194 : .182
    g.face(cardinal ? brass : 0xffebaf,
      [polar(a - w, .212, .002), polar(a + w, .212, .002), polar(a + w, h, .002), polar(a - w, h, .002)])
    if (i % 5 === 0) {
      const tip = polar(a, cardinal ? .156 : .111, .004)
      const root = polar(a, 0, .004)
      g.face(0x33757b, [root, polar(a - .375, .05, .004), tip])
      g.face(0x1b5963, [root, polar(a + .375, .05, .004), tip])
    }
  }
  // Each half of the needle is creased down the middle on a raised pivot.
  for (const flip of [0, Math.PI]) {
    const a = flip - .442, point = polar(a, .193, .025), center = polar(a, 0, .054)
    const left = polar(a - Math.PI / 2, .048, .022), right = polar(a + Math.PI / 2, .048, .022)
    g.face(flip ? 0xffefbc : 0xff5526, [left, point, center], .96, 1.18)
    g.face(flip ? 0xc99854 : 0xb41e15, [right, point, center], .96, 1.18)
    g.face(shade, [left, right, point], .7)
    g.beam(gold, left, point, .005, .006)
  }
  g.turn('z', x, y, z, [
    [-.004, .048], [.045, .048, burnished], [.056, .039, gold], [.056, .025, brass],
    [.064, .017, shade], [.064, 0, 0x144453]
  ], 16)
}

function notebook(g) {
  binding(g)
  fieldSketch(g)
  compass(g)
  return g.mesh()
}

// Sweep a ridged section around the bends. Its slow change in phase lets
// the warm strips of exposed wood twist around the trunk into the roots.
function limb(g, path, trunk = false) {
  const count = trunk ? 12 : 7
  const bark = [0x603021, 0x8a4124, 0xc46f32, 0xe69a48, 0x813523, 0xb35b2b,
    0x6d3526, 0x813e26, 0xa25832, 0xcc7132, 0x8f4023, 0x5f3325]
  if (trunk) {
    // Ease the larger bends but keep the abrupt elbows of the side branches.
    path = path.flatMap((row, i) => {
      if (!i || i === path.length - 1) return [row]
      return [-1, 1].map(s => row.map((n, k) => mix(n, path[i + s][k], .21)))
    })
  }
  let last
  path.forEach(([x, y, z, radius], i) => {
    const a = path[Math.max(i - 1, 0)], b = path[Math.min(i + 1, path.length - 1)]
    const turn = Math.atan2(a[0] - b[0], b[1] - a[1])
    const phase = .136 * i + .36 * Math.sin(i * .87)
    const ring = Array.from({ length: count }, (_, j) => {
      const angle = j * tau / count + phase
      const r = radius * (j % 2 ? 1 : .862)
      const u = Math.cos(angle) * r
      return [x + u * Math.cos(turn), y + u * Math.sin(turn), z + r * Math.sin(angle)]
    })
    if (last) for (let j = 0; j < count; j++) {
      const k = (j + 1) % count, angle = (j + .5) * tau / count + phase
      const light = .88 + .26 * Math.sin(angle) - .39 * Math.cos(angle) * Math.cos(turn + .76)
      g.face(bark[j], [last[j], last[k], ring[k], ring[j]], light * .87, light * 1.18)
      if (trunk && j % 2 === 0) {
        // The splits follow each ridge, narrowing and opening along its run.
        const split = (row, t) => row[j].map((v, m) => mix(v, row[k][m], t) + (m === 2 ? .0016 : 0))
        const width = n => .19 + .144 * Math.sin(1.41 * n + j)
        g.face(j % 4 ? 0x6a3221 : 0xf6af57, [split(last, .04), split(last, width(i - 1)),
          split(ring, width(i)), split(ring, .04)], light * .79, light)
      }
    }
    if (!i || i === path.length - 1) g.face(cedar, ring)
    last = ring
  })
}

function trunkAndBoughs(g) {
  limb(g, [[.178, .108, -.022, .073], [.161, .186, -.017, .064], [.073, .258, -.002, .053],
    [.037, .327, .008, .05], [.055, .43, -.01, .044], [-.034, .516, -.019, .042],
    [-.053, .586, .001, .034], [-.064, .665, .018, .03], [-.109, .723, .006, .025],
    [-.117, .798, -.014, .012], [-.17, .864, -.024, .004]], true)
  // Buttress roots curl over the shoulder of the rocks and enter cracks.
  limb(g, [[.148, .191, .001, .039], [.123, .153, .04, .036], [.054, .13, .073, .018],
    [-.009, .125, .078, .007], [-.03, .09, .082, .003]])
  limb(g, [[.158, .18, -.024, .056], [.202, .139, .022, .033], [.26, .108, .053, .019],
    [.274, .056, .082, .008], [.307, .023, .114, .003]])
  limb(g, [[.177, .172, -.039, .045], [.262, .144, -.061, .021], [.34, .105, -.034, .007]])
  limb(g, [[.18, .16, -.022, .033], [.16, .126, -.119, .027], [.101, .09, -.17, .006]])

  limb(g, [[.045, .378, .008, .032], [-.047, .343, .019, .027], [-.155, .393, -.012, .019],
    [-.235, .39, -.045, .014], [-.31, .426, -.034, .006]])
  limb(g, [[.021, .473, -.023, .026], [.126, .458, -.044, .023], [.176, .488, -.019, .018],
    [.212, .547, .022, .01]])
  limb(g, [[-.051, .573, .003, .026], [-.139, .575, .005, .021], [-.204, .613, .027, .015],
    [-.256, .654, .051, .007]])
  limb(g, [[-.079, .698, .015, .024], [-.015, .658, -.018, .02], [.046, .659, -.049, .014],
    [.117, .725, -.06, .006]])
  limb(g, [[-.112, .746, .005, .018], [-.198, .761, -.01, .014], [-.26, .808, -.021, .006]])
  // Stripped twigs peek out from below each pad of needles.
  for (const [x, y, z, length, rise] of [[-.151, .392, -.01, -.233, -.009], [.049, .425, -.012, .191, -.045],
    [.186, .507, -.004, .148, -.006], [-.2, .609, .025, -.19, .002], [-.054, .611, .009, .149, .033],
    [.034, .657, -.04, .154, .037], [-.168, .757, -.01, -.145, .017], [-.108, .765, -.008, .107, .016]]) {
    const mid = [x + length * .62, y + rise - .009, z + .018]
    g.rod(0xa4562b, [x, y, z], mid, .011, .006, 6)
    g.rod(0xdd9144, mid, [x + length, y + rise, z + .001], .006, .001, 5)
    g.rod(0xcf7a3b, mid, [x + length * .79, y + rise + .036, z + .043], .005, .001, 5)
  }
}

// A keel on either side of a folded spray gives the canopy depth. The
// projecting pairs of tips break the edge into smaller fans of needles.
function spray(g, origin, tip, width, roll, ink) {
  const [x, y, z] = origin, dx = tip[0] - x, dy = tip[1] - y
  const side = Math.sign(dx) || 1, length = Math.hypot(dx, dy)
  function point(t, across, depth) {
    const r = width * (across * Math.cos(roll) - depth * Math.sin(roll)) * side / length
    return [x + dx * t - r * dy, y + dy * t + r * dx + width * 1.8 * t * (1 - t),
      mix(z, tip[2], t) + width * (across * Math.sin(roll) + depth * Math.cos(roll))]
  }
  const rows = [[.19, .78], [.43, .99], [.665, .88], [.828, .51]].map(([t, w]) =>
    [point(t, 0, w), point(t, w, 0), point(t, 0, -w), point(t, -w, 0)])
  for (let j = 0; j < 4; j++) {
    const k = (j + 1) % 4, light = [1.18, .87, .43, .63][j]
    g.face(ink, [rows[0][j], rows[0][k], origin], light * .72, light * .41)
    for (let i = 1; i < rows.length; i++) {
      const a = rows[i - 1], b = rows[i]
      g.face(ink, [a[j], a[k], b[k], b[j]], light * (.52 + .18 * i), light * (.61 + .22 * i))
    }
    g.face(ink, [rows[3][j], rows[3][k], tip], light * 1.22, light * 1.61)
  }
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) {
    const edge = s > 0 ? 1 : 3
    const tuft = point(.516 + .207 * i, s * (1.265 - .294 * i), .13)
    const a = rows[i][edge], b = rows[i + 1][edge], spine = rows[i + 1][0]
    g.face(ink, [a, b, tuft], s > 0 ? 1.14 : .72, s > 0 ? 1.8 : 1)
    g.face(ink, [a, spine, tuft], s > 0 ? .92 : .45, s > 0 ? 1.48 : .9)
  }
}

function needles(g, x, y, z, length, height, phase) {
  // Alternate the lean and depth of the sprays. Most of the weight sits
  // above the branch, with shorter shaded fans curling down over it.
  const fans = [
    [.09, .56, .56, -.26, .225, -.56, 0x286558], [.08, -.268, .369, -.21, .22, .4, 0x236053],
    [.12, .704, .313, -.028, .194, -.27, 0x247b58], [.1, .541, .623, -.095, .23, .36, 0x39945c],
    [.07, .207, .866, -.075, .248, .32, 0x51904b], [.02, -.12, .721, .023, .251, -.29, 0x358053],
    [.015, -.308, .214, .101, .136, .25, 0x1a6052], [.117, .485, .036, .12, .153, -.62, 0x115049],
    [.134, .59, .274, .133, .16, .26, 0x19674f], [.041, .311, .483, .198, .195, -.35, 0x25815b],
    [.061, .04, .63, .137, .188, .32, 0x3c8956]
  ]
  fans.forEach(([start, u, v, w, r, roll, ink], i) => {
    const sway = Math.sin(i * 2.1 + phase), curl = Math.cos(i + phase * 1.69)
    const wind = height * v * (.23 + .35 * Math.cos(phase) + .12 * curl)
    const a = [x + (start + .087 * sway) * length, y + curl * height * .063, z + w * .24 * Math.abs(length)]
    const b = [x + u * length * (1 + .062 * sway) - wind,
      y + (v + .086 * sway + .09 * curl) * height, z + w * Math.abs(length)]
    spray(g, a, b, height * r, roll + sway * .25, ink)
    if (i < 2) return
    for (const side of [-1, 1]) {
      const base = a.map((c, j) => mix(c, b[j], .41))
      const tip = [b[0] + side * length * .044, b[1] + height * (.032 + side * .074), b[2] + .016]
      g.leaf(i === 4 || i === 3 ? 0x80aa4c : ink, base, tip, height * .083, roll, height * .123)
    }
  })
}

function alpinePine(g) {
  stone(g, .09, -.041, .219, .149, .167, .61)
  stone(g, .233, -.114, .151, .17, .146, .16)
  stone(g, .288, .025, .104, .108, .099, .84)
  stone(g, .02, .089, .129, .094, .119, .3)
  stone(g, -.158, .032, .121, .057, .091, 2)
  stone(g, .173, .149, .099, .055, .084, 2.5)
  stone(g, .343, .105, .084, .061, .081, .05)
  trunkAndBoughs(g)
  needles(g, -.111, .769, -.006, -.36, .172, .21)
  needles(g, .077, .679, -.047, .298, .158, 1.24)
  needles(g, -.196, .601, .023, -.372, .128, 3.17)
  needles(g, .164, .505, .005, .29, .157, 2.7)
  needles(g, -.126, .384, -.008, -.432, .15, 4.2)
  spray(g, [-.106, .787, -.009], [-.307, .85, .083], .04, .083, 0x357f53)
  spray(g, [.087, .684, -.034], [.043, .784, .051], .029, -.43, 0x347450)
  spray(g, [-.184, .632, .028], [-.377, .676, .073], .031, .31, 0x509552)
  spray(g, [.211, .54, .014], [.12, .648, .072], .039, .33, 0x397c50)
  spray(g, [-.121, .405, -.014], [-.307, .44, .048], .042, -.24, 0x266e51)
  spray(g, [-.152, .388, -.016], [-.032, .409, .024], .028, .18, 0x185843)
  for (const [x, z, h] of [[-.196, .088, .063], [-.134, .094, .088], [-.084, -.012, .134],
    [.321, .073, .089], [.214, .152, .067], [.094, .172, .062], [.337, -.039, .127]]) {
    blades(g, x, .003, z, h)
  }
  oat(g, -.056, .066, .026, .232, -.078)
  oat(g, .306, .069, -.005, .244, .061)
  for (const [x, y, z, ink] of [[-.127, .191, .072, 0xad99f2], [-.173, .146, .06, 0xfff1bb],
    [.256, .153, .043, 0xfff5cf], [.297, .123, .11, 0xaf9aff]]) {
    bloom(g, x, y, z, .112, .026, ink)
  }
  return g.mesh()
}

export function create(name) {
  return { highwatch: lookout, hemp: boundary, journal: notebook, pine: alpinePine }[name](craft())
}
