// Optional sustained check against a local production preview. Let each view
// run alone through the last carriage and the next departure from the tunnel.
import assert from 'node:assert/strict'
import { chromium } from 'playwright-core'
import { coach, locomotive } from '../railway-train.js'

const base = process.env.TRAIL_URL || 'http://127.0.0.1:4186/'
const channel = process.env.BROWSER_CHANNEL || 'msedge'
const parts = {
  engine: locomotive().unit.children[0].geometry.index.count,
  tail: coach(3, true).geometry.index.count
}
assert.notEqual(parts.engine, parts.tail)

// Observe actual color passes. Shadow draws and the intentional rest while
// the track is empty must not count as duplicate or dropped train frames.
function observe({ engine, tail }) {
  const gl = WebGL2RenderingContext.prototype
  const { clear, drawElements, uniformMatrix4fv } = gl
  const frames = window.railFrames = []
  let tick, color, matrix, departing, returned
  requestAnimationFrame(function sample(t) {
    if (tick?.tail != null && tick.engine == null) departing = true
    if (departing && tick.engine != null) returned ??= tick.t
    if (t - returned >= 3000) window.crossingDone = true
    tick = { t, draws: 0 }
    frames.push(tick)
    requestAnimationFrame(sample)
  })
  // The painter submits each part's model-view transform before its draw.
  // Read its horizontal position without synchronously querying the GPU.
  gl.uniformMatrix4fv = function (...args) {
    matrix = args[2]
    return uniformMatrix4fv.apply(this, args)
  }
  gl.clear = function (mask) {
    color = tick && (mask & this.COLOR_BUFFER_BIT) && this.canvas.classList.contains('terrain')
    if (color) tick.draws++
    return clear.call(this, mask)
  }
  gl.drawElements = function (mode, count, type, offset) {
    if (color) {
      if (count === engine) tick.engine = matrix[12]
      if (count === tail) tick.tail = matrix[12]
    }
    return drawElements.call(this, mode, count, type, offset)
  }
}

function measure(label, frames) {
  assert.ok(frames.length > 1, label + ' did not render')
  const gaps = frames.slice(1).map(({ t }, i) => t - frames[i].t).sort((a, b) => a - b)
  const ms = q => gaps[Math.floor(q * (gaps.length - 1))].toFixed(1)
  const missing = frames.filter(f => f.draws === 0).length
  const duplicate = frames.filter(f => f.draws > 1).length
  const rate = 1000 * (frames.length - 1 - missing) / (frames.at(-1).t - frames[0].t)
  console.log(`${label}  ${frames.length} callbacks, ${rate.toFixed(1)} updates/s, ` +
    `median ${ms(.5)} ms, p95 ${ms(.95)} ms, worst ${ms(1)} ms, ${missing} missed, ${duplicate} duplicate`)
  assert.equal(missing, 0, label + ' missed animation callbacks')
  assert.equal(duplicate, 0, label + ' redrew within the same callback')
  for (const part of ['engine', 'tail']) {
    const positions = frames.filter(f => f[part] != null)
    for (let i = 1; i < positions.length; i++) {
      const prev = positions[i - 1], next = positions[i]
      if (next.t > prev.t) assert.ok(next[part] < prev[part], `${part} stalled or reversed at ${next.t} ms`)
    }
  }
}

async function crossing(browser, width, height, deviceScaleFactor) {
  const page = await browser.newPage({
    viewport: { width, height }, deviceScaleFactor, isMobile: width < 600,
    hasTouch: width < 600, reducedMotion: 'no-preference'
  })
  const errors = []
  page.on('pageerror', e => errors.push(e.message))
  await page.addInitScript(observe, parts)
  await page.goto(new URL('#td', base).href)
  await page.waitForSelector('html.trail:not(.starting) #td:visible')
  await page.waitForFunction(() => window.crossingDone, null, { timeout: 45000 })
  // Ignore the partially observed callback at each end.
  const frames = await page.evaluate(() => window.railFrames.slice(0, -1))
  await page.close()
  assert.deepEqual(errors, [])
  const first = frames.findIndex(f => f.engine != null)
  // The cold opening holds its first pose while the GPU catches up. Report
  // that separately and measure every callback once the train moves.
  const moving = frames.findIndex((f, i) => i > first && f.engine != null && f.engine !== frames[first].engine)
  const tail = frames.findIndex(f => f.tail != null && f.engine == null)
  const next = frames.findIndex((f, i) => i > tail && f.engine != null)
  const last = frames.slice(0, next).findLastIndex(f => f.tail != null)
  assert.ok(first >= 0 && first < moving && moving < tail && tail <= last && last < next, 'Incomplete train pass')
  console.log(`${width} × ${height}, pixel ratio ${deviceScaleFactor}`)
  const hold = frames[moving].t - frames[first].t
  const step = frames[first].engine - frames[moving].engine
  // With a 24-second loop even peak speed stays below three units/s.
  // Charging the opening hold to the first step would jump many frames.
  const interval = frames[moving].t - frames[moving - 1].t
  assert.equal(frames[moving - 1].engine, frames[first].engine, 'Missing opening pose before departure')
  assert.ok(step > 0 && step <= .003 * interval + 1e-5, 'The first step exceeded one frame of travel')
  console.log(`Opening pose ${hold.toFixed(1)} ms, first step ${step.toFixed(4)} scene units`)
  measure('First crossing', frames.slice(moving, last + 1))
  measure('Engine return', frames.slice(next))
}

const browser = await chromium.launch({ channel })
try {
  console.log(channel, browser.version())
  await crossing(browser, 1440, 900, 1)
  await crossing(browser, 390, 844, 2)
} finally {
  await browser.close()
}
