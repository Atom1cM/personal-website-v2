import { Color, Group, SRGBColorSpace } from 'three'
import { craft } from './craft.js'

// The harbour has its own night palette. Light comes from the crescent on
// the left, with little pools of warm light reflected from the city and Gate.
const brass = 0xf5af51, honey = 0xffd77f, cream = 0xffedb7
const panes = [brass, 0xe9a157, honey, 0xffcb78, cream, 0x98c9d8]

function dice(seed) {
  return () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
    return seed / 4294967296
  }
}

function pacific() {
  const g = craft()
  const xs = [-35, -14, -8, -5, -3, -2, -1.5, -1, -.7, -.4, -.15, .1, .4, .8, 1.2, 1.7, 2.4, 3.5, 5, 7, 10, 16, 35]
  const zs = [-10, -9, -7, -5, -3, -1.5, -.5, 0, .4, .8, 1.2, 1.6, 2, 2.6, 3.2, 3.9]
  for (let j = 1; j < zs.length; j++) for (let i = 1; i < xs.length; i++) {
    const a = xs[i - 1], b = xs[i], c = zs[j - 1], d = zs[j]
    g.face(0x102945, [[a, 0, c], [b, 0, c], [b, 0, d], [a, 0, d]])
  }

  // Bake a continuous wash across the folds, from a violet horizon through
  // the moon's turquoise path to deep ink at the foot of the bluff.
  const water = g.mesh(false)
  const { position, color } = water.geometry.attributes
  const tint = new Color()
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i), z = position.getZ(i)
    const east = .5 + .5 * Math.tanh((x - 1.7) / 1.2)
    const channel = (.5 + .5 * Math.tanh(1.1 - z)) * Math.exp(-((z + 1.25) ** 2) / 46) * (1 - .59 * east)
    const horizon = Math.exp(-((z + 10) ** 2) / 5)
    const moon = Math.exp(-(((x + .32 - z * .33) / (1.08 - .12 * z)) ** 2 + ((z + .45) / 1.7) ** 2))
    tint.setRGB((10 + 21 * east + 29 * horizon + 8 * channel + 26 * moon) / 255,
      (35 + 13 * east + 32 * horizon + 46 * channel + 40 * moon) / 255,
      (64 + 24 * east + 42 * horizon + 42 * channel + 32 * moon) / 255, SRGBColorSpace)
    color.setXYZ(i, tint.r, tint.g, tint.b)
  }
  return water
}

// Broken strokes lie along the water. The depth of each brush mark grows
// with distance to keep a slender, legible edge at grazing angles.
function ripple(g, ink, x, z, width, depth, y, light = 1) {
  g.face(ink, [[x - width * .55, y, z - depth * .22], [x + width * .29, y, z - depth * .5],
    [x + width * .51, y, z + depth * .23], [x - width * .24, y, z + depth * .5]], light, light * .76)
}

