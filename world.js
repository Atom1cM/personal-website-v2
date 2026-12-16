import { createPainter } from './painter.js'
import { createSun } from './light.js'
import { createRailway } from './railway.js'
import * as THREE from 'three'
import { createLandmarks } from './scenery/landmarks.js'
import { createMotion } from './scenery/motion.js'
import { createFraming } from './framing.js'
import { cameraBearing, deckHeight, length, lerp, path, routeDirection, sampleGrid, slope, smooth, TAU, texas, trailScale } from './route.js'

function sheet(geometry, style = {}) {
  const mesh = new THREE.Object3D()
  mesh.geometry = geometry
  mesh.style = style
  return mesh
}

function landscape(scene, tiles, scale) {
  const terrain = []
  for (const { positions, colors, indices, origin, bounds, drift, firstCaster, ranges } of tiles) {
    const geometry = new THREE.BufferGeometry()
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3))
    geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3, true))
    geometry.setIndex(new THREE.BufferAttribute(indices, 1))
    const mesh = sheet(geometry, { drawRanges: [], castRanges: [] })
    mesh.position.fromArray(origin)
    mesh.scale.fromArray(scale)
    mesh.updateMatrix()
    mesh.matrixAutoUpdate = false
    const box = new THREE.Box3().setFromArray(bounds).applyMatrix4(mesh.matrix)
    let slide
    if (drift) {
      const delta = new THREE.Vector3().fromArray(drift)
      box.union(box.clone().translate(delta))
      slide = amount => {
        mesh.position.fromArray(origin).addScaledVector(delta, amount)
        mesh.updateMatrix()
      }
    }
    const center = box.getCenter(new THREE.Vector3())
    const half = box.getSize(new THREE.Vector3()).multiplyScalar(.5)
    terrain.push({ mesh, center, half, slide, firstCaster, ranges })
    scene.add(mesh)
  }
  return terrain
}

