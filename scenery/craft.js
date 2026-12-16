import { Group, Vector3 } from 'three'
import { metalwork, surface } from '../railway-geometry.js'
import { TAU } from '../route.js'

export const shift = ([x, y, z], u, v, w) => [x + u, y + v, z + w]
export const between = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t)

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
const sun = new Vector3(-.53, .81, .26).normalize()
const shade = normal => .88 + .56 * normal.dot(sun)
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
    const base = [], tip = []
    for (let i = 0; i < sides; i++) {
      const angle = TAU * i / sides
      const u = Math.cos(angle), v = Math.sin(angle)
      base.push(point(from, across, radius * u, front, radius * v))
      tip.push(point(to, across, endRadius * u, front, endRadius * v))
    }
    if (radius) g.face(ink, base, 1.76 - shade(axis))
    if (endRadius) g.face(ink, tip, shade(axis))
    const normal = new Vector3()
    for (let i = 0; i < sides; i++) {
      const j = (i + 1) % sides
      const mid = TAU * (i + .5) / sides
      normal.copy(across).multiplyScalar(Math.cos(mid)).addScaledVector(front, Math.sin(mid))
      const tone = shade(normal)
      if (!endRadius) g.face(ink, [base[i], base[j], to], tone * .92, tone * 1.12)
      else if (!radius) g.face(ink, [tip[i], tip[j], from], tone * 1.12, tone * .92)
      else g.face(ink, [base[i], base[j], tip[j], tip[i]], tone * .92, tone * 1.08)
    }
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
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4
      g.face(ink, [a[i], a[j], b[j], b[i]], tones[i] * .87, tones[i] * 1.1)
    }
    g.face(ink, a, 1.76 - shade(axis))
    g.face(ink, b, shade(axis))
  }

  function oval(ink, [x, y, z], [rx, ry, rz], sides = 10, rings = 6, tilt = 0) {
    const c = Math.cos(tilt), s = Math.sin(tilt)
    const at = (u, v, w) => [x + u * c - v * s, y + u * s + v * c, z + w]
    let last
    for (let j = 0; j <= rings; j++) {
      const lat = Math.PI * (j / rings - .5)
      const h = Math.sin(lat), r = Math.cos(lat)
      const row = []
      for (let i = 0; i < sides; i++) {
        const lon = i * TAU / sides
        row.push(at(rx * r * Math.cos(lon), ry * h, rz * r * Math.sin(lon)))
      }
      if (last) for (let i = 0; i < sides; i++) {
        const k = (i + 1) % sides
        const angle = (i + .5) * TAU / sides
        const mid = lat - Math.PI / (2 * rings)
        const u = Math.cos(angle) * Math.cos(mid), v = Math.sin(mid)
        const tone = .88 + .56 * (sun.x * (c * u - s * v) + sun.y * (s * u + c * v)
          + sun.z * Math.sin(angle) * Math.cos(mid))
        if (j === 1) g.face(ink, [row[i], row[k], last[0]], tone, tone * .84)
        else if (j === rings) g.face(ink, [last[i], last[k], row[0]], tone, tone * 1.08)
        else g.face(ink, [last[i], last[k], row[k], row[i]], tone * .93, tone * 1.07)
      }
      last = row
    }
  }

  function leaf(ink, from, to, width, roll = 0, bow = 0) {
    const basis = frame(from, to, roll)
    if (!basis) return
    const { across, front } = basis
    const middle = from.map((v, i) => v + (to[i] - v) * .43)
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