function reflections(g) {
  const random = dice(419)
  const pick = list => list[Math.floor(random() * list.length)]
  const blue = [0x416586, 0x406582, 0x11334f, 0x10294c, 0x2d6581, 0x6394a6]
  for (let i = 0; i < 560; i++) {
    const z = 2.85 - 11.8 * random() ** 1.75
    const k = (4.7 - z) / 4.7
    const x = 1.2 + (random() - .5) * 9.2 * k
    ripple(g, pick(blue), x, z, (.018 + random() ** 2 * .23) * k, (.012 + random() * .034) * k * k, .0015, .32 + random() * .59)
  }
  const silver = [0x7bc9cb, 0x5598ae, 0x428aa2, 0x90d3d5, 0xbde2d6]
  for (let i = 0; i < 210; i++) {
    const z = 1.8 - 5.3 * random() ** 1.5
    const k = (4.7 - z) / 4.7
    const shift = random() + random() - 1
    const x = -.29 + z * .32 + shift * .45 * k
    ripple(g, pick(silver), x, z, (.023 + random() * .142) * k, (.026 + random() * .04) * k * k, .0023, .97 - .45 * Math.abs(shift))
  }

  // Short, interrupted columns of window light, narrowing as they meet
  // their source. Leave a deep blue shadow under the headland.
  const amber = [0xc08b59, 0xcea35c, 0xf3c36e, 0xeda14c, 0xf6dd97]
  function trail(x, z, reach, spread, inks, strength, count, y = .003) {
    for (let i = 0; i < count; i++) {
      const p = (i + random()) / count
      const t = p * reach
      const u = x + (1.19 - x) * t + (random() + random() - 1) * spread * (.48 + p)
      const v = z + (4.5 - z) * t
      const k = (4.7 - v) / 4.7
      const light = (.48 + random() * .62) * (1 - .73 * p) * strength
      ripple(g, pick(inks), u, v, (.03 + random() * .085) * k, (.024 + random() * .05) * k * k, y, light)
    }
  }
  for (let i = 0; i < 25; i++) {
    const x = .44 + i * .42 + random() * .19
    if (x > 1.42 && x < 4.23) continue
    trail(x, -6.32, .19 + random() * .35, .18, i % 4 ? amber : silver, .52 + random() * .59, 20)
  }
  for (const x of [1.76, 2.31, 2.51, 3.23, 3.81]) trail(x, -3.84, .19, .095, amber, .49, 9)
  for (let i = -3; i < 11; i++) {
    const z = -.39 * i
    trail(-z * .87 / 2.15, z, .3, .105, amber, .79, 16)
  }

  // Two rust-red feet mirrored under each pier. Fragments of warm lamp
  // light break up the long dark strokes at the base of the towers.
  const vermilion = [0xc26749, 0xe57849, 0xffc473, 0xd4664b, 0x984448]
  for (const [x, z] of [[0, 0], [.87, -2.15]]) {
    for (let i = 0; i < 17; i++) {
      const t = .145 * i / 17
      const u = x + (1.17 - x) * t, v = z + (4.5 - z) * t
      ripple(g, i % 3 ? 0x16283f : 0x562f41, u, v, .24 + random() * .084, .058, .0035, 1 - t)
    }
    for (const d of [-.076, .076]) trail(x + d, z, .24, .093, vermilion, 1.47, 43, .004)
  }
}

// Put the glazing on the actual two sides of a corner, so the widths of
// the panes and the reveals change together as the camera crosses the bay.
function office(g, random, x, z, width, height, ink, roof) {
  const distant = roof === 'distant'
  const seam = width * (.34 - random() * .32)
  const depth = width * (.39 + random() * .18)
  const plan = [[x - width / 2, z], [x - seam, z + depth], [x + width / 2, z], [x + seam, z - depth]]
  const rows = Math.max(2, Math.round(height / (distant ? .125 : .084)))
  const pitch = height / rows
  for (let i = 0; i < 4; i++) {
    const [ax, az] = plan[i], [bx, bz] = plan[(i + 1) % 4]
    const at = (t, y, lift) => [ax + (bx - ax) * t, y, az + (bz - az) * t + lift]
    function panel(paint, a, b, low, high, lift, dim, bright = dim) {
      g.face(paint, [at(a, low, lift), at(b, low, lift), at(b, high, lift), at(a, high, lift)], dim, bright)
    }
    const shade = [1.64, .74, .52, .87][i]
    panel(ink, 0, 1, -.01, height, 0, .39 * shade, 1.16 * shade)
    if (i > 1) continue
    panel(0x7195b7, 0, 1, height - .015, height, .002, .44 * shade, .75 * shade)
    if (!distant) panel(0x6e93b3, 0, .045, 0, height - .015, .003, .11, .8 * shade)
    const count = Math.max(1, Math.round((bx - ax) / (distant ? .095 : .072)))
    for (let row = 0; row < rows; row++) for (let col = 0; col < count; col++) {
      const chance = random()
      if (chance > (distant ? .17 : .47)) continue
      const a = (col + .28) / count, b = (col + .77) / count
      const y = (row + .29) * pitch, h = y + .37 * pitch
      if (chance < (distant ? .09 : .16)) {
        const light = panes[Math.floor(random() * panes.length)]
        const dim = distant ? .38 : .76 + .4 * random()
        if (!distant) {
          const frame = (u, v) => [at(a - u, y - v, .004), at(b + u, y - v, .004),
            at(b + u, h + v, .004), at(a - u, h + v, .004)]
          const rim = frame(.135 / count, .012), inner = frame(0, 0)
          for (let k = 0; k < 4; k++) {
            const n = (k + 1) % 4
            g.face(0xb78060, [rim[k], rim[n], inner[n], inner[k]], .13 * dim, .82 * dim)
          }
        }
        panel(light, a, b, y, h, .004, .71 * dim, 1.25 * dim)
      } else panel(0x121f40, a, b, y, h, .004, .64 * shade, 1.22 * shade)
    }
  }
  g.face(0x516080, plan.map(([u, v]) => [u, height, v]))
  if (roof === 'steps') {
    // A small Art Deco lantern above two setbacks.
    for (let i = 0; i < 3; i++) {
      const w = width * (.307 - i * .096), y = height + i * .051
      g.box(0x3e4b73, x - w, x + w, y - .004, y + .051, z - w, z + w)
      g.panel(i === 2 ? honey : 0x7394ad, x - w, x + w, y + .025, y + .045, z + w + .003, .53, 1.17)
    }
    g.rod(0x7a9db3, [x, height + .144, z], [x, height + .216, z], .009, .004, 5)
  } else if (roof === 'fins') {
    for (let i = -2; i <= 2; i++) {
      const u = x + i * .046, h = height + .081 - .021 * Math.abs(i)
      g.box(0x4d6c89, u - .018, u + .018, height - .006, h, z - .053, z + .053)
      g.panel(0xb0c6cd, u - .018, u - .009, height, h, z + .056)
    }
  } else if (!distant && random() < .46) {
    const r = width * .145
    g.box(ink, x - r, x + r, height - .008, height + .038, z - r, z + r)
  }
}

