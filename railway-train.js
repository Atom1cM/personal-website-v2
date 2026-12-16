import { Group } from 'three'
import { metalwork } from './railway-geometry.js'
import { TAU } from './route.js'

const coal = 0x152028, tar = 0x202c2c, fir = 0x0c3930, jade = 0x167653
const brass = 0xe7a13a, gold = 0xffcf68, glint = 0xffeca8
const ruby = 0xc73822, oxide = 0x70241e, cherry = 0xe54f2a
const rim = 0x8b755b, steel = 0x9d8d79

function engine() {
  const { box, face, panel, bar, turn, mesh } = metalwork()
  // Riveted smokebox, lacquered cylindrical boiler and graduated bands.
  turn('x', 0, .841, 0, [
    [-1.547, 0], [-1.547, .326, tar], [-1.526, .356, gold], [-1.50, .37, brass],
    [-1.47, .38, tar], [-1.06, .38, 0x203d39], [-1.045, .388, gold],
    [-1.012, .388, brass], [-.996, .373, 0x933a1d], [.922, .373, jade], [.922, 0, fir]
  ], 24)
  for (const x of [-.76, -.22, .32, .774]) {
    turn('x', x, .841, 0, [
      [-.035, .375], [-.027, .388, 0x8d501b], [-.012, .388, glint], [.025, .388, brass], [.04, .374, 0x884522]
    ], 20)
  }
  turn('x', -1.55, .841, 0, [
    [-.086, 0], [-.086, .047, glint], [-.074, .083, cherry], [-.056, .099, gold],
    [-.053, .102, brass], [-.035, .126, tar], [-.034, .224, 0x23352e], [-.019, .255, 0x101d22],
    [-.01, .267, 0x976d36], [-.01, .289, glint], [.009, .299, coal]
  ], 24)
  for (let i = 0; i < 12; i++) {
    const a = i * TAU / 12
    turn('x', -1.55, .841 + .31 * Math.sin(a), .31 * Math.cos(a), [[-.015, 0], [-.015, .016, gold], [.012, .016, brass]], 6)
  }

  // Raised lamp, brass-rimmed stack, sand and steam domes, bell and whistle.
  box(tar, -1.559, -1.389, 1.131, 1.258, -.088, .088)
  turn('x', -1.512, 1.284, 0, [
    [-.124, 0], [-.124, .085, 0xfffee0], [-.101, .102, glint], [-.112, .119, gold],
    [-.103, .131, brass], [.017, .131, 0x8f4b20], [.074, .088, tar], [.078, 0, coal]
  ], 16)
  turn('y', -1.206, 0, 0, [
    [1.156, .195], [1.24, .19, 0x9c4821], [1.266, .166, gold], [1.28, .117, brass],
    [1.471, .108, 0x1b3e39], [1.48, .125, brass], [1.516, .129, gold],
    [1.592, .191, 0x133935], [1.621, .188, coal], [1.63, .208, brass],
    [1.676, .205, gold], [1.676, .154, glint], [1.605, .154, coal], [1.605, 0, coal]
  ])
  for (const [x, r, y] of [[-.645, .124, 1.43], [.306, .172, 1.508]]) {
    turn('y', x, 0, 0, [
      [1.13, r + .047], [1.232, r + .048, fir], [1.251, r + .022, brass], [1.279, r, gold],
      [y - .056, r, jade], [y - .035, r * .96, jade], [y, r * .71, 0x448369],
      [y + .012, r * .71, gold], [y + .018, 0, brass]
    ])
  }
  turn('y', -.187, 0, 0, [
    [1.272, 0], [1.272, .106, 0x873a22], [1.297, .108, gold], [1.325, .07, brass],
    [1.407, .056, gold], [1.443, 0, brass]
  ], 12)
  for (const s of [-1, 1]) {
    bar(brass, -.316, 1.212, -.316, 1.404, .029, .031 * s)
    bar(gold, -.316, 1.404, -.186, 1.442, .025, .031 * s)
    bar(brass, -.186, 1.442, -.088, 1.389, .025, .031 * s)
    bar(brass, -.088, 1.389, -.088, 1.21, .027, .031 * s)
  }
  turn('y', .608, 0, .078, [[1.16, .027], [1.427, .027, brass], [1.43, .045, gold], [1.496, .045, brass], [1.501, 0, gold]], 10)

  // Cab with a clerestory roof. Folded cream and amber panes catch the sun.
  box(fir, .796, 1.698, .338, 1.406, -.432, .432)
  box(0xe3a348, .782, 1.708, .816, 1.40, -.443, .443)
  box(ruby, .755, 1.741, .783, .84, -.462, .462)
  box(tar, .728, 1.761, 1.39, 1.449, -.502, .502)
  box(gold, .694, 1.782, 1.424, 1.461, -.532, .532)
  box(0x972926, .687, 1.79, 1.457, 1.515, -.525, .525)
  box(0x254840, .715, 1.767, 1.509, 1.553, -.47, .47)
  box(0x346b54, .781, 1.711, 1.547, 1.577, -.33, .33)
  for (const s of [-1, 1]) {
    for (const x of [.863, 1.25]) {
      panel(oxide, x, x + .331, .873, 1.353, s * .448)
      panel(0xffeb96, x + .022, x + .31, .902, 1.335, s * .449, 1.45, .53)
      panel(0x874826, x + .036, x + .076, .904, 1.33, s * .451)
      panel(0x895024, x + .015, x + .313, 1.229, 1.249, s * .452)
      face(0xfff4b4, [[x + .097, .91, s * .453], [x + .247, .91, s * .453],
        [x + .29, 1.21, s * .453], [x + .21, 1.21, s * .453]], 1.1, .82)
    }
    panel(gold, .917, 1.555, .553, .73, s * .438)
    panel(jade, .938, 1.534, .573, .71, s * .44)
    face(gold, [[1.143, .64, .442 * s], [1.23, .592, .442 * s], [1.317, .64, .442 * s], [1.23, .688, .442 * s]])
    for (const x of [1.608, 1.718]) bar(gold, x, .099, x, 1.284, .021, .464 * s)
    for (let j = 0; j < 4; j++) panel(brass, 1.546, 1.764, .13 + .082 * j, .155 + .082 * j, s * .475)
  }
  const pane = (ink, x, y, h, a, b) => face(ink, [[x, y, a], [x, y, b], [x, h, b], [x, h, a]], 1, .74)
  for (const z of [-.349, .093]) {
    pane(tar, .776, 1.004, 1.355, z, z + .256)
    pane(0x38837a, .773, 1.044, 1.326, z + .023, z + .228)
  }

  // Footplate, side piping and handrails.
  box(coal, -1.497, 1.684, .22, .435, -.266, .266)
  box(fir, -1.513, 1.756, .432, .558, -.402, .402)
  box(ruby, -1.56, 1.764, .481, .531, -.421, .421)
  box(gold, -1.54, 1.759, .533, .557, -.425, .425)
  for (const s of [-1, 1]) {
    const z = s * .406
    for (const x of [-1.279, -.945, -.42, .123, .671]) {
      box(brass, x - .013, x + .013, .822, .904, s * .393 - .043, s * .393 + .043)
    }
    bar(0x653620, -1.375, .875, .794, .875, .043, s * .432)
    bar(gold, -1.39, .898, .812, .898, .023, s * .437)
    bar(brass, -1.182, .658, .552, .671, .031, z)
    bar(brass, .55, .668, .674, .56, .04, z)
    for (const x of [-.419, .142, .703]) {
      bar(cherry, x - .236, .44, x - .131, .537, .042, .439 * s)
      bar(cherry, x - .144, .533, x + .134, .533, .043, .439 * s)
      bar(cherry, x + .13, .537, x + .233, .442, .042, .439 * s)
    }
    // Piston cylinders sit just ahead of the driving axles.
    turn('x', -1.09, .265, s * .404, [
      [-.188, 0], [-.188, .139, tar], [-.164, .142, gold], [-.135, .139, brass],
      [.063, .136, 0x36604d], [.092, .146, brass], [.112, .145, gold], [.116, 0, tar]
    ], 12)
  }
  // Split crimson cowcatcher and brass-buffered front sill.
  box(0x872224, -1.721, -1.458, .309, .482, -.491, .491)
  box(cherry, -1.749, -1.715, .324, .475, -.505, .505)
  box(gold, -1.754, -1.527, .474, .506, -.505, .505)
  for (const s of [-1, 1]) {
    turn('x', -1.771, .392, .37 * s, [[-.041, 0], [-.041, .067, gold], [.031, .067, brass]], 10)
    for (let j = 0; j < 6; j++) {
      const top = (j + .15) * .07 * s, low = (j + .15) * .088 * s
      const x = -2.139 + Math.abs(low) * .5
      face(cherry, [[x, .1, low], [x + .029, .1, low + .058 * s],
        [-1.682, .34, top + .04 * s], [-1.697, .34, top]], .72, 1.44)
      face(brass, [[x - .003, .1, low], [x + .004, .1, low + .014 * s],
        [-1.704, .34, top + .01 * s], [-1.71, .34, top]], .81, 1.26)
    }
    face(oxide, [[-2.139, .044, 0], [-1.868, .044, .543 * s], [-1.868, .108, .543 * s], [-2.139, .108, 0]], .69, 1.99)
    face(cherry, [[-2.139, .1, 0], [-1.868, .1, .543 * s], [-1.583, .1, .448 * s], [-1.79, .1, 0]])
  }
  box(tar, -1.814, -1.674, .275, .405, -.092, .092)
  return mesh()
}

