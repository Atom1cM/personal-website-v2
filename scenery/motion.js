// Model builders animate their own local pivots in active seconds. After a
// camera move only the models still in the shot can request another frame.
export function createMotion(context, reduced, schedule, repaint) {
  const map = document.querySelector('#map')
  const actors = new WeakMap()
  const visible = []
  let previous, painted, visit = 0

  function pause() {
    previous = painted = undefined
  }
  function wake() {
    pause()
    if (visible.length && !document.hidden && !map.open) repaint()
  }
  map.addEventListener('close', wake)
  document.addEventListener('visibilitychange', wake)
  context.canvas.addEventListener('webglcontextlost', pause)
  reduced.addEventListener('change', wake)

  function begin() {
    visit++
    visible.length = 0
  }

  function include(model) {
    let actor = actors.get(model)
    if (!actor) {
      actor = { animate: model.userData.animate, duration: model.userData.duration ?? Infinity }
      actors.set(model, actor)
    }
    if (actor.visit !== visit - 1) actor.time = 0
    actor.visit = visit
    visible.push(actor)
  }

  function step(now = performance.now(), atRest = false) {
    if (!visible.length) {
      pause()
      return false
    }
    const live = !reduced.matches && !document.hidden && !map.open && !context.isContextLost()
    if (previous !== undefined) now = Math.max(now, previous)
    const dt = live && previous !== undefined ? (now - previous) / 1000 : 0
    previous = live ? now : undefined
    // Small motions like ripples and fire don't need 165 full-scene
    // draws per second. The train always runs at the display's own rate.
    const update = !live || !atRest || painted === undefined || now - painted >= 16
    let running = false
    for (const actor of visible) {
      actor.time = reduced.matches ? 0 : Math.min(actor.duration, actor.time + dt)
      running ||= actor.time < actor.duration
    }
    if (live && running) schedule()
    if (!update && running) return false
    painted = live ? now : undefined
    for (const actor of visible) actor.animate(actor.time)
    return true
  }
  return { begin, include, step, pause }
}