function transamerica(g) {
  const x = 2.02, z = -7.56, peak = 1.375
  const r = y => .23 * (1 - y / peak)
  const tip = [x, peak, z]
  for (const s of [-1, 1]) {
    const side = [x + s * r(0), 0, z]
    g.face(0x202b50, [[x, 0, z - r(0)], side, tip], .44, .98)
    g.face(s < 0 ? 0x6484a0 : 0x27375c, [side, [x, 0, z + r(0)], tip], .48, 1.42)
    const at = (t, y) => [x + s * r(y) * t, y, z + r(y) * (1 - t) + .004]
    for (let i = 3; i < 13; i++) {
      const y = .062 * i
      const lit = (i + s) % 5 === 0
      g.face(lit ? honey : 0x112341, [at(.12, y), at(.81, y), at(.81, y + .025), at(.12, y + .025)], lit ? .67 : .66, 1.1)
    }
    // The elevator shafts step out from the sloping sides of the pyramid.
    const u = x + s * .109
    g.box(s < 0 ? 0x425f80 : 0x293553, u - .027, u + .027, .49, .825, z - .034, z + .043)
  }
  g.box(0x485f7b, x - .151, x + .151, .788, .838, z - .063, z + .103)
  g.beam(0x92bdd1, [x - r(.83), .83, z], tip, .009, .009)
  g.rod(0xaeccdc, [x, 1.235, z + .024], [x, peak + .018, z], .006, .003, 5)
}

function salesforce(g) {
  const x = 2.82, z = -8.04
  const point = (i, y, r) => [x + r * Math.sin(i * Math.PI / 6), y, z + r * Math.cos(i * Math.PI / 6)]
  const profile = [[0, .211], [.6, .209], [1.1, .194], [1.31, .167], [1.41, .133], [1.463, .085], [1.479, .052]]
  const blues = [0x172748, 0x304565, 0x537895, 0x395a7c, 0x25416b, 0x1c2a52, 0x203555, 0x192744]
  for (let j = 1; j < profile.length; j++) {
    const [y, r] = profile[j - 1], [h, top] = profile[j]
    for (let i = -6; i < 6; i++) {
      const ink = blues[i + 4] || 0x1a2849
      g.face(ink, [point(i, y, r), point(i + 1, y, r), point(i + 1, h, top), point(i, h, top)], .54 + y * .5, .54 + h * .5)
      if (i < -3 || i > 2) continue
      const radius = v => r + (top - r) * (v - y) / (h - y) + .002
      for (let f = y + .04; f < h; f += .07) {
        const lit = i >= -2 && i < 2 && (Math.floor(f * 14) + i * 3) % 7 === 0
        const low = f - (lit || j >= 5 ? .024 : .008)
        const paint = j >= 5 ? 0x98c4d6 : lit ? honey : 0x1b3250
        g.face(paint, [point(i, low, radius(low)), point(i + 1, low, radius(low)),
          point(i + 1, f, radius(f)), point(i, f, radius(f))], .76, 1.14)
      }
    }
  }
  g.face(0x98c6de, Array.from({ length: 12 }, (_, i) => point(i, 1.479, .052)))
}

