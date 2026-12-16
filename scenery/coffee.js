import { craft } from './craft.js'

const pine = 0x123b36, jade = 0x176047, fern = 0x298160
const bark = 0x63291e, chestnut = 0x9e4525, oak = 0xce7036, honey = 0xf6ab56
const brass = 0xd28932, gold = 0xffcd65, glint = 0xffedac, cream = 0xffefc9
const iron = 0x202633, walnut = 0x432022, steel = 0x607781, silver = 0xb9d1cd
const ruby = 0xc03823, poppy = 0xf35931, claret = 0x7a2120, shine = 0xffffe8
const sides = [-1, 1]
const counter = .404

// Follow the clipped corners of the worktop, drip tray and enamel foot.
// Each change of section cuts a bevel or adds a lip to the casting.
function slab(g, x, z, w, d, cut, profile, finish) {
  let last
  for (const [y, inset, ink] of profile) {
    const a = w - inset, b = d - inset
    const rim = [[-a + cut, b], [a - cut, b], [a, b - cut], [a, -b + cut],
      [a - cut, -b], [-a + cut, -b], [-a, -b + cut], [-a, b - cut]]
      .map(([u, v]) => [x + u, y, z + v])
    if (!last && y < counter) g.face(ink, rim, .48)
    if (last) for (let i = 0; i < 8; i++) {
      const j = (i + 1) % 8
      const light = [1, .82, .66, .53, .59, .69, .91, 1.17][i]
      g.face(ink, [last[i], last[j], rim[j], rim[i]], light * .81, light * 1.13)
    }
    last = rim
  }
  g.face(finish, last, 1.33, .92)
}

function runningGear(g) {
  const x = -.414
  for (const s of sides) {
    // The ground drops towards the viewer. Set each stub axle and foot
    // independently, keeping the oak worktop level across the grade.
    const z = .253 * s, y = s > 0 ? .121 : .163
    g.rod(iron, [x, y, .187 * s], [x, y, .27 * s], .021)
    // Rubber tyre, brass bead, green felloe and open, tapered oak spokes.
    if (s > 0) g.turn('z', x, y, z, [
      [-.019, .131], [-.019, .157, pine], [-.012, .164, iron],
      [.012, .164, iron], [.019, .157, 0x3c3940], [.019, .149, iron],
      [.02, .143, gold], [.016, .13, jade], [-.019, .131, pine]
    ], 24)
    else g.turn('z', x, y, z, [[.016, .13], [.016, .164, pine], [-.016, .164, iron],
      [-.019, .144, iron], [-.02, .138, gold], [-.016, .13, jade], [.016, .13, pine]], 16)
    for (let i = 0; i < 10; i++) {
      const a = i * Math.PI / 5 + .16
      const at = (r, u, v) => [x + Math.cos(a) * r - Math.sin(a) * u,
        y + Math.sin(a) * r + Math.cos(a) * u, z + s * v]
      const hub = [at(.024, -.012, 0), at(.024, 0, .012), at(.024, .012, 0), at(.024, 0, -.012)]
      const tip = [at(.134, -.007, 0), at(.134, 0, .007), at(.134, .007, 0), at(.134, 0, -.007)]
      for (let k = 0; k < 4; k++) {
        const j = (k + 1) % 4
        g.face(k % 2 ? honey : chestnut, [hub[k], hub[j], tip[j], tip[k]], .7, 1.14)
      }
    }
    g.turn('z', x, y, z, [[-.021 * s, .026], [.014 * s, .039, pine],
      [.023 * s, .035, brass], [.024 * s, .026, glint], [.031 * s, .021, jade],
      [.038 * s, .015, brass], [.038 * s, 0, gold]], 8)

    // Short splayed feet at the push end keep the trolley standing level.
    const v = s * .156, sole = s > 0 ? -.021 : -.001
    g.beam(jade, [.49, sole + .032, v], [.462, .116, v], .045, .052)
    g.beam(pine, [.476, sole + .055, v], [.398, .102, v], .017, .023)
    g.box(iron, .458, .52, sole, sole + .038, v - .034, v + .034)
    g.box(brass, .461, .516, sole + .037, sole + .052, v - .031, v + .031)
    g.beam(brass, [.538, .308, v], [.734, .391, v], .024, .027)
    g.beam(pine, [.548, .257, v], [.643, .349, v], .015, .018)
  }
  g.turn('z', .734, .391, 0, [[-.181, 0], [-.181, .014, gold], [-.171, .021, brass],
    [-.131, .021, gold], [-.125, .025, bark], [.125, .025, chestnut],
    [.131, .021, bark], [.171, .021, brass], [.181, .014, gold], [.181, 0, glint]], 8)
}

