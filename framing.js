import { Group, PerspectiveCamera } from 'three'
import { requestModel } from './art.js'
import { lerp, smooth, texas } from './route.js'

// The edge of the lens crops each botanical model at a particular height.
// Width is one local unit. CSS handles insets, svh and the space around UI.
const plants = [
  [0, 'fern', 'ground', 336],
  [0, 'paintbrush', 'ground right', 320],
  [texas, 'bluebonnets', 'ground', 355],
  [1, 'cherry', 'bough', 390],
  [2, 'fir', 'bough right reverse', 390],
  [2, 'sedges', 'ground right reverse bank', 412],
  [3, 'maple', 'bough', 390],
  [4, 'lupines', 'ground', 355],
  [5, 'lilies', 'ground', 198, 360],
  [5, 'sedges', 'ground right reverse', 412],
  [6, 'mushrooms', 'ground right', 340],
  [7, 'poppies', 'ground', 344],
  [7, 'daisies', 'ground right', 348],
  [7, 'cypress', 'coast right', 309]
]

function layer() {
  return { scene: new Group(), camera: new PerspectiveCamera(), opacity: 0 }
}

export function createFraming(repaint) {
  const foreground = layer()
  const distant = layer()
  const cities = [{ name: 'seattle' }, { name: 'gate' }, { name: 'bay' }]
  const stage = document.querySelector('.stage')
  const canopy = matchMedia('(min-height: 560px) and ((aspect-ratio > 9/10) or (min-height: 631px))')
  const foliage = plants.map(([stop, name, style, h, w = 464]) => {
    const guide = document.createElement('span')
    guide.className = 'foliage ' + style + ' ' + name
    guide.setAttribute('aria-hidden', 'true')
    guide.style.aspectRatio = w + ' / ' + h
    stage.append(guide)
    return {
      stop, name, guide, upper: style.includes('bough'),
      flip: style.includes('reverse') ? -1 : 1, side: style.includes('right') ? 1 : -1
    }
  })
  let width, height, narrow, focus

  function plant(item, model) {
    model.visible = false
    foreground.scene.add(model)
  }
  function build(item, model) {
    model.visible = false
    distant.scene.add(model)
  }
  function prepare(position) {
    for (const item of foliage) {
      const close = Math.abs(position - item.stop) <= .44 && (!item.upper || canopy.matches)
      requestModel(item, close, plant, repaint)
    }
    for (const item of cities) {
      const close = item.name === 'seattle' ? Math.abs(position - 1) < .85 : position > 6
      requestModel(item, close, build, repaint)
    }
  }

  function resize(w, h, portrait) {
    width = w
    height = h
    narrow = portrait
    for (const item of foliage) item.box = item.guide.getBoundingClientRect()
    const camera = foreground.camera
    camera.fov = 32
    camera.aspect = w / h
    focus = h / (2 * Math.tan(camera.fov * Math.PI / 360))
    camera.near = focus * .5
    camera.far = focus * 1.5
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()
  }

  function near(position) {
    foreground.opacity = 0
    for (const { stop, name, model, box, upper, flip, side } of foliage) {
      if (!model) continue
      const delta = position - stop
      const spacing = position < 1 ? .62 : 1
      const passage = smooth(Math.abs(delta), 0, (delta < 0 ? .33 : .28) * spacing)
      model.visible = box.width > 0 && passage < 1 && (!upper || canopy.matches)
      if (!model.visible) continue
      foreground.opacity = 1
      const cypress = name === 'cypress'
      const reach = cypress ? 1 : 1 + (delta > 0 ? .17 : -.15) * passage
      const x = box.left - width / 2 + box.width * (.5 + side * passage * (cypress ? 1.1 : 1.23))
      const y = height / 2 - box.bottom - box.height * passage * (cypress ? 0 : upper ? -.36 : .46)
      // Moving toward the lens gives the closest leaves a little more
      // parallax than the twigs behind them, even within the same plant.
      model.position.set(x / reach, y / reach, -focus / reach)
      model.scale.set(box.width * flip, box.width, box.width)
      model.rotation.y = side * passage * .24
    }
  }

  function far(position, { pan, horizon, summit }, animate) {
    const { camera } = distant
    const delta = Math.abs(1 - position)
    const vista = smooth(position, 6.24, narrow ? 6.6 : 6.66)
    const seattle = delta < .44
    distant.opacity = seattle ? 1 - smooth(delta, .1, .44) : Math.min(1, vista * 4)
    if (!distant.opacity) return
    for (const { name, model } of cities) {
      if (!model) continue
      model.visible = (name === 'seattle') === seattle
      if (model.visible && model.userData.animate) animate(model)
    }
    const aspect = camera.aspect = width / height
    camera.near = .06
    camera.far = 90
    if (seattle) {
      // Anchor the Needle between the snowy peak and the left cherry tree.
      // An off-axis lens lets the city travel behind the campus on the bend.
      const frame = smooth(aspect, .5, 1.6)
      const limit = lerp(.435, .61, smooth(height, 450, 550))
      const breadth = Math.min(aspect * lerp(.6, .38, frame), lerp(.32, limit, smooth(aspect, .9, 1)))
      const x = lerp(.127, .26, frame) + .78 * (pan - Math.SQRT1_2 * .78)
      const y = .505 - .023 * frame - horizon * .67 + breadth * .045
      camera.fov = 41
      camera.position.set(0, 0, 1 / (breadth * .376 * 2 * Math.tan(41 * Math.PI / 360)))
      camera.updateProjectionMatrix()
      camera.projectionMatrix.elements[8] = 1 - x * 2
      camera.projectionMatrix.elements[9] = y * 2 - 1
    } else {
      const wide = smooth(aspect, .46, 1.6)
      const rise = horizon * (.39 + .16 * vista)
      const drop = (narrow ? .225 : .32) * (1 - vista) - rise * .49 + summit * lerp(.048, .029, wide)
      camera.fov = lerp(44, 41, wide)
      camera.position.set(lerp(.637, 1.38, wide) + (1 - vista) * .28,
        lerp(.55, .56, wide), lerp(5.65, 4.1, wide) + (1 - vista) * .52)
      camera.updateProjectionMatrix()
      camera.projectionMatrix.elements[9] = 2 * drop
    }
    camera.updateMatrixWorld()
  }

  function place(position, lens, animate) {
    near(position)
    far(position, lens, animate)
  }
  return { foreground, distant, prepare, resize, place }
}
