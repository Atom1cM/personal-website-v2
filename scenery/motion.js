// Model builders animate their own local pivots in active seconds. After a
// camera move only the models still in the shot can request another frame.
export function createMotion(context, reduced, schedule, repaint, railway) {
  const map = document.querySelector('#map')
  const actors = new WeakMap()
  const visible = []
  let previous, painted, visit = 0

  function pause() {
    previous = painted = undefined
  }
  function wake() {
    pause()
    if (document.hidden || map.open) return
    if (visible.length) repaint()
    else if (railway.visible && !reduced.matches && !context.isContextLost()) schedule()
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

  function step(position, now = performance.now(), atRest = false) {
    const live = !reduced.matches && !document.hidden && !map.open && !context.isContextLost()
    // A shortcut can render just ahead of the next display timestamp.
    if (previous !== undefined) now = Math.max(now, previous)
    const dt = live && previous !== undefined ? (now - previous) / 1000 : 0
    const train = railway.paint(position, dt, reduced.matches)
    previous = live && (visible.length || railway.visible) ? now : undefined
    // Keep the train on the display clock even through the tunnel.
    // At rest, skip more draws for looping scenery on fast displays.
    // Keep short wildlife visits at their usual cadence through the last pose.
    let interval = dt < .018 ? 24 : 16
    let running = false
    for (const actor of visible) {
      if (actor.duration !== Infinity && actor.time < actor.duration) interval = 16
      if (reduced.matches) actor.time = 0
      else if (painted !== undefined) actor.time = Math.min(actor.duration, actor.time + dt)
      running ||= actor.time < actor.duration
    }
    if (live && (running || railway.visible)) schedule()
    if (running && live && atRest && painted !== undefined && now - painted < interval) return train
    painted = live && visible.length ? now : undefined
    for (const actor of visible) actor.animate(actor.time)
    return train || visible.length > 0
  }
  return { begin, include, step, pause }
}
