import { Frustum, Matrix4, OrthographicCamera, Vector3 } from 'three'
import { solarAngle, nightfall } from './route.js'

// Keep the key light on the sun's side of the screen through each camera
// turn. The higher midday sun gives the walker a shorter shadow.
export function createSun() {
  // Spend the shadow map on the foreground folds and contacts. The
  // distant groves fade into their painted occlusion before the horizon.
  const light = new OrthographicCamera(-14, 14, 13.5, -13.5, .1, 82)
  const center = new Vector3()
  const ray = new Vector3()
  const frustum = new Frustum()
  const casters = new Frustum()
  const matrix = new Matrix4()
  const view = new Matrix4()

  function place(position, bearing, camera, walker, visible) {
    const phase = solarAngle(position)
    const altitude = Math.sin(phase) + nightfall(position) * .43
    const side = .74 * Math.cos(phase)
    const depth = .71 + .04 * altitude
    const x = Math.sin(bearing)
    const z = Math.cos(bearing)
    center.copy(walker)
    center.x -= x * 3.5
    center.z -= z * 3.5
    ray.set(z * side - x * depth, .98 + 1.4 * altitude, -x * side - z * depth).normalize()
    light.position.copy(center).addScaledVector(ray, 42)
    light.lookAt(center)
    light.updateMatrixWorld()
    matrix.multiplyMatrices(light.projectionMatrix, light.matrixWorldInverse)
    frustum.setFromProjectionMatrix(matrix)
    view.multiplyMatrices(matrix, camera.matrixWorld)

    // A caster may lie offscreen between any visible point and the sun.
    // Tilt camera planes facing away from the sun parallel to its rays by
    // adding a positive multiple of the most sun-facing plane.
    const facing = visible.planes.reduce((a, b) => a.normal.dot(ray) > b.normal.dot(ray) ? a : b)
    const rise = facing.normal.dot(ray)
    for (const plane of casters.copy(visible).planes) {
      const tilt = Math.max(0, -plane.normal.dot(ray) / rise)
      plane.normal.addScaledVector(facing.normal, tilt)
      // Both shadow filters reach under .22 world units, including the
      // receiver's slope correction. Pad in the tilted plane's units.
      plane.constant += facing.constant * tilt + .25 * plane.normal.length()
    }
  }
  // A moving coach can cast a visible shadow just beyond the camera.
  // Use the same padded light volume as the terrain when testing its box.
  function castsShadow(bounds) {
    return casters.intersectsBox(bounds) && frustum.intersectsBox(bounds)
  }
  return { place, view, castsShadow, planes: [...frustum.planes, ...casters.planes] }
}