function cabinet(g) {
  g.box(bark, -.55, .55, .092, .371, -.19, .19)
  const boards = [0xbc562c, oak, 0xb8542b, 0xd97c3b, 0xc16430]
  for (const s of sides) {
    for (let i = 0; i < 13; i++) {
      const x = (i - 6) * .08
      const wood = boards[(3 * i + 1) % 5]
      g.panel(wood, x - .039, x + .039, .114, .355, s * .195, 1.08, .74)
      g.panel(honey, x - .039, x - .034, .114, .355, s * .196, 1.04, .66)
      // The grain narrows to a point near the ends of each stave.
      const u = x + .017 * Math.sin(2 * i)
      const y = .134 + .08 * (i % 3)
      g.face(chestnut, [[u, y, s * .197], [u + .005, y + .054, s * .197],
        [u, y + .116, s * .197], [u - .002, y + .058, s * .197]], .84, 1.25)
    }
    for (let i = 0; i < 5; i++) {
      const z = .074 * (i - 2)
      const x = .551 * s
      g.face(boards[i], [[x, .113, z - .036], [x, .113, z + .036],
        [x, .354, z + .036], [x, .354, z - .036]], .7, .45)
    }
    const x = .533 * s
    for (const v of sides) {
      const z = v * .18
      g.box(chestnut, x - .022, x + .022, .119, .352, z - .027, z + .027)
      g.panel(honey, x - .019, x - .013, .117, .352, .208 * v, .91, .76)
      for (const y of [.141, .326]) {
        g.turn('z', x, y, .207 * v, [[0, .01], [.004 * v, .009, brass],
          [.007 * v, 0, gold]], 6)
      }
    }
  }
  slab(g, 0, 0, .567, .214, .019, [
    [.084, .015, iron], [.093, .003, pine], [.117, .003, jade], [.124, .007, gold]
  ], chestnut)
  slab(g, 0, 0, .626, .249, .027, [
    [.343, .061, bark], [.358, .05, chestnut], [.364, .036, walnut], [.37, 0, bark],
    [.394, 0, oak], [counter, .008, honey]
  ], 0xe59042)
  g.panel(honey, -.58, .58, .388, .392, .25, 1.12, .76)
  g.panel(brass, -.494, .494, .335, .341, .199, 1.18, .86)
  for (const [x, w] of [[-.519, .22], [-.213, .13], [.07, .18], [.348, .226]]) {
    g.face(chestnut, [[x, .377, .25], [x + w * .35, .375, .25],
      [x + w, .378, .25], [x + w * .51, .38, .25]], .81, 1.27)
  }
  // Short warm contact washes under the three objects on the counter.
  for (const [x, w, back, front] of [[-.454, .081, .01, .146], [-.077, .271, -.15, .217],
    [.362, .101, -.091, .161]]) {
    const point = (u, v) => [x + u, counter + .0008, v]
    g.face(chestnut, [point(-w + .013, front), point(w - .012, front),
      point(w + .007, front - .022), point(w + .003, back), point(-w, back), point(-w, front - .021)], .66, 1.33)
  }
}

// The cup in the inlay has the same rolled handle as the porcelain cups.
// Its inner and outer contours meet at each change of direction.
function handle(g, x, y, z, r, s, depth) {
  const cuts = [[.89, .954, .89, .77], [1.225, .954, 1.162, .77],
    [1.383, .823, 1.213, .727], [1.375, .59, 1.205, .653],
    [1.218, .393, 1.12, .545], [.619, .192, .71, .391]]
  const at = (u, v, d) => [x + s * u * r, y + v * r, z + d]
  let last
  for (const [a, b, u, v] of cuts) {
    const row = [at(a, b, depth), at(u, v, depth), at(u, v, -depth), at(a, b, -depth)]
    if (last) for (let i = 0; i < (depth ? 4 : 1); i++) {
      const j = (i + 1) % 4
      const light = [1.07, .65, .82, .97][i]
      g.face(cream, [last[i], last[j], row[j], row[i]], light * 1.13, light * .94)
    }
    last = row
  }
}

