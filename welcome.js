// Both originals share the same lens centres. Only the greeting has a raised sleeve.
const beats = [
  // ms, shoulder, elbow, wrist (degrees, relative to the previous joint)
  [0,    0,    0,    0],
  [120,  2,   -1,   -3],
  [350, -7,    9,   16],
  [590, -3,   -1,   -6],
  [820, -6,    8,   13],
  [1040,-1,   -1,   -3],
  [1210, 0.5,  0.6,  1.5],
  [1370, 0,    0,    0]
]
function angle(ms, joint) {
  const time = ms - (joint - 1) * 24
  if (time <= 0) return 0
  for (let i = 1; i < beats.length; i++) {
    const a = beats[i - 1], b = beats[i]
    if (time > b[0]) continue
    const u = (time - a[0]) / (b[0] - a[0])
    return a[joint] + (b[joint] - a[joint]) * u * u * (3 - 2 * u)
  }
  return 0
}

export function makeWelcome(figure, poses, reduced, map) {
  const canvas = document.createElement('canvas')
  const width = 372, height = 476
  canvas.setAttribute('aria-hidden', 'true')
  canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;pointer-events:none'
  let c
  try { c = canvas.getContext('2d') } catch { return () => {} }
  if (!c || typeof Path2D === 'undefined') return () => {}
  const sheet = new Image()
  // Cut up to the inked edge of the original sweater and the tuft behind his cheek.
  const cut = new Path2D('M418 239L416 249L410 254C405 263 395 272 384 282C383 290 382 293 379.8 298.8C382.6 306 387.4 324 367 316.5C349 331 333 334 321.4 341C328.5 354 334 377 337.5 391C344 413 343 435 343 452L342.8 472H510V239Z')
  const sx = width / 510, sy = height / 652
  function rotate(x, y, degrees) {
    c.translate(x * sx, y * sy)
    c.rotate(degrees * Math.PI / 180)
    c.translate(-x * sx, -y * sy)
  }
  function tile(x, y, w, h, left, top) {
    c.drawImage(sheet, x, y, w, h, left, top, w, h)
  }
  function wave(ms) {
    c.save()
    c.scale(sx, sy)
    c.globalCompositeOperation = 'destination-out'
    c.fill(cut)
    c.restore()
    // Work from front to back, so the chest hides the shoulder and the cuff hides the palm.
    c.save()
    c.globalCompositeOperation = 'destination-over'
    c.save()
    rotate(322, 366, angle(ms, 1))
    c.save()
    rotate(359, 402, angle(ms, 2))
    tile(192, 0, 112, 102, 226, 238)
    rotate(412, 345, angle(ms, 3))
    tile(86, 0, 102, 100, 260, 176)
    c.restore()
    tile(86, 104, 60, 60, 220, 241)
    c.restore()
    tile(0, 0, 82, 180, 232, 171)
    c.restore()
  }

  let last = -1, greeted = false, nextBlink = 0
  let frame, timer, active, ticket = 0
  function cancel() {
    ticket++
    clearTimeout(timer)
    cancelAnimationFrame(frame)
    canvas.remove()
    if (active) active.style.removeProperty('opacity')
    active = null
  }
  reduced.addEventListener('change', cancel)
  document.addEventListener('visibilitychange', cancel)
  return function settled(index) {
    const pose = index === 0 ? poses.hello : index > 0 && index < 7 ? poses.walk : null
    if (reduced.matches || !pose?.naturalWidth || pose.hidden) index = -1
    if (index === last) return
    last = index
    cancel()
    if (index < 0 || document.hidden || map.open) return
    const greeting = index === 0 && !greeted
    if (!greeting && performance.now() < nextBlink) return
    if (!sheet.src) sheet.src = new URL('./assets/level/welcome.webp', import.meta.url).href
    const id = ticket
    const unavailable = () => id !== ticket || map.open || reduced.matches || document.hidden || pose.hidden || figure.classList.contains('walking')
    timer = setTimeout(async () => {
      try { await sheet.decode() } catch { return }
      if (unavailable()) return
      // Keep enough detail for the moving arm without undersampling the
      // portrait when the browser composites it at small display sizes.
      const scale = Math.min(1, 1.5 * devicePixelRatio * figure.clientHeight / height)
      canvas.width = Math.round(width * scale)
      canvas.height = Math.round(height * scale)
      c.scale(canvas.width / width, canvas.height / height)
      c.imageSmoothingQuality = 'high'
      const start = performance.now()
      greeted ||= greeting
      nextBlink = start + 18000
      function draw(now) {
        const ms = now - start
        if (unavailable() || ms >= (greeting ? 1418 : 178)) return cancel()
        try {
          if (c.isContextLost?.()) return cancel()
          paint(ms)
        } catch {
          cancel()
          return
        }
        frame = requestAnimationFrame(draw)
      }
      function paint(ms) {
        c.clearRect(0, 0, width, height)
        c.drawImage(pose, 0, 0, width, height)
        if (greeting) wave(ms)
        const blink = ms - (greeting ? 285 : 0)
        if (blink >= 0 && blink < 178) {
          const x = blink < 32 || blink >= 132 ? 150 : 188
          tile(x, 106, 34, 42, 158, 160)
          tile(x, 106, 34, 42, 232, 160)
        }
        if (!active) {
          figure.append(canvas)
          active = pose
          pose.style.opacity = '0'
        }
      }
      draw(start)
    }, greeting ? 320 : 850)
  }
}
