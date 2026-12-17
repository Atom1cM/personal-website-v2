import * as THREE from 'three'
import { adjacent, circle, facet, linearRGB, metalwork, painted, strip, surface } from './craft.js'

// Centres and radii of the actual feet, in each model's local XZ plane.
// Leave open air below the seats, between the posts and under the bicycle.
const feet = {
  trail: [[-.026, 0, .112, .101]],
  cedar: [[0, 0, 1.32, .33]],
  squirrel: [[0, .045, .41, .303]],
  windmill: [[-.203, .125, .068, .061], [.047, .125, .068, .061],
    [-.203, -.125, .068, .061], [.047, -.125, .068, .061], [.172, .029, .15, .145]],
  liveoak: [[.008, .007, .31, .21]],
  lonestar: [[-.664, -.046, .19, .14], [0, .009, .22, .136], [.664, -.016, .18, .13]],
  school: [[0, -.115, .87, .46]],
  sakura: [[-.256, 0, .25, .189]],
  campus: [[-.238, .049, .089, .046], [.247, .049, .089, .046], [0, -.03, .098, .09]],
  quad: [[-.768, 0, .165, .345], [.768, 0, .165, .345]],
  irises: [[0, .025, .72, .25]],
  mill: [[.077, -.128, .71, .484]],
  swordfern: [[0, 0, .904, .301]],
  maplepass: [[-.07, 0, .257, .187]],
  goldenlarch: [[0, 0, .41, .28]],
  cedars: [[-.148, .021, .08, .084], [.111, -.016, .094, .096]],
  chair: [[-.403, -.086, .092, .102], [-.075, .405, .084, .089],
    [.087, -.371, .091, .083], [.377, .056, .098, .101]],
  lights: [[-.747, 0, .072, .069], [.747, 0, .072, .069]],
  coffee: [[-.414, .253, .123, .071], [-.414, -.253, .123, .071],
    [.49, .156, .091, .087], [.49, -.156, .091, .087]],
  latte: [[-.315, -.225, .103, .078], [.315, -.286, .103, .078],
    [-.315, .225, .103, .078], [.315, .286, .103, .078]],
  fire: [[0, 0, .53, .454]],
  cairn: [[-.071, 0, .346, .227]],
  gull: [[0, 0, .292, .189]]
}

const rim = circle(16, angle => [Math.cos(angle), Math.sin(angle)])
function contactShape(patches) {
  const points = [], ink = [], triangles = []
  const count = rim.length
  for (const [x, z, width, depth] of patches) {
    const start = points.length / 3
    points.push(x, 0, z)
    ink.push(255, 255, 255, 255)
    for (const r of [.5, 1]) {
      for (const [u, v] of rim) {
        points.push(x + u * r * width, 0, z + v * r * depth)
        ink.push(255, 255, 255, r === 1 ? 0 : 176)
      }
    }
    for (let i = 0; i < count; i++) {
      const a = start + 1 + i
      const b = start + 1 + (i + 1) % count
      triangles.push(start, b, a, a, b, b + count, a, b + count, a + count)
    }
  }
  const shadow = painted(new Float32Array(points), new Uint8Array(ink), new Uint16Array(triangles),
    { cast: false, color: linearRGB(0x302538), opacity: .51 }, 4)
  shadow.fit = (p, i, ground, size) => p.setY(i, ground(p.getX(i), p.getZ(i)) + .014 / size)
  return shadow
}

// A fan of sandstone slabs runs from the last step to the near edge of the
// trail. The camera turns here, so the paving needs to follow the grade.
function entrance() {
  const floor = new THREE.PlaneGeometry(1, 1, 3, 10).rotateX(-Math.PI / 2)
  const path = surface(floor, { cast: false, color: linearRGB(0xffda9b) })
  const { uv } = floor.attributes
  path.fit = (p, i, ground, size, forward) => {
    const t = 1 - uv.getY(i)
    const x = (uv.getX(i) - .5) * (.266 + .052 * t)
    const z = .237 + ((forward - 1) / size - .237) * t
    p.setXYZ(i, x, ground(x, z) + .024 / size, z)
  }
  return path
}

