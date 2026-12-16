import { BufferGeometry, Color, Float32BufferAttribute, Object3D, Uint8BufferAttribute, Uint16BufferAttribute, Uint32BufferAttribute } from 'three'
import { TAU } from './route.js'

// The custom painter uses geometry and style directly, without a Three.js material.
export function surface(geometry, style) {
  const part = new Object3D()
  part.geometry = geometry
  part.style = style
  return part
}

// Sample vertices at whole steps and facet centres at half steps.
export function circle(sides, sample, offset = 0) {
  return Array.from({ length: sides }, (_, i) => sample(TAU * (i + offset) / sides, i))
}

// A profile lists [distance, radius, ...finish] at each step along an axis.
// Place each ring in the model's coordinates and paint the band leading to it.
export function revolve(profile, sides, place, paint) {
  const spokes = circle(sides, a => [Math.cos(a), Math.sin(a)])
  let last
  for (const [i, step] of profile.entries()) {
    const [y, r] = step
    const rim = r ? spokes.map(([x, z]) => place(r * x, y, r * z)) : place(0, y, 0)
    if (last) paint(last, rim, step, profile[i - 1])
    last = rim
  }
}

// Bake the folded faces, edge highlights and shaded undersides into vertex
// colours, using the same linear RGB bytes as the surrounding landscape.
const inks = new Map()
function pigment(ink) {
  if (!inks.has(ink)) inks.set(ink, new Color(ink).toArray().map(v => v * 255))
  return inks.get(ink)
}

// One indexed mesh for each rigid assembly. Dimensions are local to it.
// The engine faces -X, wheel axles run along Z and the rail tops are Y=0.
export function metalwork() {
  let xyz = new Float32Array(3 * 2048)
  let rgb = new Uint8Array(xyz.length)
  let index = new Uint32Array(xyz.length)
  let offset = 0, count = 0

  function grow(array, length) {
    const next = new array.constructor(length)
    next.set(array)
    return next
  }

  function face(ink, points, light = 1, top = light) {
    const base = offset / 3
    const end = offset + points.length * 3
    // A fan uses three indices per triangle and two fewer triangles than vertices.
    if (end > xyz.length) {
      const length = Math.max(end, 2 * xyz.length)
      xyz = grow(xyz, length)
      rgb = grow(rgb, length)
      index = grow(index, length)
    }
    const [red, green, blue] = pigment(ink)
    for (let i = 0; i < points.length; i++) {
      const k = i < 2 ? light : top
      const p = points[i]
      xyz[offset] = p[0]
      xyz[offset + 1] = p[1]
      xyz[offset + 2] = p[2]
      rgb[offset] = Math.min(255, Math.round(k * red))
      rgb[offset + 1] = Math.min(255, Math.round(k * green))
      rgb[offset + 2] = Math.min(255, Math.round(k * blue))
      offset += 3
      if (i >= 2) {
        index[count++] = base
        index[count++] = base + i - 1
        index[count++] = base + i
      }
    }
  }
  // Join two closed outlines, either of which may taper to a single point.
  // A palette repeats around the rim. Facet lighting scales both edges.
  function band(ink, base, rim, low = 1, high = low, light) {
    const start = typeof base[0] === 'number', end = typeof rim[0] === 'number'
    const count = start ? rim.length : base.length
    for (let i = 0; i < count; i++) {
      const j = (i + 1) % count, shade = light ? light[i] : 1
      const points = start ? [base, rim[i], rim[j]] : end ? [base[i], base[j], rim] : [base[i], base[j], rim[j], rim[i]]
      face(Array.isArray(ink) ? ink[i % ink.length] : ink, points, low * shade, high * shade)
    }
  }
  function panel(ink, a, b, y, h, z, low = 1, high = low) {
    face(ink, [[a, y, z], [b, y, z], [b, h, z], [a, h, z]], low, high)
  }
  function box(ink, a, b, y, h, back, z) {
    panel(ink, a, b, y, h, z, .77, 1.09)
    panel(ink, a, b, y, h, back, .47, .85)
    for (const x of [a, b]) {
      face(ink, [[x, y, back], [x, y, z], [x, h, z], [x, h, back]], x === a ? .57 : .44, x === a ? .85 : .65)
    }
    face(ink, [[a, h, back], [b, h, back], [b, h, z], [a, h, z]], 1.49)
    face(ink, [[a, y, back], [b, y, back], [b, y, z], [a, y, z]], .38)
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
      if (!ink) return
      const flat = along === from
      const endLight = axis === 'y' ? (base > radius ? 1.36 : .52) : 1
      // A flat cap has one colour. Triangulate its outline directly.
      if (flat && (!base || !radius)) face(ink, radius ? rim : last, endLight)
      else if (flat || rolling) band(ink, last, rim, endLight)
      else band(ink, last, rim, 1, 1, light)
    })
  }
  function mesh(cast = true) {
    const geometry = new BufferGeometry()
    geometry.setAttribute('position', new Float32BufferAttribute(xyz.subarray(0, offset), 3))
    geometry.setAttribute('color', new Uint8BufferAttribute(rgb.subarray(0, offset), 3, true))
    // Each fan ends at its highest index. WebGL reserves 65535 for primitive restart.
    const Index = count && index[count - 1] >= 65535 ? Uint32BufferAttribute : Uint16BufferAttribute
    geometry.setIndex(new Index(index.subarray(0, count), 1))
    geometry.computeBoundingBox()
    return surface(geometry, { cast })
  }
  return { face, band, panel, box, bar, turn, mesh }
}
