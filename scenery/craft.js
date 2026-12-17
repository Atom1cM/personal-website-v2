import { BufferAttribute, BufferGeometry, Group, Object3D, Vector3 } from 'three'
import { SRGBToLinear } from 'three/src/math/ColorManagement.js'
import { between, circle, facet, grow, palette, revolve, sides } from '../geometry.js'
export { adjacent, between, circle, clip, facet, radial, revolve, shift, sides, strip, TAU, trim } from '../geometry.js'

// The custom painter uses geometry and style directly, without a Three.js material.
export function surface(geometry, style) {
  return Object.assign(new Object3D(), { geometry, style })
}

// Terrain, models and contact shadows all arrive as indexed, painted triangles.
export function painted(positions, colors, indices, style, channels = 3) {
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new BufferAttribute(positions, 3))
  geometry.setAttribute('color', new BufferAttribute(colors, channels, true))
  geometry.setIndex(new BufferAttribute(indices, 1))
  return surface(geometry, style)
}

// The painter takes linear tints, while folded faces use shaded RGB bytes.
export const linearRGB = palette(SRGBToLinear)

// A clapboard can lean in at the top. On end walls its width runs along Z.
export const board = (a, b, y, h, z, back = z) => [[a, y, z], [b, y, z], [b, h, back], [a, h, back]]
export const endPanel = (a, b, y, h, x, top = x) => [[x, y, a], [x, y, b], [top, h, b], [top, h, a]]

// One indexed mesh for each rigid assembly. Dimensions are local to it.
// The engine faces -X, wheel axles run along Z and the rail tops are Y=0.
export function metalwork() {
  let xyz = new Float32Array(3 * 2048)
  let rgb = new Uint8Array(xyz.length)
  let index = new Uint32Array(xyz.length)
  let offset = 0, count = 0

  function face(ink, points, light = 1, top = light) {
    const base = offset / 3
    const end = offset + points.length * 3
    // A fan uses three indices per triangle and two fewer triangles than vertices.
    if (end > xyz.length) {
      xyz = grow(xyz, end)
      rgb = grow(rgb, end)
      index = grow(index, end)
    }
    const color = linearRGB(ink, 255)
    for (let i = 0; i < points.length; i++) {
      const k = i < 2 ? light : top
      const p = points[i]
      for (let j = 0; j < 3; j++) {
        xyz[offset] = p[j]
        rgb[offset++] = Math.min(255, Math.round(k * color[j]))
      }
      if (i >= 2) {
        index[count++] = base
        index[count++] = base + i - 1
        index[count++] = base + i
      }
    }
  }
  // Join two closed outlines, either of which may taper to a single point.
  // A palette repeats around the rim. Facet lighting scales both edges.
  function band(ink, base, rim, low = 1, high = low, light, join = facet) {
    const start = typeof base[0] === 'number', end = typeof rim[0] === 'number'
    const count = start ? rim.length : base.length
    for (let i = 0; i < count; i++) {
      const j = (i + 1) % count, shade = light ? light[i] : 1
      const points = start ? [base, rim[i], rim[j]] : end ? [base[i], base[j], rim] : join(base, rim, i, j)
      face(Array.isArray(ink) ? ink[i % ink.length] : ink, points, low * shade, high * shade)
    }
  }
  function panel(ink, a, b, y, h, z, low = 1, high = low) {
    face(ink, board(a, b, y, h, z), low, high)
  }
  function box(ink, a, b, y, h, back, z) {
    panel(ink, a, b, y, h, z, .77, 1.09)
    panel(ink, a, b, y, h, back, .47, .85)
    for (const x of [a, b]) {
      face(ink, endPanel(back, z, y, h, x), x === a ? .57 : .44, x === a ? .85 : .65)
    }
    face(ink, board(a, b, h, h, back, z), 1.49)
    face(ink, board(a, b, y, y, back, z), .38)
  }
  function bar(ink, x, y, u, v, width, z, thickness = .012) {
    const r = width * .5 / Math.hypot(u - x, v - y)
    const dx = (y - v) * r, dy = (u - x) * r
    const edge = [[x - dx, y - dy], [u - dx, v - dy], [u + dx, v + dy], [x + dx, y + dy]]
    const front = edge.map(([a, b]) => [a, b, z])
    face(ink, front, .71, 1.17)
    if (!thickness) return
    const inner = z < 0 ? z + thickness : z - thickness
    const back = edge.map(([a, b]) => [a, b, inner])
    band(ink, back, front, 1, 1, [.48, .48, 1.48, .48])
  }

  // Turn a stepped profile about a boiler, chimney or wheel axle. Each
  // entry supplies the radius at that station and ink for the preceding band.
  function turn(axis, x, y, z, profile, count = 16, rolling = false) {
    const point = (u, along, v) => axis === 'x' ? [x + along, y + v, z + u]
      : axis === 'y' ? [x + u, y + along, z + v] : [x + u, y + v, z + along]
    // A painted sun glint would rotate with the driving wheels.
    const light = !rolling && circle(count, a => {
      const crest = axis === 'y' ? -Math.cos(a) : Math.sin(a)
      return .84 + .55 * crest + (crest > .53 && crest < .83 ? .21 : 0)
    }, .5)
    revolve(profile, count, point, (last, rim, [along, radius, ink], [from, base]) => {
      const flat = along === from
      const endLight = axis === 'y' ? (base > radius ? 1.36 : .52) : 1
      // A flat cap has one colour. Triangulate its outline directly.
      if (flat && (!base || !radius)) face(ink, radius ? rim : last, endLight)
      else if (flat || rolling) band(ink, last, rim, endLight)
      else band(ink, last, rim, 1, 1, light)
    })
  }
  function mesh(cast = true) {
    // Each fan ends at its highest index. WebGL reserves 65535 for primitive restart.
    const Index = index[count - 1] >= 65535 ? Uint32Array : Uint16Array
    const part = painted(xyz.slice(0, offset), rgb.slice(0, offset), new Index(index.subarray(0, count)), { cast })
    part.geometry.computeBoundingBox()
    return part
  }
  return { face, band, panel, box, bar, turn, mesh }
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
export function models(builders, cast = true, repeated) {
  let shared
  return name => {
    if (shared && name === repeated) return surface(shared, { cast })
    const g = craft()
    const model = builders[name](g) ?? g.mesh(cast)
    if (name === repeated) shared = model.geometry
    return model
  }
}

export { models as staticModels }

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
    if (!basis) return
    const { axis, across, front } = basis
    const ring = (p, r) => circle(sides, a => point(p, across, r * Math.cos(a), front, r * Math.sin(a)))
    const base = ring(from, radius), tip = endRadius && ring(to, endRadius)
    g.face(ink, base, 1.76 - shade(axis))
    if (tip) g.face(ink, tip, shade(axis))
    const light = ringLight(sides, across.dot(sun), front.dot(sun))
    g.band(ink, base, tip || to, .92, tip ? 1.08 : 1.12, light)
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
    for (const side of sides) {
      const edge = point(middle, across, side * width * .5, front, bow)
      const tone = light + .26 * side * across.dot(sun)
      g.face(ink, [edge, from, ridge], tone * .79, tone * 1.16)
      g.face(ink, [edge, ridge, to], tone, tone * 1.31)
    }
  }
  return { ...g, rod, beam, oval, leaf }
}
