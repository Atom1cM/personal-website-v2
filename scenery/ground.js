import * as THREE from 'three'
import { TAU } from '../route.js'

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
  fox: [[-.02, 0, .49, .26]],
  maplepass: [[-.07, 0, .257, .187]],
  goldenlarch: [[0, 0, .41, .28]],
  hemp: [[-.675, .03, .42, .25], [.046, 0, .327, .17], [.75, .03, .289, .24]],
  highwatch: [[0, 0, .416, .41]],
  pine: [[.09, 0, .42, .262]],
  journal: [[-.014, 0, .629, .284]],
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

function surface(geometry, style) {
  const object = new THREE.Object3D()
  object.style = { cast: false, ...style }
  object.geometry = geometry
  return object
}

function contactShape(patches) {
  const points = [], ink = [], triangles = []
  const count = 16
  for (const [x, z, width, depth] of patches) {
    const start = points.length / 3
    points.push(x, 0, z)
    ink.push(255, 255, 255, 255)
    for (const r of [.5, 1]) {
      for (let i = 0; i < count; i++) {
        const phase = TAU * i / count
        points.push(x + Math.cos(phase) * r * width, 0, z + Math.sin(phase) * r * depth)
        ink.push(255, 255, 255, r === 1 ? 0 : 176)
      }
    }
    for (let i = 0; i < count; i++) {
      const a = start + 1 + i
      const b = start + 1 + (i + 1) % count
      triangles.push(start, b, a, a, b, b + count, a, b + count, a + count)
    }
  }
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(points, 3))
  geometry.setAttribute('color', new THREE.Uint8BufferAttribute(ink, 4, true))
  geometry.setIndex(triangles)
  return surface(geometry, { color: new THREE.Color('#302538'), opacity: .51 })
}

// A fan of sandstone slabs runs from the last step to the near edge of the
// trail. The camera turns here, so the paving needs to follow the grade.
function entrance() {
  const floor = new THREE.PlaneGeometry(1, 1, 3, 10).rotateX(-Math.PI / 2)
  const path = surface(floor, { color: new THREE.Color('#ffda9b') })
  path.follow = (ground, size, forward) => {
    const { position, uv } = floor.attributes
    for (let i = 0; i < position.count; i++) {
      const t = 1 - uv.getY(i)
      const x = (uv.getX(i) - .5) * (.266 + .052 * t)
      const z = .237 + ((forward - 1) / size - .237) * t
      position.setXYZ(i, x, ground(x, z) + .024 / size, z)
    }
    position.needsUpdate = true
    floor.computeBoundingBox()
  }
  return path
}

// A shallow millrace runs from the wheel to the fern bank. It scales with
// the building, so the water stays beneath the buckets in portrait crops.
function millrace() {
  const vertices = []
  const pigment = []
  const indices = []
  function cut(color, ...corners) {
    const start = vertices.length / 3
    const ink = new THREE.Color(color)
    for (const [x, z, y, shade = 1] of corners) {
      vertices.push(x, y, z)
      pigment.push(...ink.toArray().map(c => Math.round(255 * c * shade)))
    }
    for (let i = 2; i < corners.length; i++) indices.push(start, start + i - 1, start + i)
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
  const colors = ['#b5a16f', '#7ccbc3', '#318799', '#3697a4', '#72c9c2', '#b79b66']
  function point(i, j) {
    const [x, z, radius] = channel[i]
    return [x, z + steps[j] * radius, j === 0 || j === 6 ? .006 : .012]
  }
  for (let i = 1; i < channel.length; i++) {
    for (let j = 0; j < colors.length; j++) {
      cut(colors[j], point(i - 1, j), point(i, j), point(i, j + 1), point(i - 1, j + 1))
    }
  }
  for (const [x, z, width] of [[-.25, .073, .072], [-.31, .116, .047],
    [-.406, .092, .095], [-.48, .145, .043], [-.616, .2, .08],
    [-.726, .166, .05], [-.8, .235, .121], [-.946, .18, .066], [-1.132, .082, .073],
    [-1.32, -.029, .091], [-1.43, -.077, .043]]) {
    cut('#d7f0dc', [x, z, .018], [x - width * .73, z - .012, .018],
      [x - width, z - .005, .018], [x - width * .35, z + .009, .018])
  }
  // On wide screens the far bank is in frame. Tuck the channel under
  // a few folded stones, in the mill's own coordinates and draw call.
  for (const [x, z, r] of [[-1.65, -.09, .139], [-1.51, -.178, .088], [-1.57, .024, .075]]) {
    const foot = [], top = []
    for (let i = 0; i < 6; i++) {
      const u = r * Math.cos(i * TAU / 6)
      const v = r * .8 * Math.sin(i * TAU / 6)
      foot.push([x + u, z + v, -.014, .49])
      top.push([x + .72 * u, z + .67 * v, r * .68 + u * .21 + v * .08])
    }
    cut('#b5ae89', ...top)
    const faces = ['#948d72', '#817860', '#706955', '#77755d', '#958e73', '#a89e7e']
    for (let i = 0; i < 6; i++) {
      const next = (i + 1) % 6
      cut(faces[i], foot[i], foot[next], top[next], top[i])
    }
  }
  for (const [x, z] of [[-1.7, -.005], [-1.52, .053], [-1.42, -.157], [-1.74, -.136]]) {
    for (const lean of [-.043, .012, .049]) {
      const tip = [x + lean, z - .009, .134 - Math.abs(lean)]
      cut('#668233', [x - .014, z, .005], [x + .01, z, .005], tip)
      cut('#a8bf48', [x + .01, z, .005], [x + .021, z - .008, .018], tip)
    }
  }
  const geometry = new THREE.BufferGeometry()
  geometry.setIndex(indices)
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3))
  geometry.setAttribute('color', new THREE.Uint8BufferAttribute(pigment, 3, true))
  const water = surface(geometry)
  water.scale.set(1.25, 1, 1.25)
  water.follow = ground => {
    const points = geometry.attributes.position
    for (let i = 0; i < points.count; i++) {
      const rise = ground(points.getX(i) * 1.25, points.getZ(i) * 1.25)
      points.setY(i, rise + vertices[3 * i + 1])
    }
    points.needsUpdate = true
    geometry.computeBoundingBox()
  }
  return water
}

export function foundation(name, root) {
  const patches = feet[name]
  if (!patches) return
  const shadow = contactShape(patches)
  root.add(shadow)
  const feature = name === 'mill' ? millrace() : name === 'school' ? entrance() : null
  if (feature) root.add(feature)
  const points = shadow.geometry.attributes.position
  shadow.follow = (ground, size, forward) => {
    for (let i = 0; i < points.count; i++) {
      points.setY(i, ground(points.getX(i), points.getZ(i)) + .014 / size)
    }
    points.needsUpdate = true
    shadow.geometry.computeBoundingBox()
    feature?.follow(ground, size, forward)
  }
  return shadow
}