// Hammered brass rim and a marquetry cup. The handle and two curling
// wisps have open silhouettes, so the dark green enamel shows through.
function inlay(g) {
  const x = .061, y = .234
  const outline = [[-1, 0], [-.903, -.38], [-.52, -.72], [-.31, -.95], [0, -1],
    [.31, -.95], [.52, -.72], [.903, -.38], [1, 0], [.903, .38], [.52, .72],
    [.31, .95], [0, 1], [-.31, .95], [-.52, .72], [-.903, .38]]
  let last
  for (const [z, w, h, ink] of [[.194, .308, .108, bark], [.207, .305, .108, walnut],
    [.213, .298, .104, brass], [.214, .284, .098, glint], [.216, .28, .096, pine]]) {
    const row = outline.map(([u, v]) => [x + u * w, y + v * h, z])
    if (last) for (let i = 0; i < row.length; i++) {
      const j = (i + 1) % row.length
      const light = .89 + outline[i][1] * .36
      g.face(ink, [last[i], last[j], row[j], row[i]], light * .87, light * 1.15)
    }
    last = row
  }
  for (let i = 0; i < last.length; i++) {
    g.face(pine, [last[i], last[(i + 1) % last.length], [x, y, .216]], .82, 1.53)
  }
  const cut = (ink, shape, z = .219) => g.face(ink, shape.map(([u, v]) => [x + u, y + v, z]), .91, 1.22)
  cut(cream, [[-.093, .009], [.069, .009], [.063, -.023], [.046, -.041],
    [.026, -.052], [-.046, -.052], [-.069, -.041], [-.085, -.021]])
  cut(gold, [[-.111, -.058], [.089, -.058], [.066, -.071], [-.084, -.071]])
  cut(honey, [[.027, -.046], [.049, -.02], [.056, .004], [.063, .004],
    [.057, -.022], [.043, -.036]], .22)
  handle(g, x - .004, y - .053, .218, .064, 1, 0)
  const curl = [[0, .017, .003], [-.009, .026, .006], [-.01, .036, .008],
    [-.003, .045, .009], [.006, .054, .007], [.009, .064, .005], [.004, .078, .001]]
  for (const s of sides) {
    const u = s * .022 - .012
    let prev
    for (const [dx, h, w] of curl) {
      const v = s < 0 ? h * .88 : h
      const next = [[u + dx + w, v], [u + dx - w, v]]
      if (prev) cut(glint, [prev[1], prev[0], ...next])
      prev = next
    }
    for (let i = 0; i < 3; i++) {
      const v = .034 * (i - 1)
      cut(gold, [[s * .128, v * .48], [s * .178, v - .008], [s * (i === 1 ? .226 : .198), v],
        [s * .178, v + .008]])
    }
  }
}