// 181 Fremont's angled crown and diagonal silver braces.
function fremont(g) {
  const x = 5.26, z = -7.89
  const a = [x - .167, 1.13, z], b = [x + .035, 1.275, z + .122]
  const c = [x + .163, 1.124, z], d = [x, 1.19, z - .145]
  const outline = [a, b, c, d]
  for (let i = 0; i < outline.length; i++) {
    const p = outline[i], q = outline[(i + 1) % 4]
    g.face([0x3c6083, 0x1e2d54, 0x182440, 0x2c4563][i],
      [[p[0], 0, p[2]], [q[0], 0, q[2]], q, p], .39, 1.21)
    g.beam(0x789cb4, p, q, .016)
  }
  g.face(0x5a7495, [d, a, b])
  g.face(0x314869, [b, c, d])
  for (let i = 0; i < 4; i++) {
    const y = .115 + i * .25
    const p = [a[0], y, a[2] + .005], q = [b[0], y + .12, b[2] + .005]
    g.beam(0x698da8, p, q, .012)
    g.beam(0x557a9e, q, [a[0], y + .25, a[2] + .005], .01)
    g.beam(0x436289, q, [c[0], y, c[2] + .005], .012)
    g.beam(i % 2 ? honey : 0x8fc4d6, [a[0] + .045, y + .114, z + .035], [a[0] + .121, y + .114, z + .081], .021)
  }
  g.rod(0x8eb9cc, b, [b[0], 1.371, b[2]], .01, .003, 6)
}

function city(g) {
  const random = dice(1850)
  // Low headlands on either side of the strait, fading into the sky.
  let point = [-35, .14, -9.8]
  for (let i = 1; i <= 96; i++) {
    const x = -35 + 70 * i / 96
    const y = .1 + .05 * Math.sin(x * 1.49) + random() * .067
    const next = [x, y, -9.35 - random() * .48]
    g.face(0x445781, [[point[0], -.01, point[2]], [x, -.01, next[2]], next, point], .49, .94)
    point = next
  }

  // Layer the high-rises behind smaller buildings at the water's edge.
  for (let i = 3; i < 41; i++) {
    const x = -.73 + .386 * i
    office(g, random, x, -9.04 + random() * .28, .28 + random() * .27,
      .21 + random() * (x < 1.7 ? .18 : .5), 0x46517c, 'distant')
  }
  const glass = [0x273b60, 0x395677, 0x2c4165, 0x3c476e, 0x274967]
  const towers = [
    [.55, .24, .42], [.94, .31, .33], [1.33, .29, .56],
    [1.65, .26, .54], [2.46, .31, .69], [3.14, .26, .75], [3.49, .34, .95],
    [3.94, .46, .96, 'steps'], [4.41, .32, .81], [4.84, .22, .64], [5.54, .38, .87],
    [6.06, .43, 1.12, 'fins'], [6.58, .29, .84], [7.05, .4, .54], [7.48, .29, .83],
    [7.9, .37, .75], [8.45, .41, .97], [9.16, .32, .69], [9.63, .24, .53]
  ]
  towers.forEach(([x, w, h, roof], i) => office(g, random, x, -7.36 + random() * .39, w, h, glass[i % glass.length], roof))
  transamerica(g)
  salesforce(g)
  fremont(g)
  for (let i = 2; i < 26; i++) {
    const x = -.11 + i * .38
    if (x > 1.4 && x < 3.11) continue
    office(g, random, x, -6.58 + random() * .29, .24 + random() * .19,
      .15 + random() * (x < 1.4 ? .11 : .45), glass[i % glass.length])
  }
  g.box(0x15273f, .33, 12.6, -.01, .037, -6.65, -6.05)
  for (let i = 0; i < 82; i++) {
    const x = .34 + random() * 12.1
    g.panel(i % 4 ? 0xffcb71 : 0xb4cbd6, x, x + .026 + .033 * random(), .013, .03, -6.046, .46, .87)
  }
}