function driver() {
  const { turn, bar, mesh } = metalwork()
  // The tyre and rim enclose real open spokes. The crank is eccentric to
  // the hub, so each pin describes a circle as the wheel rolls.
  turn('z', 0, 0, 0, [
    [-.04, .201], [-.04, .252, tar], [.009, .252, coal], [.026, .245, steel],
    [.03, .226, tar], [.037, .211, cherry], [.041, .19, ruby], [-.038, .19, 0x59171e]
  ], 24, true)
  for (let i = 0; i < 12; i++) {
    const a = TAU * i / 12
    const x = Math.cos(a), y = Math.sin(a)
    bar(ruby, .04 * x, .04 * y, .197 * x, .197 * y, .031, .025, .036)
    bar(gold, .07 * x, .07 * y, .184 * x, .184 * y, .005, .027, 0)
  }
  turn('z', 0, 0, 0, [[-.041, 0], [-.041, .067, tar], [.043, .067, brass], [.049, .052, gold], [.05, 0, oxide]], 12, true)
  bar(ruby, 0, 0, .126, 0, .065, .05, .018)
  return mesh(false)
}

function wheels(g, xs, r) {
  for (const x of xs) {
    for (const s of [-1, 1]) {
      g.turn('z', x, r, .343 * s, [
        [-.033 * s, 0], [-.033 * s, r, tar], [.02 * s, r, coal], [.031 * s, r * .85, rim],
        [.034 * s, r * .68, tar], [.037 * s, r * .32, 0x433b35], [.038 * s, 0, brass]
      ], 12)
    }
  }
}