function canopy(g) {
  for (const s of sides) {
    const x = s * .568
    g.turn('y', x, 0, 0, [[counter, .038], [.424, .032, brass], [.43, .024, gold],
      [.475, .019, pine], [.483, .019, brass], [.695, .015, jade], [.703, .021, gold],
      [.722, .021, brass], [.728, .016, gold], [.933, .016, pine]], 7)
    g.beam(pine, [-.719, .843, .286 * s], [.719, .843, .286 * s], .02, .016)
    for (const v of sides) {
      g.beam(jade, [x, .711, 0], [.638 * s, .843, .286 * v], .016, .019)
    }
    g.beam(brass, [x, .77, 0], [.41 * s, .916, 0], .014)
    g.turn('y', s * .685, 0, 0, [[.92, .014], [.952, .015, brass], [.959, .023, gold],
      [.964, .016, brass], [.976, .024, brass], [.989, .017, gold], [1, 0, glint]], 8)
  }
  g.beam(pine, [-.691, .921, 0], [.691, .921, 0], .02, .026)

  // Stretched canvas over the centre rail. Each stripe flares towards
  // the edge, with a small fold in the middle and a dip between the poles.
  const stripes = 11
  const pitch = [0, .38, 1]
  const edge = u => .858 - .007 * (1 - u * u)
  function cloth(u, t, s, lift = 0) {
    return [u * (.685 + .062 * t), edge(u) + (1 - t) * .09 - .013 * Math.sin(t * Math.PI)
      + lift, s * .305 * t]
  }
  // The narrow binding follows the rounded hem even as the fabric
  // bellies out. Use the same cut on the short ends of the awning.
  function scallop(a, b, ink, dx, dz, light) {
    const at = (t, h, bow) => [a[0] + (b[0] - a[0]) * t + dx * bow,
      a[1] + (b[1] - a[1]) * t - h, a[2] + (b[2] - a[2]) * t + dz * bow]
    const cuts = dz > 0
      ? [[0, .034, .79], [.09, .053, 1.13], [.29, .068, 1.02], [.5, .073, .96],
        [.71, .068, .91], [.91, .053, .79], [1, .034, .68]]
      : [[0, .034, .79], [.167, .061, 1.1], [.5, .073, .96], [.833, .061, .84], [1, .034, .68]]
    let last
    for (const [t, drop, tone] of cuts) {
      const bow = .011 * Math.sin(t * Math.PI)
      const top = at(t, 0, 0), hem = at(t, drop - .007, bow), hemEdge = at(t, drop, bow + .002)
      if (last) {
        g.face(ink, [last.hem, hem, top, last.top], light * tone * .81, light * tone * 1.12)
        g.face(ink === cream ? brass : gold, [last.hemEdge, hemEdge, hem, last.hem],
          light * tone * .81, light * tone * 1.19)
      }
      last = { top, hem, hemEdge }
    }
  }
  for (const s of sides) {
    for (let i = 0; i < stripes; i++) {
      const a = 2 * i / stripes - 1, b = 2 * (i + 1) / stripes - 1
      const ink = i % 2 ? cream : jade
      const at = (u, t) => cloth(u, t, s, u === a || u === b ? 0 : .005 * (1 - t))
      for (let j = 1; j < pitch.length; j++) {
        const t = pitch[j - 1], v = pitch[j], m = (a + b) / 2
        const light = s > 0 ? 1.24 : .82
        g.face(ink, [at(a, v), at(m, v), at(m, t), at(a, t)], light, light * 1.24)
        g.face(ink, [at(m, v), at(b, v), at(b, t), at(m, t)], light * .83, light)
        if (ink === jade) {
          const seam = (u, t) => cloth(u, t, s, .0012)
          g.face(fern, [seam(a, v), seam(a + .007, v), seam(a + .007, t), seam(a, t)], .77, 1.18)
        }
      }
      scallop(at(a, 1), at(b, 1), ink, 0, s, s > 0 ? 1 : .83)
    }
    // Folded green gables close the ends under the brass finials.
    const centre = [s * .747, edge(s), 0]
    for (const v of sides) {
      const at = t => cloth(s, t, v)
      g.face(fern, [centre, at(0), at(.38)], .57, .91)
      g.face(jade, [centre, at(.38), at(1)], .67, .82)
      const mid = [s * .747, edge(s), .1525 * v]
      scallop(centre, mid, cream, s, 0, .68)
      scallop(mid, at(1), jade, s, 0, .72)
    }
  }
}