function cottage(g, x, y, z, wide) {
  const r = wide ? .054 : .034
  const a = x - r, b = x + r, near = z + .031, far = z - .031
  g.box(0x203842, a, b, y - .023, y + .012, far, near)
  g.face(0x496174, [[a - .01, y + .011, near + .008], [b + .01, y + .011, near + .008],
    [b - .017, y + .032, z], [a + .017, y + .032, z]], .58, 1.1)
  g.face(0x213347, [[a - .01, y + .011, far - .008], [b + .01, y + .011, far - .008],
    [b - .017, y + .032, z], [a + .017, y + .032, z]])
  for (const s of [-1, 1]) {
    const u = x + (r + .01) * s
    g.face(0x2a3b4b, [[u, y + .011, near + .008], [u, y + .011, far - .008], [x + (r - .017) * s, y + .032, z]])
  }
  for (const u of wide ? [x - .017, x + .017] : [x]) {
    g.panel(honey, u - .009, u + .009, y - .009, y + .005, near + .002, .38, .9)
  }
}

function island(g) {
  const random = dice(718)
  // Cross sections from the western toe through the bridge landing to
  // the eastern spit. The second fold forms a dark ridge above the rocks.
  const sections = [
    [1.435, .013, -4.17, -4.04], [1.57, .113, -4.38, -3.98],
    [1.78, .269, -4.59, -3.9], [1.97, .306, -4.75, -3.81],
    [2.22, .277, -4.83, -3.85], [2.48, .348, -4.99, -3.7],
    [2.73, .287, -5.13, -3.82], [3.1, .237, -5.06, -3.93],
    [3.49, .195, -4.95, -4.14], [3.84, .111, -4.82, -4.23],
    [4.12, .067, -4.77, -4.4], [4.42, .015, -4.7, -4.55]
  ]
  const inks = [0x1a3449, 0x203f54, 0x163343, 0x102634]
  let previous
  for (const [x, h, z, shore] of sections) {
    const row = [[x, -.015, z - .7], [x, h, z], [x, h * .56, .36 * z + .64 * shore],
      [x, h * .19, shore], [x, -.015, shore + .085]]
    if (previous) {
      for (let i = 0; i < inks.length; i++) {
        const a = previous[i], b = row[i], c = row[i + 1], d = previous[i + 1]
        const light = .82 + random() * .29
        g.face(inks[i], [a, b, d], light * 1.13, light * .76)
        g.face(inks[i], [d, c, b], light * .67, light)
      }
      const along = (i, t, j) => previous[i][j] * (1 - t) + row[i][j] * t
      g.beam(0x37576c, previous[2], row[2], .005, .006)
      // Small groups of windswept cypresses break the silhouette.
      if (x === 2.22 || x === 2.73 || x === 3.49) {
        for (let i = 0; i < 3; i++) {
          const t = .24 + .22 * i, size = i === 1 ? 1 : .71
          const u = along(1, t, 0), y = along(1, t, 1), v = along(1, t, 2)
          g.beam(0x162738, [u, y - .012, v], [u + .011, y + .032 * size, v], .009)
          g.oval(0x193643, [u + .021, y + .033 * size, v], [.058 * size, .017, .043], 6, 3, .08)
          g.oval(0x244451, [u + .004, y + .045 * size, v], [.038 * size, .013, .031], 5, 3, -.13)
        }
      }
      for (let i = 0; i < 3; i++) {
        const t = (i + random()) / 3, r = .022 + random() * .051
        g.oval(i % 2 ? 0x254354 : 0x172d42, [along(3, t, 0), .008, along(3, t, 2) + .072],
          [r * 1.3, r * .47, r], 5, 3, random() * .42 - .21)
      }
      if (h > .1 && x > 1.78 && random() < .84) {
        const t = random() * .7 + .1
        const u = along(2, t, 0), y = along(2, t, 1) * .9, v = along(2, t, 2) * .8 + along(3, t, 2) * .2
        cottage(g, u, y, v, random() > .4)
      }
    } else g.face(0x152e42, row)
    previous = row
  }
  g.face(0x122639, previous)
}

