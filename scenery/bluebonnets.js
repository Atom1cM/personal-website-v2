import { TAU } from '../route.js'
import { craft } from './craft.js'

const { cos, sin } = Math
const sides = [-1, 1]
const cobalt = [0x212269, 0x3034a4, 0x364ed0, 0x6388f7]
const azure = [0x1e2b76, 0x2b409f, 0x3061d7, 0x79a4ff]
const iris = [0x2c246e, 0x3939ac, 0x505cda, 0x8e9afa]

// The banner stands up behind a pair of curled wings. Its white signal
// changes to wine on older flowers near the bottom of the raceme.
function flower(g, p, inks, signal, light) {
  const [shadow, fold, blue, edge] = inks
  const stalk = p(0, 0, 0), throat = p(0, .06, 1.09)
  const notch = p(0, 1.36, .91), eye = p(0, 1, 1.17)
  const heart = p(0, .34, 1.3), chin = p(0, -.5, 1.48)
  const keel = p(0, -.08, 2.01), cleft = p(0, .11, 1.51)
  for (const s of sides) {
    const sun = light * (1 - .14 * s)
    const tip = p(.49 * s, 1.39, .89), rim = p(.83 * s, 1.04, 1.01)
    const cheek = p(.87 * s, .62, 1.16), heel = p(.49 * s, .13, 1.08)
    if (signal) {
      const spot = p(.33 * s, .81, 1.23), lip = p(.245 * s, .54, 1.31)
      g.face(edge, [notch, tip, rim, eye], sun * 1.24, sun * .96)
      g.face(blue, [eye, rim, cheek, spot], sun * 1.15, sun)
      g.face(blue, [spot, cheek, heel, lip], sun, sun * .66)
      g.face(fold, [lip, heel, throat, heart], sun, sun * .74)
      g.face(signal, [eye, spot, lip, heart], sun * 1.28, sun)
    } else {
      g.face(blue, [notch, tip, rim, cheek, heel, throat], sun * 1.22, sun * .81)
    }

    const elbow = p(.92 * s, .23, 1.22), crest = p(.57 * s, .29, 1.66)
    const curl = p(.32 * s, .14, 1.98), side = p(.81 * s, -.22, 1.64)
    const hem = p(.43 * s, -.42, 1.81)
    g.face(shadow, [stalk, throat, heel, elbow, side, chin], .67 * sun, sun)
    g.face(fold, [throat, heel, elbow, crest, cleft], sun * .65, sun)
    g.face(blue, [elbow, crest, curl, side], 1.19 * sun, sun)
    g.face(edge, [cleft, crest, curl], sun * 1.27, sun)
    g.face(blue, [cleft, curl, keel], sun * .74, sun)
    g.face(fold, [side, curl, keel, hem], sun * 1.12, sun * .82)
    g.face(shadow, [chin, hem, keel], sun * .69, sun)
    g.face(shadow, [side, hem, chin], sun, sun * .76)
  }
}

// Tightly folded buds form the silvery cap above the blue flowers.
function bud(g, p, ink) {
  const base = p(0, 0, 0), seam = p(0, .54, 1.04), point = p(0, 1, .84)
  const back = p(0, .64, .27)
  for (const s of sides) {
    const mid = p(s, .49, .7), tip = p(.7 * s, .85, .77)
    g.face(ink, [base, mid, seam], .47, 1.1)
    g.face(ink, [seam, mid, tip, point], .98 - .24 * s, 1.22 - .14 * s)
    g.face(ink, [base, mid, back], .41, .9)
    g.face(ink, [mid, tip, point, back], .72, .97)
  }
}

