import { Group, Vector3 } from 'three'
import { circle, metalwork, surface } from '../railway-geometry.js'

export const shift = ([x, y, z], u, v, w) => [x + u, y + v, z + w]
export const between = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t)

export { circle, revolve } from '../railway-geometry.js'

// Clip a polygon at one edge of a drawing, keeping the depth of each fold.
export function trim(points, axis, edge, sign) {
  if (points.every(p => (p[axis] - edge) * sign >= 0)) return points
  const out = []
  let a = points.at(-1)
  for (const b of points) {
    const da = (a[axis] - edge) * sign, db = (b[axis] - edge) * sign
    if (da * db < 0) out.push(between(a, b, da / (da - db)))
    if (db >= 0) out.push(b)
    a = b
  }
  return out
}

// Draw in the original crop, scaling all three axes by its width. Y runs
// down the sheet, while the oval's tilt stays in world coordinates.
export function sheet(g, width, height, clip) {
  const point = ([x, y, z]) => [x / width - .5, (height - y) / width, z / width]
  return {
    face(ink, points, low, high) {
      if (clip) points = clip(points)
      if (points.length >= 3) g.face(ink, points.map(point), low, high)
    },
    rod: (ink, a, b, r, s = r, n = 7) => g.rod(ink, point(a), point(b), r / width, s / width, n),
    oval: (ink, p, radii, ...rest) => g.oval(ink, point(p), radii.map(r => r / width), ...rest)
  }
}

// Repeated trees and reeds share buffers, but each placement gets its own transform and style.
export function staticModels(builders, cast = true, repeated) {
  let shared
  return name => {
    if (shared && name === repeated) return surface(shared, { cast })
    const g = craft()
    builders[name](g)
    const model = g.mesh(cast)
    if (name === repeated) shared = model.geometry
    return model
  }
}

// Start in the same pose that reduced motion restores.
export function animated(root, animate) {
  root.userData.animate = animate
  animate(0)
  return root
}

export const group = (...parts) => new Group().add(...parts)

// Build in the same linear, vertex-painted palette as the railway. Everything
// here runs once when a model is made, never during an animation frame.
export const sun = new Vector3(-.53, .81, .26).normalize()
const shade = normal => .88 + .56 * normal.dot(sun)

// Project the sun into the ring's frame once, then sample each facet centre.
const ringLight = (sides, u, v, lift = 0) =>
  circle(sides, a => .88 + .56 * (u * Math.cos(a) + v * Math.sin(a) + lift), .5)

const point = (p, a, x, b, y) => [
  p[0] + a.x * x + b.x * y,
  p[1] + a.y * x + b.y * y,
  p[2] + a.z * x + b.z * y
]

// In the default orientation a board's broad face looks toward local +Z.
function frame(from, to, roll = 0) {
  const axis = new Vector3().fromArray(to).sub(new Vector3().fromArray(from))
  if (axis.lengthSq() < 1e-18) return
  axis.normalize()
  const across = Math.abs(axis.z) > .999999
    ? new Vector3(1, 0, 0).addScaledVector(axis, -axis.x)
    : new Vector3(axis.y, -axis.x, 0)
  across.normalize()
  if (roll) across.applyAxisAngle(axis, roll)
  return { axis, across, front: new Vector3().crossVectors(across, axis) }
}

export function craft() {
  const g = metalwork()
  function rod(ink, from, to, radius, endRadius = radius, sides = 8) {
    const basis = frame(from, to)
    if (!basis || (!radius && !endRadius)) return
    const { axis, across, front } = basis
    const ring = (p, r) => r && circle(sides, a => point(p, across, r * Math.cos(a), front, r * Math.sin(a)))
    const base = ring(from, radius), tip = ring(to, endRadius)
    if (base) g.face(ink, base, 1.76 - shade(axis))
    if (tip) g.face(ink, tip, shade(axis))
    const light = ringLight(sides, across.dot(sun), front.dot(sun))
    if (base) g.band(ink, base, tip || to, .92, tip ? 1.08 : 1.12, light)
    else g.band(ink, tip, from, 1.12, .92, light)
  }

  function beam(ink, from, to, width, thickness = width, roll = 0) {
    const basis = frame(from, to, roll)
    if (!basis) return
    const { axis, across, front } = basis
    const w = width * .5, t = thickness * .5
    const corners = p => [
      point(p, across, -w, front, t), point(p, across, w, front, t),
      point(p, across, w, front, -t), point(p, across, -w, front, -t)
    ]
    const a = corners(from), b = corners(to)
    const tones = [shade(front), shade(across), 1.76 - shade(front), 1.76 - shade(across)]
    g.band(ink, a, b, .87, 1.1, tones)
    g.face(ink, a, 1.76 - shade(axis))
    g.face(ink, b, shade(axis))
  }

  function oval(ink, [x, y, z], [rx, ry, rz], sides = 10, rings = 6, tilt = 0) {
    const c = Math.cos(tilt), s = Math.sin(tilt)
    const at = (u, v, w) => [x + u * c - v * s, y + u * s + v * c, z + w]
    const east = sun.x * c + sun.y * s, up = sun.y * c - sun.x * s
    let last
    for (let j = 0; j <= rings; j++) {
      const lat = Math.PI * (j / rings - .5)
      const h = Math.sin(lat), r = Math.cos(lat)
      const row = circle(sides, lon => at(rx * r * Math.cos(lon), ry * h, rz * r * Math.sin(lon)))
      if (last) {
        const mid = lat - Math.PI / (2 * rings), width = Math.cos(mid)
        const light = ringLight(sides, width * east, width * sun.z, Math.sin(mid) * up)
        if (j === 1) g.band(ink, row, last[0], 1, .84, light)
        else if (j === rings) g.band(ink, last, row[0], 1, 1.08, light)
        else g.band(ink, last, row, .93, 1.07, light)
      }
      last = row
    }
  }

  function leaf(ink, from, to, width, roll = 0, bow = 0) {
    const basis = frame(from, to, roll)
    if (!basis) return
    const { across, front } = basis
    const middle = between(from, to, .43)
    const ridge = point(middle, across, 0, front, bow + width * .15)
    const light = shade(front)
    for (const side of [-1, 1]) {
      const edge = point(middle, across, side * width * .5, front, bow)
      const tone = light + .26 * side * across.dot(sun)
      g.face(ink, [edge, from, ridge], tone * .79, tone * 1.16)
      g.face(ink, [edge, ridge, to], tone, tone * 1.31)
    }
  }
  return { ...g, rod, beam, oval, leaf }
}
