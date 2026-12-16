// node tests/route.mjs — check the walk without a browser or renderer.
import assert from 'node:assert/strict'
import { chapterAt, trailPosition, walkDuration, walkPosition } from '../route.js'

// Trailhead, North Texas, UW Foster, Quantum, TD, Travel, Coffee, Summit.
const stops = [0, .5, 1, 2, 3, 5, 6, 7]
for (const [chapter, point] of stops.entries()) {
  assert.equal(trailPosition(chapter), point, `Terrain position of chapter ${chapter}`)
  assert.equal(chapterAt(point), chapter, `Chapter at terrain position ${point}`)
}
assert.equal(chapterAt(4), 4.5, 'The lookout is halfway between TD and Travel')
assert.equal(trailPosition(4.5), 4)

// Sample at about 60 Hz. Eight 12-frame strides per terrain unit must
// fit under the hiker's 30 fps cap even at the fastest part of the walk.
function checkWalk(from, to) {
  const label = `Walk ${from} to ${to}`
  const duration = walkDuration(from, to)
  const start = trailPosition(from)
  const end = trailPosition(to)
  assert.ok(duration > 0 && duration < 9000, label + ' duration')
  assert.ok(Math.abs(walkPosition(from, to, 0) - from) < 1e-10, label + ' start')
  const frames = Math.ceil(duration * 60 / 1000)
  const frameSeconds = duration / frames / 1000
  let previous = start
  for (let frame = 1; frame <= frames; frame++) {
    const t = frame / frames
    const chapter = walkPosition(from, to, t)
    const point = trailPosition(chapter)
    assert.ok(Math.abs(chapterAt(point) - chapter) < 1e-10, `${label} lost its position at frame ${frame}`)
    const expected = start + (end - start) * walkPosition(0, 1, t)
    assert.ok(Math.abs(point - expected) < 1e-10, `${label} changed pace at frame ${frame}`)
    const distance = (point - previous) * Math.sign(to - from)
    const fps = distance * 96 / frameSeconds
    assert.ok(fps > 0 && fps <= 30, `${label} at frame ${frame} requires ${fps} gait frames/s`)
    previous = point
  }
  assert.equal(previous, end, label + ' landing')
}
for (let i = 0; i < stops.length - 1; i++) {
  checkWalk(i, i + 1)
  checkWalk(i + 1, i)
  assert.equal(walkDuration(i, i + 1), walkDuration(i + 1, i))
}
assert.equal(walkDuration(4, 5), 8800)

// A step within the .035 chapter snap tolerance can start just shy of
// TD or Travel. Keep the same easing over ground as the leg lengths change.
checkWalk(3.98, 5)
checkWalk(5.02, 4)
console.log('Checked eight stops, both directions of each walk and steps across uneven legs')
