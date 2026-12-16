import { metalwork } from './railway-geometry.js'

const depth = .68
const spring = -1.62
const rise = 1.232
const voussoirs = [0xca8755, 0xd7965c, 0xe5ab71, 0xc48454, 0xd49b67, 0xe3a568, 0xc78b57]
const sandstone = [0xaf6645, 0xc57b4f, 0xb86b43, 0xb2734d, 0xd08756, 0xb96d43]
const middle = 5.95
const bay = 3.61
export const east = middle / 2 + 2 * bay
export const west = -east
export const recess = 1.21
const bed = -.159
const sleeperTop = -.076

function rails(box, a, b) {
  for (const z of [-.345, .345]) {
    box(0x493735, a, b, sleeperTop, -.024, z - .022, z + .022)
    box(0xd4c3a6, a, b, -.024, 0, z - .038, z + .038)
  }
}

// Continue the rails and the lined opening into the rock. The darker back
// wall hides each section of the train before the model retires it.
function tunnel(side) {
  const { box, face, mesh } = metalwork()
  const spring = 1.245
  const mouth = (t, r, x) => [x, spring + Math.sin(t) * r, Math.cos(t) * r]
  const radius = .725
  const wall = .98
  const count = 13
  for (let i = 0; i < count; i++) {
    const a = i * Math.PI / count, b = (i + 1) * Math.PI / count
    const key = i === 6
    const leading = key ? -.138 : -.085
    const outer = key ? .966 : .915
    const p = mouth(a, radius, 0), q = mouth(b, radius, 0)
    const lip = mouth(a, radius, .16), end = mouth(b, radius, .16)
    face(0x403034, [lip, end, mouth(b, radius, recess), mouth(a, radius, recess)], 1, .09)
    face(0x78432e, [p, q, [0, 2.15, q[2]], [0, 2.15, p[2]]], .69, 1.18)
    const s = mouth(a + .009, radius, leading), t = mouth(b - .009, radius, leading)
    face(voussoirs[i % 7], [lip, end, t, s], .045, .42)
    face(key ? 0xffcb89 : voussoirs[i % 7], [s, t, mouth(b - .009, outer, leading), mouth(a + .009, outer, leading)], .72, 1.21)
  }
  for (const sign of [-1, 1]) {
    const low = sign < 0 ? -wall : radius, high = sign < 0 ? -radius : wall
    box(0x6f4437, 0, recess, -.14, 2.15, low, high)
    const z = sign * (radius - .003)
    face(0x403034, [[.16, bed, z], [.16, spring, z], [recess, spring, z], [recess, bed, z]], 1, .09)
    for (let i = 0; i < 6; i++) {
      const y = spring * i / 6
      const ink = sandstone[(i + (sign > 0 ? 1 : 0)) % 6]
      box(ink, -.09, .02, y, y + .196, low, high)
      face(ink, [[-.09, y, z], [-.09, y + .196, z], [.16, y + .196, z], [.16, y, z]], .42, .055)
    }
    box(0xecaa6a, -.14, .08, 1.16, spring, low - .025, high + .025)
  }
  box(0x181923, recess, 5.34, -.12, 2.08, -wall, wall)
  box(0x77402c, .01, recess, 2, 2.15, -wall, wall)
  box(0xfbc37c, -.12, .48, 2.15, 2.23, -1.04, 1.04)
  box(0x493533, 0, recess, -.22, sleeperTop, -.8, .8)
  rails(box, 0, recess)

  // Folded granite shoulders follow the silhouette of the nearby peaks.
  const rock = [0x768588, 0x485c66, 0x9a9d90, 0x647880, 0x859599]
  const ridge = [[.07, 2.13], [1.3, 2.63], [2.4, 2.99], [3.74, 2.56], [5.4, 2.15], [7.9, -.04]]
  for (const sign of [-1, 1]) {
    let last
    for (let i = 0; i < ridge.length; i++) {
      const [x, y] = ridge[i]
      const inset = i % 2 ? .35 : .05
      const edge = [
        [x - (i ? .4 : 1.25), -2.36, sign * (3.62 - inset)],
        [x - (i ? .32 : .66), .37, sign * (2.3 - inset)],
        [x, i ? 2.18 : 2.16, sign * (1.42 - inset)],
        [x, y + (side === 1 && i > 0 ? .26 : 0), -.15]
      ]
      if (last) for (let j = 0; j < 3; j++) {
        const k = (i + j) % rock.length
        face(rock[k], [last[j], edge[j], last[j + 1]], .62, 1.03)
        face(rock[k], [edge[j], edge[j + 1], last[j + 1]], .83, 1.18)
      }
      if (!i) {
        const apron = [-1.34, -2.36, sign * .8]
        const lip = [0, -.17, sign * wall]
        face(0x636e70, [apron, edge[0], edge[1], lip], .69, .94)
        face(0x788687, [lip, edge[1], edge[2]], .66, 1.14)
        face(0x92928c, [lip, edge[2], [0, 2.17, sign * wall]], .8, 1.08)
      }
      last = edge
    }
  }
  const portal = mesh()
  portal.scale.x = side
  portal.position.x = side === 1 ? east : west
  return portal
}

export function viaduct() {
  const arches = [span(middle, true), tunnel(-1), tunnel(1)]
  const bridge = span(bay)
  for (const i of [-2, -1, 1, 2]) {
    const pier = bridge.clone()
    pier.geometry = bridge.geometry
    pier.style = { ...bridge.style }
    pier.position.x = Math.sign(i) * (middle - bay) / 2 + bay * i
    arches.push(pier)
  }
  return arches
}