// The boiler cover rolls over the shoulders and down to the polished
// fascia. Split the reflections at the folds of the chrome.
function boiler(g, x) {
  const shape = [[-.263, 0], [.263, 0], [.274, .013], [.274, .078],
    [.266, .098], [.247, .113], [.223, .12], [-.223, .12], [-.247, .113],
    [-.266, .098], [-.274, .078], [-.274, .013]]
  let last
  for (const [z, w, h, ink] of [[-.147, .95, .8, claret], [-.128, 1, 1, ruby],
    [.094, 1, 1, ruby], [.115, .976, .935, poppy], [.123, .945, .82, ruby]]) {
    const ring = shape.map(([u, v]) => [x + u * w, .611 + (v - .06) * h, z])
    if (!last) g.face(claret, ring, .69, .93)
    else for (let i = 0; i < ring.length; i++) {
      const j = (i + 1) % ring.length
      const light = [.37, .49, .68, .74, .89, 1.28, 1.38, 1.56, 1.45, 1.25, 1.09, .72][i]
      g.face(ink, [last[i], last[j], ring[j], ring[i]], light, light * 1.13)
    }
    last = ring
  }
  g.face(ruby, last, .7, 1.2)
  // A low warming plate and stamped vents continue round the back.
  g.box(steel, x - .211, x + .211, .67, .677, -.106, .071)
  g.panel(shine, x - .207, x + .207, .673, .677, .072)
  for (const [u, w] of [[-.196, .059], [-.12, .017], [.015, .091]]) {
    const at = (a, z) => [x + u + a, .678, z]
    g.face(silver, [at(0, .071), at(w, .071), at(w + .077, -.106), at(.077, -.106)], .96, .49)
  }
  g.panel(brass, x - .225, x + .225, .579, .586, -.148)
  for (let i = -8; i <= 8; i++) {
    const u = x + i * .022
    g.panel(walnut, u - .006, u + .006, .48, .531, -.14, 1.26, .51)
    g.panel(ruby, u - .006, u + .006, .531, .536, -.14)
  }
  g.panel(poppy, x - .216, x + .216, .643, .652, .124, 1.27, .86)
  g.face(0xffbe72, [[x - .218, .643, .125], [x - .094, .648, .125],
    [x - .197, .652, .125], [x - .225, .651, .125]], .99, 1.29)
  g.box(steel, x - .264, x + .264, .55, .585, .105, .129)
  g.panel(shine, x - .264, x + .264, .577, .583, .13)
  g.panel(silver, x - .264, x + .264, .552, .565, .13, .86, 1.34)
  for (const u of [-.178, -.062, .088, .143]) {
    g.face(shine, [[x + u, .553, .131], [x + u + .025, .553, .131],
      [x + u + .058, .578, .131], [x + u + .037, .578, .131]], .76, 1.23)
  }
  // Large pressure dial with a raised gold bezel and vermilion needle.
  g.turn('z', x, .606, 0, [[.12, .042], [.13, .044, iron], [.139, .04, brass],
    [.142, .035, gold], [.143, .031, iron], [.143, 0, cream]], 12)
  g.bar(claret, x - .004, .6, x + .017, .624, .007, .145, 0)
  for (const s of sides) {
    const u = x + s * .213
    g.turn('z', u, .611, 0, [[.121, .027], [.129, .029, gold], [.14, .02, steel],
      [.165, .026, iron], [.17, .02, iron], [.17, 0, walnut]], 8)
    g.bar(glint, u - .009, .604, u + .009, .619, .006, .171, 0)
    for (let i = 0; i < 3; i++) {
      const a = x + s * .114 + .022 * (i - 1)
      g.panel(claret, a - .01, a + .01, .599, .621, .125)
      g.panel(i === 0 ? gold : silver, a - .007, a + .007, .605, .619, .127, .83, 1.41)
    }
    for (const z of [-.084, -.054, -.024, .006]) {
      const at = (v, y) => [x + s * .275, y, v + z]
      g.face(claret, [at(0, .571), at(.012, .571), at(.02, .624), at(.008, .624)], .44, 1.03)
    }
  }
}

function cup(g, x, y, z, r, s, filled) {
  const profile = [[0, .52 * r], [.11 * r, .57 * r, brass], [.39 * r, .83 * r, cream],
    [.91 * r, r, cream], [1.04 * r, r, shine], [1.04 * r, .84 * r, cream]]
  if (filled) profile.push([.95 * r, .83 * r, honey], [.95 * r, 0, bark])
  else profile.push([.66 * r, .73 * r, 0xd3a675], [.66 * r, 0, 0xc58e65])
  g.turn('y', x, y, z, profile, 8)
  handle(g, x, y, z, r, s, .085 * r)
}

function machine(g) {
  const x = -.077
  slab(g, x, .031, .267, .178, .017, [
    [counter, .014, iron], [.416, 0, iron], [.432, 0, steel], [.441, .008, silver]
  ], 0x41545c)
  g.panel(shine, x - .244, x + .244, .428, .434, .211)
  for (let i = -10; i <= 10; i++) {
    const u = x + i * .022
    g.face(silver, [[u, .442, .053], [u + .01, .442, .053],
      [u + .01, .442, .193], [u, .442, .193]], .68, 1.17)
  }
  g.box(claret, x - .249, x + .249, .437, .571, -.139, .042)
  g.panel(0x244452, x - .221, x + .221, .44, .552, .044, 1.38, .47)
  g.face(steel, [[x - .221, .443, .045], [x - .031, .443, .045],
    [x + .027, .549, .045], [x - .163, .549, .045]], .79, .38)
  boiler(g, x)

  for (const s of sides) {
    // Two brass group heads and the splayed blackwood portafilter handles.
    const u = x + s * .094
    g.turn('y', u, 0, .114, [[.5, 0], [.5, .009, steel], [.511, .009, brass],
      [.515, .041, brass], [.525, .044, silver], [.531, .042, iron],
      [.545, .047, brass], [.554, .047, glint]], 9)
    const a = [u + s * .055, .524, .17], b = [u + s * .119, .505, .218]
    g.rod(silver, [u, .528, .13], a, .01, .011, 6)
    g.rod(iron, a, b, .013, .018, 7)
    g.rod(brass, b, [b[0] + s * .009, .503, .225], .018, .015, 7)
    // The swivels and steam tubes sit behind the handles, clear of the cups.
    const v = x + s * .221
    g.rod(brass, [v, .556, .092], [v, .532, .103], .022, .015, 7)
    const p = [v + s * .038, .493, .145]
    g.rod(silver, [v, .537, .1], p, .009, .008, 6)
    g.rod(shine, p, [p[0], .464, .177], .008, .008, 6)
    g.rod(steel, [p[0], .47, .17], [p[0], .457, .184], .011, .009, 6)
    cup(g, u, .442, .122, .041, s, true)
  }
}