// A shallow millrace runs from the wheel to the fern bank. It scales with
// the building, so the water stays beneath the buckets in portrait crops.
function millrace() {
  const g = metalwork(), heights = []
  function cut(color, ...corners) {
    // Keep the original elevations for each refit to the hillside.
    for (const point of corners) heights.push(point[1])
    g.face(color, corners, corners[0][3], 1)
  }

  // Each cross-section gives the bend and width of the channel.
  const channel = [
    [-.132, 0, 0], [-.18, .005, .069], [-.265, .018, .123],
    [-.36, .036, .142], [-.47, .083, .119], [-.64, .17, .106],
    [-.77, .206, .121], [-.91, .192, .12], [-1.04, .127, .094],
    [-1.2, .023, .09], [-1.34, -.033, .081], [-1.46, -.052, .092],
    [-1.56, -.067, .068], [-1.63, -.072, .049]
  ]
  const steps = [-1.15, -1, -.77, .04, .77, 1, 1.15]
  const colors = [0xb5a16f, 0x7ccbc3, 0x318799, 0x3697a4, 0x72c9c2, 0xb79b66]
  const rows = channel.map(([x, z, radius]) =>
    steps.map((step, j) => [x, j === 0 || j === colors.length ? .006 : .012, z + step * radius]))
  adjacent(rows, (a, b) => colors.forEach((ink, j) => cut(ink, ...strip(a, b, j))))
  for (const [x, z, width] of [[-.25, .073, .072], [-.31, .116, .047],
    [-.406, .092, .095], [-.48, .145, .043], [-.616, .2, .08],
    [-.726, .166, .05], [-.8, .235, .121], [-.946, .18, .066], [-1.132, .082, .073],
    [-1.32, -.029, .091], [-1.43, -.077, .043]]) {
    cut(0xd7f0dc, [x, .018, z], [x - width * .73, .018, z - .012],
      [x - width, .018, z - .005], [x - width * .35, .018, z + .009])
  }
  // On wide screens the far bank is in frame. Tuck the channel under
  // a few folded stones, in the mill's own coordinates and draw call.
  for (const [x, z, r] of [[-1.65, -.09, .139], [-1.51, -.178, .088], [-1.57, .024, .075]]) {
    const foot = []
    const top = circle(6, angle => {
      const u = r * Math.cos(angle), v = r * .8 * Math.sin(angle)
      foot.push([x + u, -.014, z + v, .49])
      return [x + .72 * u, r * .68 + u * .21 + v * .08, z + .67 * v]
    })
    cut(0xb5ae89, ...top)
    const faces = [0x948d72, 0x817860, 0x706955, 0x77755d, 0x958e73, 0xa89e7e]
    faces.forEach((ink, i) => cut(ink, ...facet(foot, top, i)))
  }
  for (const [x, z] of [[-1.7, -.005], [-1.52, .053], [-1.42, -.157], [-1.74, -.136]]) {
    for (const lean of [-.043, .012, .049]) {
      const tip = [x + lean, .134 - Math.abs(lean), z - .009]
      cut(0x668233, [x - .014, .005, z], [x + .01, .005, z], tip)
      cut(0xa8bf48, [x + .01, .005, z], [x + .021, .018, z - .008], tip)
    }
  }
  const water = g.mesh(false)
  water.scale.set(1.25, 1, 1.25)
  water.fit = (p, i, ground) => p.setY(i, ground(p.getX(i) * water.scale.x, p.getZ(i) * water.scale.z) + heights[i])
  return water
}

const patch = new THREE.Box3()
export function foundation(name, root) {
  const patches = feet[name]
  if (!patches) return
  const shadow = contactShape(patches)
  const parts = [shadow]
  if (name === 'mill') parts.push(millrace())
  if (name === 'school') parts.push(entrance())
  root.add(...parts)
  shadow.follow = (ground, size, forward, bounds) => {
    for (const part of parts) {
      const { geometry, fit } = part
      const { position } = geometry.attributes
      for (let i = 0; i < position.count; i++) fit(position, i, ground, size, forward)
      position.needsUpdate = true
      geometry.computeBoundingBox()
      // The reach of the channel or paving can exceed the house itself.
      part.updateMatrix()
      bounds?.union(patch.copy(geometry.boundingBox).applyMatrix4(part.matrix))
    }
  }
  return shadow
}
