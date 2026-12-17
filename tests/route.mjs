// node tests/route.mjs — check the walk without a browser or renderer.
import { equal, ok } from 'node:assert/strict'
import { chapterAt, gaitFramesPerUnit, strideFrames, trailPosition, walkDuration, walkPosition } from '../route.js'

// Trailhead, North Texas, UW Foster, Quantum, TD, Travel, Coffee, Summit.
const stops = [0, .5, 1, 2, 3, 5, 6, 7]
for (const [chapter, point] of stops.entries()) {
  equal(trailPosition(chapter), point, `Terrain position of chapter ${chapter}`)
  equal(chapterAt(point), chapter, `Chapter at terrain position ${point}`)
}
equal(chapterAt(4), 4.5, 'The bend is halfway between TD and Travel')
equal(trailPosition(4.5), 4)

equal(strideFrames, 12, 'Frames in each walking strip')
equal(walkDuration(4, 4), 0)
ok(walkPosition(0, 1, .9) > .95, 'Ease through the last few steps')

// Sample at about 60 Hz. Even the fastest part of a walk must fit
// under the sprite's 30 fps cap without dropping any gait frames.
function checkWalk(from, to) {
  const label = `Walk ${from} to ${to}`
  const duration = walkDuration(from, to)
  const start = trailPosition(from)
  const end = trailPosition(to)
  ok(duration > 0 && duration <= 6000, label + ' duration')
  equal(duration, walkDuration(to, from), label + ' reverse duration')
  ok(Math.abs(walkPosition(from, to, 0) - from) < 1e-10, label + ' start')
  const frames = Math.ceil(duration * 60 / 1000)
  const frameSeconds = duration / frames / 1000
  let previous = start
  for (let frame = 1; frame <= frames; frame++) {
    const t = frame / frames
    const chapter = walkPosition(from, to, t)
    const point = trailPosition(chapter)
    ok(Math.abs(walkPosition(to, from, 1 - t) - chapter) < 1e-10, `${label} retracing frame ${frame}`)
    ok(Math.abs(chapterAt(point) - chapter) < 1e-10, `${label} lost its position at frame ${frame}`)
    const expected = start + (end - start) * walkPosition(0, 1, t)
    ok(Math.abs(point - expected) < 1e-10, `${label} changed pace at frame ${frame}`)
    const distance = (point - previous) * Math.sign(to - from)
    const fps = distance * gaitFramesPerUnit / frameSeconds
    ok(fps > 0 && fps <= 30, `${label} at frame ${frame} requires ${fps} gait frames/s`)
    previous = point
  }
  equal(previous, end, label + ' landing')
}

let total = 0
for (let i = 0; i < stops.length - 1; i++) {
  const duration = walkDuration(i, i + 1)
  ok(duration >= 2000 && duration <= (i === 4 ? 6000 : 3500), `Leg ${i} takes ${duration} ms`)
  total += duration
  for (const [from, to] of [[i, i + 1], [i + 1, i]]) {
    checkWalk(from, to)
    checkWalk(walkPosition(from, to, .35), from)
  }
}
ok(total >= 22000 && total <= 25000, `Adjacent walks take ${total} ms`)

// A step can start within the .035 chapter snap tolerance of Foster,
// TD or Travel. Check even short moves across a change in leg length.
for (const stop of [2, 4, 5]) {
  checkWalk(stop - .02, stop + 1)
  checkWalk(stop + .02, stop - 1)
  checkWalk(stop - .02, stop + .02)
}
console.log(`Checked eight stops (${(total / 1000).toFixed(2)} s of walking), both directions, reversals and uneven legs`)