function spike(g, foot, elbow, from, top, bow, radius, rows, inks, phase) {
  const dx = top[0] - from[0], dy = top[1] - from[1], length = Math.hypot(dx, dy)
  const u = dy / length, v = dx / length
  const at = (t, x = 0, y = 0, z = 0) => [
    from[0] + t * dx + 4 * bow * t * (1 - t) + x * u + y * v,
    from[1] + t * dy + y * u - x * v, from[2] + z * .8
  ]
  g.rod(0x568346, foot, elbow, .009, .007, 5)
  g.rod(0x88a947, elbow, from, .007, .006, 5)
  g.rod(0x779b5d, from, at(.45), .006, .005, 5)
  g.rod(0x688878, at(.45), at(.89), .005, .003, 5)

  // Each flower projects outwards from the stalk. Stagger the five
  // positions around each turn so the side flowers show their keels.
  for (let i = 0; i < rows; i++) {
    const t = i / (rows - 1), spin = phase + i * 2.73
    for (let j = -2; j <= 2; j++) {
      const a = j * TAU / 5 + .5 * sin(spin) + .09 * cos(j + spin)
      const r = radius * (1 - .22 * t * t + .053 * cos(j * 2 + spin))
      const h = .082 + .577 * t + .023 * cos(a + spin)
      const lift = .19 * t - .07 + .075 * cos(spin + j)
      const p = (x, y, d) => at(h, r * (x * cos(a) + d * sin(a)),
        r * (y + d * lift), r * (d * cos(a) - x * sin(a)))
      const old = !i && cos(phase + 2 * j) < -.4
      const spot = old ? 0xd875a1 : t < .8 ? 0xfff9e9 : 0xd7eaff
      flower(g, p, t === 1 ? azure : inks, cos(a) > 0 && spot, .88 + .2 * cos(a) - .13 * sin(a))
    }
  }
  for (let i = 0; i < 10; i++) {
    const a = phase + i * 2.4, t = i / 9
    const reach = radius * (1.17 - .96 * t)
    const w = radius * (.53 - .24 * t)
    const p = (x, y, d) => at(.716 + t * .162,
      w * x * cos(a) + reach * d * sin(a), length * (.177 - .055 * t) * y,
      reach * d * cos(a) - w * x * sin(a))
    bud(g, p, i < 3 ? 0xa2bafa : i < 6 ? 0xe5f1ff : 0xfff9e3)
  }
}

// Both grasses and leaflets fold along a raised midrib. The bluebonnet
// leaflets are widest past the middle, just before the rounded shoulder.
function blade(g, start, tip, width, bend, ink, wide = false) {
  const dx = tip[0] - start[0], dy = tip[1] - start[1]
  const length = Math.hypot(dx, dy), u = -dy / length, v = dx / length
  const cut = wide ? [[.26, .52], [.59, .97], [.8, 1], [.94, .62]]
    : [[.21, .93], [.49, 1], [.77, .59]]
  let last, tone
  for (const [t, w] of cut) {
    const span = width * w, curve = 4 * t * (1 - t)
    const row = [-1, 0, 1].map(s => {
      const offset = bend * curve + s * span / 2
      return [start[0] + t * dx + u * offset, start[1] + t * dy + v * offset,
        start[2] + (tip[2] - start[2]) * t + span * (s ? s * (t - .38) * .27 : .21)]
    })
    const next = .64 + .8 * t
    for (const s of sides) {
      const k = 1 + s, light = 1 + s * (.31 * v - .24 * u)
      if (!last) g.face(ink, [row[k], row[1], start], next * light, .41)
      else g.face(ink, [last[k], last[1], row[1], row[k]], light * tone, light * next)
      if (t === cut.at(-1)[0]) g.face(ink, [row[k], row[1], tip], light * next, 1.57)
    }
    if (wide && last && t < .9) {
      const vein = row[1].map((n, i) => n + .085 * (row[0][i] - n))
      vein[2] += .0007
      g.face(ink, [last[1], row[1], vein], next * 1.78, next * 1.37)
    }
    last = row
    tone = next
  }
}

function fan(g, foot, center, radius, tilt, ink) {
  g.rod(0x88a857, foot, center, .005, .0035, 5)
  for (let i = -2; i <= 2; i++) {
    const a = tilt + .92 * i + .12 * sin(4 * i + 7 * tilt)
    const length = radius * (1 - .073 * Math.abs(i) + .077 * sin(4 * i + tilt))
    const tip = [center[0] + length * sin(a), center[1] + length * cos(a),
      center[2] - .021 * cos(a) + .006 * sin(i * 3.7)]
    blade(g, center, tip, radius * .31, .094 * length * sin(tilt - i), ink, true)
  }
}