function tender() {
  const g = metalwork()
  const { box, panel, face, mesh } = g
  wheels(g, [1.977, 2.225, 2.734, 2.982], .12)
  box(coal, 1.664, 3.33, .184, .262, -.167, .167)
  box(tar, 1.842, 3.135, .217, .34, -.39, .39)
  box(fir, 1.887, 3.096, .316, .91, -.412, .412)
  box(ruby, 1.851, 3.125, .845, .907, -.452, .452)
  box(gold, 1.85, 3.127, .903, .926, -.459, .459)
  for (let j = 0; j < 13; j++) {
    const x = 1.98 + j * .075, y = .93 + .039 * Math.sin(j * 7.16) + .052 * Math.sin(j * 1.76)
    const height = y + .181 * Math.sin((j + .47) * Math.PI / 13)
    for (const side of [-1, 1]) {
      const z = (j % 2 ? .228 : .284) * side
      face(coal, [[x - .12, .901, z], [x + .128, .901, z], [x + .054, height - .023, z], [x, height, z]], .46, 1.74)
      face(0x4b4337, [[x, height, z], [x + .054, height - .023, z], [x + .126, height, 0], [x + .023, height + .02, 0]])
    }
  }
  for (const s of [-1, 1]) {
    panel(gold, 1.978, 3.011, .424, .753, s * .414)
    panel(0x176446, 2.005, 2.985, .445, .733, s * .419, .54, 1.16)
    panel(brass, 1.899, 3.072, .357, .384, s * .416)
    panel(brass, 1.899, 3.072, .794, .817, s * .416)
    const z = s * .424
    // Gilded silhouette of the mountain range on the coal tender.
    face(gold, [[2.173, .5, z], [2.434, .692, z], [2.645, .5, z]])
    face(gold, [[2.45, .5, z], [2.617, .639, z], [2.794, .5, z]])
    face(fir, [[2.238, .5, z + .002 * s], [2.432, .638, z + .002 * s], [2.55, .5, z + .002 * s]])
  }
  return mesh()
}