function ferry() {
  const g = craft()
  // Each hull station gives the half-beam and the upsweep of the rail.
  const stations = [[-.096, .022, 0], [-.067, .033, 0], [.043, .032, .002], [.078, .02, .005], [.102, .002, .009]]
  const levels = [[-.002, .77], [.004, .87, 0x102342], [.008, .93, 0xed5834], [.018, .98, 0x336383], [.022, 1, 0xd1ece4]]
  const hull = (i, l, side) => {
    const [x, w, rise] = stations[i], [y, scale] = levels[l]
    return [x * scale, y + rise * l / 4, w * side * scale]
  }
  for (let i = 0; i < stations.length; i++) {
    const end = i === 0 || i === stations.length - 1
    for (let l = 1; l < levels.length; l++) {
      const ink = levels[l][2]
      if (end) g.face(ink, [hull(i, l - 1, -1), hull(i, l - 1, 1), hull(i, l, 1), hull(i, l, -1)], .58, 1.05)
      if (i) for (const s of [-1, 1]) {
        g.face(ink, [hull(i - 1, l - 1, s), hull(i, l - 1, s), hull(i, l, s), hull(i - 1, l, s)], .61, i === 4 ? 1.58 : 1.15)
      }
    }
    if (i) g.face(0x84b4cd, [hull(i - 1, 4, -1), hull(i, 4, -1), hull(i, 4, 1), hull(i - 1, 4, 1)])
  }
  function cabin(a, b, y, h, w, count) {
    for (const s of [-1, 1]) {
      const z = w * s
      g.face(0x142a42, [[a, y, z], [b, y, z], [b - .016, h, z], [a + .004, h, z]])
      const pitch = (b - a - .022) / count
      for (let i = 0; i < count; i++) {
        const u = a + .007 + i * pitch
        g.panel(i % 3 ? cream : brass, u, u + pitch * .69, y + .0035, h - .003, z + .0015 * s, .73, 1.34)
      }
    }
    g.face(0x83afcb, [[a, y, -w], [a, y, w], [a + .004, h, w], [a + .004, h, -w]])
    g.face(0xc8e0df, [[b, y, -w], [b, y, w], [b - .016, h, w], [b - .016, h, -w]], .64, 1.18)
    g.box(0xf8ebc9, a - .002, b - .01, h - .001, h + .003, -w - .003, w + .003)
  }
  cabin(-.074, .077, .022, .041, .025, 7)
  cabin(-.044, .055, .043, .058, .02, 4)
  g.box(0xf15d3b, -.046, .045, .057, .059, -.0235, .0235)
  g.turn('y', -.061, 0, 0, [[.042, .013], [.052, .01, 0x285071], [.057, .01, 0xf06037],
    [.061, .01, 0x213d54], [.062, .011, 0xbed8df], [.062, 0, 0x32415e]], 8)
  g.rod(0xd0e2db, [.006, .061, 0], [.009, .078, 0], .002, .0015, 5)
  g.face(0xf85736, [[.009, .072, 0], [.009, .078, 0], [-.015, .075, 0]])
  g.oval(0xff9b4e, [.009, .078, 0], [.004, .004, .004], 6, 3)
  g.oval(cream, [.089, .031, 0], [.004, .004, .004], 6, 3)

  // The foam and the broken slivers of cabin light travel with the hull.
  ripple(g, 0x0d2137, -.003, .019, .224, .086, .0042)
  for (const s of [-1, 1]) {
    const crest = [-.112, .011, .043 * s]
    const tail = [-.203, .004, .087 * s]
    g.face(0x77b6c6, [[-.064, .004, .025 * s], crest, tail, [-.112, .004, .039 * s]], 1.26, .48)
    g.face(0xd8f2e6, [[-.084, .006, .032 * s], crest, [-.162, .005, .064 * s]], 1.13, .76)
    g.face(0xd7e4dd, [[.06, .005, .028 * s], [.094, .012, .013 * s], [.112, .005, .009 * s]], .92, 1.23)
    ripple(g, 0xbce7e3, -.109, .037 * s, .074, .019, .005)
    ripple(g, 0x8cc5d1, -.157, .07 * s, .057, .013, .005)
    ripple(g, 0xe2f7f1, .088, .022 * s, .046, .019, .005)
  }
  const random = dice(32)
  for (let i = 0; i < 16; i++) {
    const x = random() * .147 - .079
    ripple(g, i % 2 ? brass : honey, x, .041 + random() * .084, .011 + random() * .036, .018, .0046, 1.06 - .054 * i)
  }
  return g.mesh(false)
}

export function createBay() {
  const root = new Group()
  const shore = craft()
  city(shore)
  island(shore)
  reflections(shore)
  const boat = ferry()
  boat.position.z = -.6
  root.add(pacific(), shore.mesh(false), boat)
  root.userData.animate = seconds => {
    boat.position.x = (4.91 + seconds * .079) % 11.2 - 4.5
  }
  root.userData.animate(0)
  return root
}