export function create(name) {
  if (name !== 'bluebonnets') return
  const g = craft()
  // The planting sweeps into the picture from the lower left. Keep the
  // tips and most of the palmate fans inside the narrowest phone crop.
  for (const [x, y, width, bend, ink] of [
    [-.5, .294, .047, .019, 0x558948], [-.455, .409, .025, -.025, 0x91a84b],
    [-.385, .265, .062, .019, 0x205945], [-.32, .344, .038, -.036, 0x26684d],
    [-.236, .464, .017, -.024, 0x84a94d], [-.179, .277, .069, .028, 0x2c734e],
    [-.077, .357, .051, .039, 0x345f36], [-.013, .445, .014, .035, 0xa6b84a],
    [.039, .277, .079, -.019, 0x246446], [.158, .392, .023, .027, 0x6a953e],
    [.203, .327, .05, .014, 0x215e4a], [.316, .239, .032, .04, 0x578f45],
    [.409, .296, .014, .064, 0xa4ae3c], [.428, .16, .062, .043, 0x296852],
    [.5, .062, .048, .036, 0x5f8c49]
  ]) blade(g, [x * .58 - .07, 0, -.059], [x, y, -.051], width, bend, ink)
  blade(g, [-.178, 0, -.041], [-.48, .217, -.026], .101, -.021, 0x21543f)
  blade(g, [-.32, 0, -.032], [-.133, .207, -.024], .102, -.001, 0x236848)
  blade(g, [-.195, 0, -.025], [.129, .15, -.017], .097, .043, 0x225842)
  blade(g, [.056, 0, -.028], [.366, .153, -.02], .098, .049, 0x245d47)

  spike(g, [-.17, .01, -.02], [-.231, .213, -.016], [-.271, .321, -.012],
    [-.335, .567], .008, .033, 4, iris, .2)
  spike(g, [-.06, .01, -.03], [.003, .2, -.025], [.037, .337, -.021],
    [.11, .627], .012, .035, 4, azure, 2.2)
  spike(g, [-.154, .01, -.01], [-.132, .219, -.006], [-.123, .408, -.002],
    [-.157, .76], .01, .043, 5, cobalt, 1.1)
  spike(g, [.009, .01, -.01], [.097, .147, .005], [.153, .233, .014],
    [.313, .443], .01, .032, 4, cobalt, 4)

  fan(g, [-.235, .037, -.01], [-.358, .147, .012], .156, .08, 0x267453)
  fan(g, [-.131, .021, -.006], [-.174, .251, .022], .137, -.11, 0x659840)
  fan(g, [-.092, .034, -.02], [.059, .184, .015], .14, .17, 0x3f8957)
  fan(g, [.132, .013, .005], [.262, .119, .017], .155, .53, 0x286f54)
  fan(g, [-.265, .028, .018], [-.211, .109, .042], .159, -.04, 0x388462)
  fan(g, [.036, .017, .016], [.112, .079, .046], .148, -.03, 0x76a94c)
  for (const [foot, x, y, width, bend, ink] of [
    [-.283, -.5, .18, .067, -.033, 0x347856], [-.249, -.465, .062, .055, -.042, 0x26624c],
    [-.2, -.084, .198, .033, -.024, 0x8eaf47], [-.116, -.252, .091, .052, -.031, 0x225c43],
    [-.047, -.048, .208, .033, -.029, 0x65994d], [-.012, .074, .176, .041, .012, 0x3a7851],
    [.092, -.055, .091, .048, -.028, 0x275747], [.115, .35, .076, .05, .034, 0x407c4a],
    [.18, .473, .024, .044, .028, 0x1d5243]
  ]) blade(g, [foot, 0, .056], [x, y, .05], width, bend, ink)
  return g.mesh(false)
}
