import { Box3, Group, Vector3 } from 'three'
import { length, lerp, path, smooth, smoothBand, TAU, trailScale } from './route.js'
import { metalwork, surface } from './railway-geometry.js'
import { east, recess, viaduct, west } from './railway-bridge.js'
import { coach, coachLength, locomotive } from './railway-train.js'

function steam() {
  const { face, mesh } = metalwork()
  // Warm white folds above blue-grey undersides. Three intersecting lobes
  // expand as they rise and break into smaller wisps behind the cab.
  const sides = 9
  const levels = [[-.84, .21], [-.61, .76, 0xb7cbc2], [-.15, 1, 0xd7dfcb],
    [.53, .82, 0xfff5d5], [.88, .44, 0xfffbe7], [.99, .04, 0xfffae4]]
  for (const [x, y, z, r] of [[0, 0, 0, .98], [-.85, -.22, -.17, .72], [.63, -.27, .45, .62]]) {
    let last
    for (let j = 0; j < levels.length; j++) {
      const [h, radius, ink] = levels[j]
      const ring = []
      for (let i = 0; i <= sides; i++) {
        const theta = i * TAU / sides + j * .19
        ring.push([x + Math.cos(theta) * radius * r, y + h * r, z + Math.sin(theta) * radius * r])
        if (last && i) face(ink, [last[i - 1], last[i], ring[i], ring[i - 1]], .93, 1.05)
      }
      last = ring
    }
  }
  return mesh(false)
}

export function buildRailway(scene, crossing, castsShadow) {
  const train = new Group()
  const track = new Group().add(train)
  track.rotation.y = .41
  track.position.set(...crossing)
  track.updateMatrix()
  track.matrixAutoUpdate = false
  scene.add(track)
  // The track and its masonry never move. Cache each section's world
  // bounds once, including the mirrored tunnel on the west bank.
  const arches = viaduct().map(arch => {
    track.add(arch)
    arch.updateMatrix()
    arch.matrixAutoUpdate = false
    const bounds = arch.geometry.boundingBox.clone().applyMatrix4(arch.matrix).applyMatrix4(track.matrix)
    return { arch, bounds }
  })
  const engine = locomotive()
  const vapour = steam()
  const clouds = Array.from({ length: 8 }, () => surface(vapour.geometry, vapour.style))
  engine.unit.add(...clouds)
  const cars = Array.from({ length: 4 }, (_, i) => coach(i, i === 3))
  train.add(engine.unit, engine.tender, ...cars)
  const home = (-path(3 * length) * trailScale - crossing[0]) / Math.cos(track.rotation.y)
  const engineBounds = new Box3(new Vector3(-2.14, 0, -.56), new Vector3(3, 2.25, .56))
  const trainBox = new Box3()
  function visibleOrCasting(part, view, bounds) {
    const visible = view.intersectsBox(bounds)
    const cast = castsShadow(bounds)
    if (part.style) {
      part.style.hidden = !visible
      part.style.cast = cast
    }
    return visible || cast
  }
  function placeCar(view, part, x, front, back, bounds = part.geometry.boundingBox) {
    // Each section translates along the track. Only its children rotate or scale.
    part.position.x = x
    part.visible = x + back > exit && x + front < entry &&
      visibleOrCasting(part, view, trainBox.copy(bounds).translate(part.position).applyMatrix4(track.matrix))
  }
  const firstCoach = 3.29
  const entry = east + recess
  const exit = west - recess
  const start = entry + 2.14
  const finish = exit - firstCoach - cars.length * coachLength
  const loop = start - finish
  let opacity = 1
  function tint(part) {
    if (part.style) part.style.opacity = opacity
  }

  function move(position, camera, view, time) {
    track.visible = position > 2.07 && position < 3.68
    if (!track.visible) return false
    // The masonry stays planted. Clear the haze while it is still behind
    // the mill and firs, before the locomotive leaves the eastern tunnel.
    const visibility = smooth(position, 2.07, 2.235) ** 2
    if (opacity !== visibility) {
      opacity = visibility
      track.traverse(tint)
    }
    for (const { arch, bounds } of arches) arch.visible = visibleOrCasting(arch, view, bounds)
    // The near end of the bridge already magnifies motion. Keep the speed
    // within 25% of cruising speed so the last windows and the returning
    // wheel spokes stay readable. The whole train rolls the same distance.
    const phase = time / 24
    const distance = loop * (phase - .25 * Math.sin(phase * TAU) / TAU)
    const arrival = home + lerp(.5, -2.91, smooth(camera.aspect, .69, 2.23))
    // The uphill walk reveals the engine through the eastern portal.
    // Ease it once, independently of the camera's own acceleration.
    const approach = position < 3 ? smooth(-time, .58, 3.61) : 0
    const front = lerp(arrival - distance, start, approach)
    const offset = front - Math.floor((front - finish) / loop) * loop
    placeCar(view, engine.unit, offset, -2.14, 1.8, engineBounds)
    placeCar(view, engine.tender, offset, 1.66, 3.33)
    for (let i = 0; i < cars.length; i++) {
      placeCar(view, cars[i], offset + firstCoach + coachLength * i, -.23, coachLength)
    }
    if (!engine.unit.visible) return engine.tender.visible || cars.some(car => car.visible)
    engine.roll(arrival - front)
    // A shorter, flatter plume leaves room for the text as the camera
    // closes in. It expands again for the view from beneath the bridge.
    const breeze = smoothBand(position, 2.97, 3.145, 3.15, 3.35)
    const plume = 1 - .51 * breeze * smooth(camera.aspect, .57, .97)
    for (let i = 0; i < clouds.length; i++) {
      const t = (time * 2.63 + i) / clouds.length
      const age = t - Math.floor(t)
      const puff = clouds[i]
      const x = -1.206 + 3.53 * plume * age ** 1.46
      const open = smoothBand(offset + x, west, west + .8, east - .8, east)
      // A recycled puff starts inside the rim instead of flashing into
      // view at full width against the dark tunnel.
      const birth = smooth(age, 0, .035)
      const size = open * plume * birth * (.069 + .153 * smooth(age, 0, .4)) * (1 - smooth(age, .59, 1))
      puff.visible = size > .002
      const lift = .312 * (1 - Math.exp(-age * 8)) + .027 * Math.sin(age * TAU * 2 + i)
      puff.position.set(x, lerp(1.66, 1.69 + plume * lift, birth), Math.cos(age * 8 + i) * .06)
      puff.scale.set(size * (1 + age * 1.83), size, size)
      puff.rotation.z = .14 * Math.sin(time * 1.5 + i) + .2
    }
    return true
  }
  return { move, get visible() { return track.visible } }
}