function span(width, central = false) {
  const { face, panel, box, mesh } = metalwork()
  const r = width * .5 - .30
  const count = central ? 23 : 17
  const curve = (t, radius, z) => [
    -(r + radius) * Math.cos(t),
    spring + (rise + radius) * Math.sin(t),
    z
  ]

  // Stagger the joints under the vault. One mortar face backs each row,
  // with the warm light from each edge fading towards the middle.
  const light = z => .6 + .72 * (z / depth) ** 2 - z * .21
  for (let i = 0; i < count; i++) {
    const a = Math.PI * i / count
    const b = Math.PI * (i + 1) / count
    const key = i === (count - 1) / 2
    const c = voussoirs[i % voussoirs.length]
    const shade = .66 - .25 * Math.sin((a + b) / 2)
    const courses = i % 2 ? 3 : 4
    face(0x693831, [curve(a, 0, depth), curve(b, 0, depth), curve(b, 0, -depth), curve(a, 0, -depth)], shade)
    for (let j = 0; j < courses; j++) {
      const z0 = depth * (1 - 2 * j / courses), z1 = z0 - 2 * depth / courses
      face(voussoirs[(i * 5 + j) % 7], [curve(a + .0036, -.004, z0 - .008), curve(b - .0036, -.004, z0 - .008),
        curve(b - .0036, -.004, z1 + .008), curve(a + .0036, -.004, z1 + .008)], shade * light(z0), shade * light(z1))
    }
    for (const side of [-1, 1]) {
      const z = depth * side
      const p = curve(a, 0, z), q = curve(b, 0, z)
      const out = z + (key ? .077 : .054) * side
      const w = key ? .184 : .177
      const lower = key ? -.029 : 0
      face(0xb76840, [p, q, [q[0], bed, z], [p[0], bed, z]], .48, 1.02)
      const left = a + .0045, right = b - .0045
      const s = curve(left, lower, out), t = curve(right, lower, out)
      const u = curve(right, w, out), v = curve(left, w, out)
      face(0x6f3c30, [p, q, curve(b, lower, out), curve(a, lower, out)], .63, .9)
      face(0x9c5336, [p, curve(a, w, z), v, s], .72)
      face(0xe7a868, [q, curve(b, w, z), u, t], .81)
      if (key) {
        // Keep the dressed face just behind the coping above it.
        const z1 = out + .013 * side
        const base = curve(left + .009, lower + .026, z1), end = curve(right - .009, lower + .026, z1)
        const crown = curve(left + .006, w - .031, z1), rim = curve(right - .006, w - .031, z1)
        face(0x9c543c, [s, t, end, base], .57, .92)
        face(0xeca55d, [t, u, rim, end], .94, 1.13)
        face(0xb7794b, [s, v, crown, base], .88, .94)
        face(0xffd790, [v, u, rim, crown], 1.21, .93)
        face(0xf4be7b, [base, end, rim, crown], .79, 1.13)
        continue
      }
      const start = curve(left, w - .018, out), end = curve(right, w - .018, out)
      face(c, [s, t, end, start], .79, 1.13)
      face(0xffdc92, [start, end, u, v], .88, 1.18)
    }
  }

  for (const side of [-1, 1]) {
    const edge = side * width / 2
    const opening = side * r
    // The arch feet run below grade. Narrow stepped ledges and a pilaster
    // stand proud of the masonry on every pier.
    box(0x975438, Math.min(edge, opening), Math.max(edge, opening), -3.9, bed, -depth, depth)
    for (const [bottom, top, reach, z, dye] of [
      [-3.91, -1.91, .38, .75, 0x754536], [-1.95, -1.85, .41, .79, 0xce8851],
      [-1.66, -1.58, .35, .75, 0x8d4b31], [-1.58, -1.52, .37, .79, 0xe2a468],
      [-1.52, -.21, .152, .75, 0xbd7349], [-.34, -.22, .22, .78, 0xdf9d5e]
    ]) {
      const end = edge - side * reach
      box(dye, Math.min(edge, end), Math.max(edge, end), bottom, top, -z, z)
    }
    for (let j = 0; j < 5; j++) {
      const y = -.37 - .226 * j
      const end = edge - side * .152
      panel(0x7c3e2b, Math.min(edge, end), Math.max(edge, end), y - .018, y, .753)
      panel(0xe6a767, Math.min(edge, end), Math.max(edge, end), y, y + .012, .753)
    }
    // Stagger the blocks around the curve without filling the opening.
    for (let row = 0; row < 8; row++) {
      const y = -.358 - row * .157
      const limit = (r + .176) * Math.sqrt(1 - ((y - spring) / (rise + .176)) ** 2)
      let distance = width / 2 - .165
      for (let n = 0; distance > limit + .048; n++) {
        const end = Math.max(limit, distance - (row % 2 && !n ? .221 : .444))
        const x = side * distance, to = side * end
        panel(sandstone[(row + 3 * n) % 6], Math.min(x, to), Math.max(x, to) - .011, y, y + .145, depth + .005, .76, 1.07)
        distance = end
      }
    }
  }
  // Keep the coping below the sleeper ends so the rail stays visible
  // from the low angle on the trail. Wheel contact remains at y = 0.
  const a = -width / 2, b = width / 2
  box(0x713b31, a, b, -.261, -.184, -.72, .72)
  box(0xb87247, a, b, -.229, -.18, -.795, .795)
  box(0xf3bc78, a, b, -.18, bed, -.804, .804)
  const sleepers = Math.round(width / .236)
  for (let i = 0; i < sleepers; i++) {
    const x = a + width * (i + .5) / sleepers
    box(i % 3 ? 0x704431 : 0x84523c, x - .068, x + .068, bed, sleeperTop, -.574, .574)
    if (i % 2) panel(0x743f30, x - .008, x + .008, -.228, bed, .806)
  }
  rails(box, a, b)
  return mesh()
}
