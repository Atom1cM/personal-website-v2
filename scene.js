import { createWorld } from './world.js'
import { createHiker } from './hiker.js'
import { createSky } from './sky.js'
import { trailPosition } from './route.js'

export function createScene(graphics, terrain, openingPose, schedule, reduced) {
  let width, height
  let resting, animationFrame
  let opening = true, pending
  const { context } = graphics
  const portrait = matchMedia('(max-aspect-ratio: 9/10)')
  const world = createWorld(graphics, repaint, terrain, reduced, animate)
  const sky = createSky(repaint)
  const character = createHiker(openingPose, repaint, reduced)

  // A new model, portrait or restored context takes priority over a
  // stationary animation. All use the trail's single frame scheduler.
  function repaint() {
    resting = undefined
    schedule()
  }
  function animate() {
    animationFrame = true
    schedule()
  }

  function prepare(destination, from = destination) {
    const point = trailPosition(destination)
    world.prepare(point)
    sky.prepare(point)
    character.prepare(destination, from)
  }

  function resize(w, h) {
    resting = undefined
    width = w
    height = h
    world.resize(width, height, portrait.matches)
    character.resize(height)
  }

  function render(position, previous = position, elapsed = 0, now) {
    const still = animationFrame && position === resting && !reduced.matches
    animationFrame = false
    const point = trailPosition(position)
    // A cold driver may accept several frames before displaying the first.
    // Keep the opening pose while the GPU finishes it. Never block input,
    // a change of scene or the arrival of another piece of artwork.
    if (pending) {
      if (still && document.hidden) return
      // The compositor can still stall just after the first draw completes.
      // Let two ordinary frame intervals pass, bounded for slower displays.
      pending.steady = elapsed <= 34 ? pending.steady + 1 : 0
      const ready = position !== pending.position || reduced.matches || now == null || now >= pending.until
        || context.isContextLost() || (pending.steady >= 2
          && context.clientWaitSync(pending.fence, 0, 0) !== context.TIMEOUT_EXPIRED)
      if (ready) {
        context.deleteSync(pending.fence)
        pending = undefined
      } else if (still) return animate()
    }
    if (still) return world.animate(point, now)
    // Restore full resolution before reusing the camera, including when
    // a finger holds the trail still between stops.
    resting = previous === position && !reduced.matches ? position : undefined
    prepare(position, previous)
    const actor = character.step(position, previous)
    const camera = world.move(point, !reduced.matches && previous !== position ? elapsed : 0, actor, now)
    sky.paint(point, width, height, portrait.matches, camera)
    character.place(camera, width, height)
    if (opening) {
      opening = false
      if (animationFrame) {
        const fence = context.fenceSync(context.SYNC_GPU_COMMANDS_COMPLETE, 0)
        if (fence) {
          pending = { fence, position, until: now + 1000, steady: 0 }
          // A restored context cannot query or delete the old sync object.
          context.canvas.addEventListener('webglcontextlost', () => { pending = undefined }, { once: true })
        }
      }
    }
    if (pending) world.pause()
  }

  return { prepare, resize, render, dismiss: world.pause }
}
