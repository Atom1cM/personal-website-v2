import { BufferGeometry, Color, Float32BufferAttribute, Object3D, Uint8BufferAttribute, Uint16BufferAttribute, Uint32BufferAttribute } from 'three'
import { TAU } from './route.js'

// The custom painter uses geometry and style directly, without a Three.js material.
export function surface(geometry, style) {
  const part = new Object3D()
  part.geometry = geometry
  part.style = style
  return part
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
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4
      face(ink, [back[i], back[j], front[j], front[i]], i === 2 ? 1.48 : .48)
    }
  }

  // Turn a stepped profile about a boiler, chimney or wheel axle. Each
  // entry supplies the radius at that station and ink for the preceding band.
  function turn(axis, x, y, z, profile, count = 16, rolling = false) {
    const ring = (along, radius) => Array.from({ length: count }, (_, i) => {
      const a = i * TAU / count
      const u = radius * Math.cos(a), v = radius * Math.sin(a)
      if (axis === 'x') return [x + along, y + v, z + u]
      if (axis === 'y') return [x + u, y + along, z + v]
      return [x + u, y + v, z + along]
    })
    let last = ring(...profile[0])
    for (let k = 1; k < profile.length; k++) {
      const [along, radius, ink] = profile[k]
      const previous = profile[k - 1]
      const rim = ring(along, radius)
      const flat = along === previous[0]
      const endLight = axis === 'y' ? (previous[1] > radius ? 1.36 : .52) : 1
      // A flat cap has one colour. Triangulate its outline directly.
      if (ink && flat && (!previous[1] || !radius)) {
        face(ink, radius ? rim : last, endLight)
      } else if (ink) for (let i = 0; i < count; i++) {
        const j = (i + 1) % count
        const a = (i + .5) * TAU / count
        const crest = axis === 'y' ? -Math.cos(a) : Math.sin(a)
        // A painted sun glint would rotate with the driving wheels.
        const shade = rolling || flat ? endLight
          : .84 + .55 * crest + (crest > .53 && crest < .83 ? .21 : 0)
        if (!previous[1]) face(ink, [last[i], rim[i], rim[j]], shade)
        else if (!radius) face(ink, [last[i], last[j], rim[i]], shade)
        else face(ink, [last[i], last[j], rim[j], rim[i]], shade)
      }
      last = rim
    }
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
  return { face, panel, box, bar, turn, mesh }
}