export function createWorld(graphics, repaint, { tiles, heights, scale }, reduced, schedule = repaint) {
  const { context } = graphics
  const renderer = createPainter(graphics, repaint)
  const scene = new THREE.Group()
  // The root never moves. Avoid forcing every static tile to rebuild its
  // world matrix. The boat still marks its own matrix when it slides.
  scene.matrixAutoUpdate = false
  const sun = createSun()
  // Render the walker's silhouette only to the sun's depth buffer. The
  // full-color portrait stays sharp in the DOM even at lower 3D resolution.
  const mask = new Image()
  const silhouette = sheet(new THREE.PlaneGeometry(1, 1).translate(0, .447, 0),
    { image: mask, hidden: true, alphaTest: .47 })
  // A cached mask can already have been drawn before its load event.
  mask.onload = () => { if (!silhouette.visible) repaint() }
  mask.src = new URL('./assets/web/postures.webp', import.meta.url).href
  scene.add(silhouette)
  const camera = new THREE.PerspectiveCamera(41, 1, .08, 72)
  camera.rotation.order = 'YXZ'
  const { surfaceAt } = sampleGrid(heights)
  const terrain = landscape(scene, tiles, scale)
  const railway = createRailway(scene, schedule, reduced, context, sun.castsShadow)
  const view = new THREE.Frustum()
  const projection = new THREE.Matrix4()
  const feet = new THREE.Vector3()

  const landmarks = createLandmarks(scene, surfaceAt, repaint)
  const framing = createFraming(repaint)
  const motion = createMotion(context, reduced, schedule, repaint)

  function prepare(position) {
    railway.prepare(position)
    landmarks.prepare(position)
    framing.prepare(position)
  }

  let wide
  let baseFov
  let restTangent
  let travelScale = 1
  let slowFrames = 0
  function resize(w, h, narrow) {
    camera.aspect = w / h

    // Interpolate between the two stage layouts. Even a very tall screen
    // needs enough horizontal field of view to keep both sides of the trail.
    wide = smooth(camera.aspect, .47, 1)
    const lens = Math.max(1, .465 / camera.aspect)
    restTangent = lens * Math.tan(THREE.MathUtils.degToRad(lerp(44, 41, wide) * .5))
    baseFov = 2 * THREE.MathUtils.radToDeg(Math.atan(restTangent))
    for (const tile of terrain) tile.slide?.(wide)
    landmarks.resize(w, h, wide)
    framing.resize(w, h, narrow)
    const density = Math.min(devicePixelRatio, narrow ? 2 : 1.25, Math.sqrt(8_300_000 / (w * h)))
    travelScale = 1
    slowFrames = 0
    renderer.resize(w, h, density)
  }

  // Keep text, sky and Lucas at full resolution. Only ease the 3D workload
  // after sustained slow movement, then redraw every stop at full detail.
  function resolution(frameTime) {
    if (!frameTime) slowFrames = 0
    else if (frameTime < 180) {
      slowFrames = frameTime > 26 ? slowFrames + 1 : Math.max(0, slowFrames - 1)
      if (slowFrames >= 4) {
        travelScale = Math.max(.54, travelScale * .81)
        slowFrames = 0
      }
    }
    renderer.setScale(frameTime ? travelScale : 1)
  }

  // A plane containing a whole tile cannot reject any of its ranges.
  // Keep only the planes cutting the tile for the finer pass.
  const cuts = []
  function collectRanges(tile, planes, runs, first = 0) {
    const { center, half, ranges } = tile
    let active = 0
    for (const plane of planes) {
      const { x, y, z } = plane.normal
      const radius = Math.abs(x) * half.x + Math.abs(y) * half.y + Math.abs(z) * half.z
      const distance = plane.distanceToPoint(center)
      if (distance < -radius) return false
      if (distance < radius) cuts[active++] = plane
    }
    if (!active) {
      runs[0] = first
      runs[1] = tile.mesh.geometry.index.count
      runs.length = 2
      return true
    }
    let n = 0
    next: for (let i = 0; i < ranges.length; i += 7) {
      const start = i === 0 ? 0 : ranges[i - 7]
      if (start < first) continue
      for (let k = 0; k < active; k++) {
        const plane = cuts[k]
        const { x, y, z } = plane.normal
        // A box is outside a plane only if even its farthest corner is.
        if (x * ranges[i + (x > 0 ? 4 : 1)] + y * ranges[i + (y > 0 ? 5 : 2)]
          + z * ranges[i + (z > 0 ? 6 : 3)] + plane.constant < 0) continue next
      }
      // Bridge small gaps to avoid a separate draw for each patch of trees.
      if (n === 0 || start - runs[n - 1] > 352 * 3) {
        runs[n++] = start
        runs[n++] = ranges[i]
      } else runs[n - 1] = ranges[i]
    }
    runs.length = n
    return n > 0
  }

  let haze
  function render(position) {
    renderer.render(scene, camera, position, haze, sun.view, framing)
  }

  function animate(position, now) {
    const train = railway.paint(position, camera, view, 0, now)
    if (motion.step(now, true) || train) render(position)
  }

  function move(position, frameTime, actor, now) {
    resolution(frameTime)
    const distance = position * length
    const direction = routeDirection(position)
    const phase = position < texas ? position / texas : position < 1 ? (position - texas) / (1 - texas) : position % 1
    const arc = Math.sin(phase * Math.PI) ** 2
    const summit = smooth(position, 6.38, 6.97)
    const east = path(distance) * trailScale
    const depthAlongTrail = distance * trailScale
    const turn = direction === -1 ? .19 * (1 - wide) * arc * (1 - smooth(position, 3.37, 3.66)) : 0
    const crossing = railway.framing(position, wide)
    const bearing = lerp(cameraBearing(position) + turn, crossing.bearing, crossing.align)
    // Follow the trail with a low dolly. Limit the vertical lift directly so
    // camera distance and field of view cannot compound the climb.
    const baseRadius = lerp(11.5, 9.3, wide)
    const radius = baseRadius + arc * 1.6
    const restFoot = lerp(.771, .76, wide) + summit * .032
    const foot = restFoot - arc * (.072 - .052 * (1 - smooth(position, .5, 1))) + crossing.foot
    camera.fov = baseFov + arc * 3
    const tangent = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2))
    const restAngle = -.021 + summit * .094 + Math.atan((restFoot - .5) * 2 * restTangent)
    const height = lerp(baseRadius * Math.tan(restAngle) + arc * lerp(2.55, 2.3, wide), crossing.height, crossing.lift)
    const pitch = Math.atan2(height, radius) - Math.atan((foot - .5) * 2 * tangent)
    const lateral = -lerp(.09, .065, wide) * Math.cos(position * Math.PI) * (1 - smooth(position, 5.82, 6.12))
    // Limit the sideways sweep by height so wide screens pass the windmill once.
    const sweep = position >= texas && position < 1 ? .78 / Math.max(1, camera.aspect) : .78
    const side = lateral * (1 - arc) + sweep * direction * arc * Math.cos(phase * Math.PI)
    const shift = radius * tangent * camera.aspect * side * (1 - crossing.align)
    camera.position.set(
      -east + radius * Math.sin(bearing) + shift * Math.cos(bearing),
      slope(distance) + deckHeight(distance) + .05 + height,
      -depthAlongTrail + radius * Math.cos(bearing) - shift * Math.sin(bearing)
    )
    camera.rotation.set(-pitch, bearing, .026 * Math.sin(position * TAU) * arc * direction)
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()
    view.setFromProjectionMatrix(projection.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse))
    feet.set(-east, slope(distance) + deckHeight(distance) + .058, -depthAlongTrail)
    sun.place(position, bearing, camera, feet, view)
    railway.paint(position, camera, view, frameTime, now)
    for (const tile of terrain) {
      const { mesh, firstCaster } = tile
      const { style } = mesh
      style.hidden = !collectRanges(tile, view.planes, style.drawRanges)
      style.cast = mesh.geometry.index.count > firstCaster
        && collectRanges(tile, sun.planes, style.castRanges, firstCaster)
      mesh.visible = !style.hidden || style.cast
    }
    motion.begin()
    landmarks.place(position, view, sun, motion.include)
    silhouette.visible = actor?.cell >= 0 && mask.naturalWidth > 0
    if (silhouette.visible) {
      const h = 2 * radius * tangent * actor.scale * (1 - arc * .13)
      silhouette.style.cell = actor.cell
      silhouette.position.copy(feet)
      silhouette.position.y -= .017
      silhouette.rotation.y = bearing
      silhouette.scale.set(actor.facing * h * 222 / 284, h, 1)
    }
    feet.project(camera)
    haze = .022 - lerp(.007, .004, wide) * arc
    // Project the ridge relative to the resting camera.
    const horizon = (Math.tan(pitch) + .021) / (2 * tangent)
    const yaw = bearing - .12 * (1 - smooth(position, 0, .38))
    const pan = Math.sin(yaw) * (.42 + .36 * smooth(position, .038, .293))
    const lens = { across: .5 + feet.x * .5, down: .5 - feet.y * .5, pan, horizon, arc, summit }
    framing.place(position, lens, motion.include)
    motion.step(now)
    render(position)
    return lens
  }
  function pause() {
    motion.pause()
    railway.pause()
  }
  return { resize, move, animate, prepare, pause }
}
