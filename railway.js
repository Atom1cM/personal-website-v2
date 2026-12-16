import { length, lerp, path, slope, smooth, smoothBand, trailScale } from './route.js'
import { loadRailway } from './art.js'

// Keep the central span directly over the trail. The camera sightline and
// the stonework use the same point, including when walking back downhill.
const pass = 3 * length + 5.05 / trailScale
const crossing = [-path(pass) * trailScale, 3.04, -pass * trailScale]
const ordinary = { bearing: 0, height: 0, align: 0, lift: 0, foot: 0 }

function framing(position, wide) {
  if (position <= 2.56 || position >= 3.91) return ordinary
  const distance = position * length
  const lift = smoothBand(position, 2.56, 3, 3.60, 3.90)
  const align = smoothBand(position, 3.27, 3.49, 3.62, 3.91)
  // Lower the dolly below the crown, then turn through the opening before
  // picking up the normal mountain climb. Keep the walker in the same frame.
  const bearing = Math.atan2(path(distance) - path(pass), distance - pass)
  const eye = lerp(lerp(1.68, 1.24, wide), 1.96, smooth(position, 3.04, 3.55))
  // Hold the sky above the engine while the TD caption lifts away.
  const tilt = smoothBand(position, 2.977, 3.143, 3.143, 3.373)
  return {
    lift, align, bearing,
    height: eye - slope(distance) - .05,
    foot: lift * lerp(.022, .038, wide) * (1 - smooth(position, 3.06, 3.35))
      + .052 * wide * tilt
  }
}

export function createRailway(scene, camera, view, repaint, castsShadow) {
  const nearby = position => position >= 2.03 && position <= 3.84
  let lastPosition, attempted, requested, model, time
  let trainVisible = true

  function prepare(position) {
    if (attempted || !nearby(position)) return
    attempted = true
    if (requested) return
    requested = true
    loadRailway().then(({ buildRailway }) => {
      model = buildRailway(scene, crossing, castsShadow)
      repaint()
    }).catch(error => {
      requested = false
      console.warn('Unable to build the railway.', error)
    })
  }

  function paint(position, dt, reduced) {
    if (!model) {
      // The camera can also land back at the origin when a shortcut
      // cancels a prepared walk before its first movement frame.
      const leaving = position < 3 ? position < lastPosition : position > lastPosition
      if ((leaving || position === lastPosition) && !nearby(position)) attempted = false
      lastPosition = position
      return
    }
    // Leave enough lead for a 5.2 s walk from either side to run on the
    // display clock. Only shortened walks need the catch-up below.
    const remaining = Math.abs(position - 3)
    if (reduced) time = 0
    else time = time === undefined ? -4.9 * remaining : time + dt
    if (time < 0) time = Math.max(time, -8 * remaining - .25)
    const visible = model.move(position, camera, view, time)
    if (!model.visible) time = undefined
    // Draw once to clear the last coach and its shadow from the bridge.
    const changed = visible || trainVisible
    trainVisible = visible
    return changed
  }
  return { prepare, framing, paint, get visible() { return model?.visible } }
}
