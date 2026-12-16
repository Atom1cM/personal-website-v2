// node tests/scenery.mjs — exercise the lazy builders without a DOM or WebGL.
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { isDeepStrictEqual } from 'node:util'
import { Box3, Plane, Triangle, Vector3 } from 'three'
import { loadScenery, placements } from '../art.js'

// framing.js places these separately from the landmarks along the trail.
const framing = [
  'seattle', 'gate', 'bay', 'cherry', 'fir', 'maple', 'cypress',
  'fern', 'paintbrush', 'bluebonnets', 'lupines', 'poppies', 'daisies', 'sedges', 'lilies', 'mushrooms'
]
const names = new Set([...placements.map(([name]) => name), ...framing])
const animated = new Set()

function pose(name, model) {
  model.updateMatrixWorld(true)
  const parts = []
  model.traverse(part => {
    assert.ok(part.matrixWorld.elements.every(Number.isFinite), name + ' has a non-finite transform')
    if (part !== model && part.geometry) parts.push(part.matrixWorld.toArray())
  })
  return { root: model.matrixWorld.toArray(), parts }
}

function geometry(name, model) {
  const hash = createHash('sha256')
  const bounds = new Box3()
  const face = new Triangle()
  const corners = [face.a, face.b, face.c]
  let plane, depth = 0, painted = false
  model.traverse(part => {
    assert.ok(!part.isSprite && !part.material && !part.style?.image, name + ' uses a sprite or texture')
    if (!part.geometry) return
    const { attributes: { position, color, uv }, index } = part.geometry
    assert.ok(!uv && part.style, name + ' must use the vertex painter')
    assert.ok(position?.itemSize === 3 && position.array instanceof Float32Array &&
      position.array.every(Number.isFinite), name + ' has invalid XYZ positions')
    assert.ok(color?.itemSize === 3 && color.normalized && color.array instanceof Uint8Array &&
      color.count === position.count, name + ' needs normalized RGB bytes per vertex')
    assert.ok(index?.itemSize === 1 && (index.array instanceof Uint16Array || index.array instanceof Uint32Array) &&
      index.count > 0 && index.count % 3 === 0 && index.array.every(i => i < position.count),
    name + ' has invalid triangle indices')
    painted ||= color.array.some((value, i) => value !== color.array[i % 3])
    hash.update(position.array).update(color.array).update(index.array)

    // A tilted card can fill all three axes. Check distance from a real
    // triangle across the assembly, allowing flat parts such as bay water.
    for (let i = 0; i < index.count; i++) {
      const p = corners[i % 3].fromBufferAttribute(position, index.array[i]).applyMatrix4(part.matrixWorld)
      bounds.expandByPoint(p)
      if (plane) depth = Math.max(depth, Math.abs(plane.distanceToPoint(p)))
      else if (i % 3 === 2 && face.getArea() > 1e-6) plane = face.getPlane(new Plane())
    }
  })
  const size = bounds.getSize(new Vector3())
  assert.ok(Math.min(size.x, size.y, size.z) > .02 && depth > .01, name + ' lacks 3D geometry')
  assert.ok(painted, name + ' has no variation in vertex colors')
  return hash.digest('hex')
}

for (const name of names) {
  const module = await loadScenery(name)
  const create = module.create || module.createGate || module.createBay
  const model = create(name)
  assert.ok(model?.isObject3D, name + ' did not build')
  const rest = pose(name, model)
  const buffers = geometry(name, model)
  const copy = create(name)
  assert.ok(copy !== model, name + ' reused its scene object')
  assert.deepEqual(pose(name, copy), rest, name + ' changed pose on rebuild')
  assert.equal(geometry(name, copy), buffers, name + ' changed geometry on rebuild')

  if (!model.userData.animate) continue
  animated.add(name)
  function sample(actor, seconds) {
    actor.userData.animate(seconds)
    const { root, parts } = pose(name, actor)
    assert.deepEqual(root, rest.root, name + ' moved its placement root')
    return parts
  }
  // The squirrel waits until 2.5 seconds before eating.
  const times = [.75, 2.1, 3.05]
  const frames = times.map(t => sample(model, t))
  assert.ok(frames.some(parts => !isDeepStrictEqual(parts, rest.parts)), name + ' has no moving geometry')
  assert.deepEqual(pose(name, copy), rest, name + ' moved a second instance')
  assert.deepEqual(sample(model, 0), rest.parts, name + ' failed to reset for reduced motion')
  for (let i = times.length - 1; i >= 0; i--) {
    assert.deepEqual(sample(model, times[i]), frames[i], name + ' depends on playback order')
    assert.deepEqual(sample(copy, times[i]), frames[i], name + ' changed animation on rebuild')
  }
}

for (const name of ['trail', 'squirrel', 'windmill', 'mill', 'cascade', 'ducks', 'boathouse', 'latte', 'fire', 'bay']) {
  assert.ok(animated.has(name), name + ' lost its animation')
}
console.log(`Checked ${names.size} scenery models including ${animated.size} animations`)