export function locomotive() {
  const unit = new Group()
  unit.add(engine())
  const running = metalwork()
  wheels(running, [-1.383, -1.041, 1.334], .157)
  const wheel = driver()
  const farRim = { ...wheel.style, color: { r: .32, g: .39, b: .44 } }
  const axles = []
  const centres = [-.419, .142, .703]
  for (const x of centres) {
    const part = new Group()
    part.position.set(x, .252, 0)
    for (const side of [-1, 1]) {
      const rim = new Group()
      rim.geometry = wheel.geometry
      rim.style = side > 0 ? wheel.style : farRim
      rim.position.z = .345 * side
      rim.scale.z = side
      part.add(rim)
    }
    unit.add(part)
    axles.push(part)
  }
  const link = metalwork(), crank = metalwork(), slider = metalwork()
  for (const s of [-1, 1]) {
    link.bar(0x85553c, centres[0], -.013, centres[2], -.013, .065, s * .411)
    link.bar(0xffd17e, centres[0], .012, centres[2], .012, .029, s * .426)
    for (const x of centres) {
      link.turn('z', x, 0, s * .422, [[-.032 * s, .047], [.014 * s, .047, brass], [.022 * s, .034, glint], [.028 * s, 0, coal]], 10)
    }
    crank.bar(0x85563b, -.915, -.013, 0, -.013, .076, s * .458)
    crank.bar(0xf5e0b1, -.915, .007, 0, .007, .048, s * .467)
    crank.turn('z', 0, 0, s * .463, [[0, .065], [.016 * s, .065, rim], [.021 * s, .049, gold], [.023 * s, 0, tar]], 12)
    // Keep the rod inside the cylinder through the full piston stroke.
    slider.bar(steel, -.36, 0, 0, 0, .047, s * .465)
    slider.turn('z', 0, 0, s * .477, [[-.024 * s, .046], [.017 * s, .046, brass], [.024 * s, 0, gold]], 10)
  }
  const rod = link.mesh(false), arm = crank.mesh(false), crosshead = slider.mesh(false)
  unit.add(running.mesh(false), rod, arm, crosshead)
  function roll(distance) {
    const angle = distance / .252 + .66
    const dx = Math.cos(angle) * .126, dy = Math.sin(angle) * .126
    for (const axle of axles) axle.rotation.z = angle
    rod.position.set(dx, .252 + dy, 0)
    arm.position.set(centres[1] + dx, .252 + dy, 0)
    arm.rotation.z = Math.asin(dy / .915)
    crosshead.position.set(arm.position.x - Math.sqrt(.915 ** 2 - dy ** 2), .252, 0)
  }
  return { unit, tender: tender(), roll }
}

export const coachLength = 3.28
export function coach(index, tail = false) {
  const g = metalwork()
  const { box, panel, face, mesh } = g
  const end = coachLength - .218
  wheels(g, [.304, .622, end - .625, end - .309], .133)
  box(coal, -.174, end + .096, .184, .283, -.192, .192)
  // Bellows and steps join the coach ends below the separate roof eaves.
  if (index) {
    box(tar, -.227, .03, .292, 1.064, -.253, .253)
    box(0x504236, -.142, -.097, .29, 1.049, -.274, .274)
  }
  box(tar, .013, end - .018, .218, .334, -.381, .381)
  box(0x252b2a, .81, end - .78, .092, .243, -.248, .248)
  box(oxide, .008, end, .298, 1.157, -.4, .4)
  box(0xc54525, .009, end, .343, .621, -.406, .406)
  box(0xf3c47f, .021, end - .027, .601, 1.089, -.411, .411)
  box(gold, -.008, end + .003, .56, .592, -.429, .429)
  box(brass, -.01, end + .003, .303, .327, -.425, .425)
  box(0x203832, -.049, end + .058, 1.074, 1.23, -.463, .463)
  box(0x346351, -.021, end + .024, 1.219, 1.263, -.404, .404)
  box(gold, -.036, end + .034, 1.103, 1.127, -.469, .469)
  box(0x163932, .085, end - .077, 1.26, 1.325, -.254, .254)
  box(0x3b665b, .051, end - .044, 1.319, 1.37, -.299, .299)
  for (const side of [-1, 1]) {
    panel(oxide, .032, .263, .361, 1.076, side * .414)
    panel(0x21504b, .08, .218, .683, 1, side * .417)
    panel(gold, .236, .256, .384, 1.063, side * .418)
    for (let i = 0; i < 8; i++) {
      const x = .307 + i * .341
      const lit = (i + 3 * index) % 5 !== 2 && (i + index) % 7 !== 0
      const z = side * .418
      panel(0xffedb1, x, x + .314, .639, 1.036, z)
      panel(oxide, x + .002, x + .305, .653, 1.039, z + .002 * side)
      panel(lit ? 0xffc463 : 0x20534d, x + .024, x + .281, .674, 1.017, z + .004 * side, 1.31, .74)
      const q = z + .007 * side
      face(lit ? 0xffedab : 0x578775, [[x + .026, .682, q], [x + .223, .682, q],
        [x + .244, .992, q], [x + .084, .992, q]], 1.18, .79)
      panel(0x804329, x + .01, x + .293, .941, .963, z + .009 * side)
      panel(0x822823, x + .019, x + .312, .388, .519, .408 * side)
      panel(0xc4442a, x + .038, x + .293, .404, .499, .41 * side, .79, 1.14)
      panel(i % 3 === index % 3 ? brass : rim, x - .018, x + .197, 1.269, 1.303, side * .257)
    }
    if (tail) {
      const z = .332 * side
      turnEndLight(z)
      box(brass, end - .067, end - .047, .33, 1.07, z - .102, z + .102)
    }
  }
  function turnEndLight(z) {
    g.turn('x', end, .495, z, [[-.02, .065], [.061, .065, brass], [.068, .046, gold], [.074, 0, cherry]], 10)
  }
  return mesh()
}