function grinder(g) {
  const x = .362, z = -.014
  // Cast motor housing, adjustment wheel and the little chute below it.
  slab(g, x, .028, .096, .121, .021, [
    [counter, .006, iron], [.414, 0, pine], [.431, .003, jade], [.436, .009, gold]
  ], pine)
  g.turn('y', x, 0, z, [[.435, .077], [.451, .065, jade], [.476, .054, jade],
    [.523, .07, fern], [.539, .068, jade], [.544, .064, glint], [.559, .055, brass],
    [.567, .055, iron], [.567, .038, steel]], 10)
  g.turn('z', x, .513, 0, [[.018, .038], [.073, .038, pine], [.08, .033, brass],
    [.085, .028, gold], [.086, 0, iron]], 10)
  g.bar(glint, x - .014, .501, x + .014, .525, .008, .087, 0)
  g.rod(silver, [x, .488, .055], [x, .466, .095], .021, .018, 7)
  g.rod(steel, [x, .467, .094], [x, .454, .097], .02, .018, 7)

  // The amber glass picks up a band of warm sky over the dark beans.
  // Paint the individual beans round the barrel, following its facets.
  g.turn('y', x, 0, z, [[.565, .036], [.611, .087, 0x874026], [.651, .087, walnut],
    [.662, .087, 0xcba76a], [.666, .094, gold], [.678, .094, pine],
    [.686, .079, jade], [.686, 0, pine]], 12)
  const pane = .087 * Math.cos(Math.PI / 12)
  for (let i = 0; i < 12; i++) {
    const a = (i + .5) * Math.PI / 6
    const at = (u, y, r = pane + .0007) => [x + Math.cos(a) * r - Math.sin(a) * u, y,
      z + Math.sin(a) * r + Math.cos(a) * u]
    const tilt = i % 2 ? .008 : -.007
    const y = .63 + .004 * Math.sin(i * 4)
    g.face(i % 3 ? chestnut : 0x80331b, [at(-.02, y - tilt), at(-.009, y - .014),
      at(.012, y - .012), at(.02, y + tilt), at(.01, y + .015), at(-.011, y + .012)], .66, 1.53)
    const groove = pane + .0015
    g.face(walnut, [at(-.018, y - tilt, groove), at(.002, y - .004, groove),
      at(.017, y + tilt, groove), at(-.001, y + .003, groove)])
    if (i % 3 === 1) {
      const glass = pane + .0023
      g.face(shine, [at(-.012, .611, glass), at(-.006, .615, glass),
        at(.007, .66, glass), at(-.007, .66, glass)], .52, 1.17)
      g.face(glint, [at(-.012, .59, .065), at(-.007, .611, glass), at(-.012, .611, glass)], .6, .79)
    }
  }
}

function service(g) {
  const x = -.454
  g.turn('y', x, counter, .067, [[0, .062], [.013, .089, cream],
    [.019, .089, gold], [.019, 0, cream]], 10)
  for (let i = 0; i < 3; i++) {
    cup(g, x, .423 + i * .049, .067, .058, i % 2 ? -1 : 1, false)
  }
}

export function create(name) {
  if (name !== 'coffee') throw new Error('Unknown coffee landmark ' + name)
  const g = craft()
  runningGear(g)
  cabinet(g)
  inlay(g)
  canopy(g)
  machine(g)
  grinder(g)
  service(g)
  return g.mesh()
}
