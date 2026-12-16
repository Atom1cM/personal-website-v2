import { texas, trailPosition } from './route.js'

// Each row gives the model, trail position, lateral offset, forward offset and height.
// Optional phone coordinates and lift keep small screens and balloons legible.
export const placements = [
  ['trail', 0, 2.73, 1.81, 1.88, { spread: .66, scale: .7 }],
  ['cedar', 0, 5.03, -.63, .7, { spread: .419, scale: .59, depth: .31 }],
  ['squirrel', 0, -3.13, -.28, 1.03, { spread: .425, scale: .7, depth: .08 }],
  ['windmill', texas, 3.35, 2.5, 3.04, { spread: .445, scale: .676, depth: 2.15 }],
  ['liveoak', texas, -3.76, 5.47, 3.12, { spread: .405, scale: .685 }],
  ['lonestar', texas, -3.59, 2.87, 1.65, { spread: .425, scale: .612, depth: 2.04 }],
  ['school', 1, -3.52, 3.4, 3.35, { spread: .485, scale: .51 }],
  ['sakura', 1, -7.09, 3.04, 2.54, { spread: .55, depth: 3.18 }],
  ['sakura', 1, 4.28, 4.3, 2.98],
  ['campus', 1, 2.48, 1.64, 2.05, { spread: .55, scale: .73 }],
  ['quad', 1, 1.86, -4.06, .714, { spread: .513, scale: .667, depth: -4.45 }],
  ['irises', 1, -2.47, -4.79, .632, { spread: .51, scale: .85, depth: -5.04 }],
  ['mill', 2, 3.42, 2.43, 2.72, { spread: .515, scale: .496 }],
  ['swordfern', 2, 3.06, -4.05, .76, { spread: .68, scale: .88, depth: -1.21 }],
  ['cascade', 2, -6.32, 6.18, 2.42, { spread: .355, scale: .655, depth: 4.08 }],
  ['fox', 2.5, -2.39, 1.56, 1.16, { spread: .85, scale: .88, depth: 2.12 }],
  // Frame the viaduct from the near banks, below the moving wheels.
  ['maplepass', 3, 2.13, -3.57, 1.29, { spread: .705, depth: -1.53, scale: 1.18 }],
  ['goldenlarch', 3, -3.98, .84, 1.4, { spread: .524, depth: 2.88, scale: 1.16 }],
  ['hemp', 4, 6.68, 4.14, 1.465, { spread: .391, depth: 3.6, scale: .323 }],
  ['highwatch', 4, 3.28, 2.75, 2.57, { spread: .572, scale: .7 }],
  ['pine', 4, -4.018, 1.225, 2.987, { spread: .536, depth: 5.2, scale: .67 }],
  ['journal', 4, -2.78, .39, 1.09, { spread: .518, scale: .69, depth: 1.3 }],
  ['ducks', 5, 3.19, .38, .69, { spread: .706, scale: .61, depth: 5.59 }],
  ['boathouse', 5, -7.82, 9.2, 1.28, { spread: .342, scale: .716, depth: 12.7 }],
  ['red', 5, -3.46, 3.1, 2.21, { spread: .41, lift: 1.65, tablet: .04 }, 1.41],
  ['blue', 5, 4.51, 6.3, 1.81, { spread: .465, lift: 2.5, tablet: -.46 }, 2.62],
  ['gold', 5, -6.39, 5.9, 1.46, { spread: .446, scale: .627, lift: 2.79, tablet: -.28 }, 2.46],
  ['cedars', 6, -8.48, 10, 5.42, { spread: .42, scale: .713, depth: 12.8 }],
  ['chair', 6, -3.75, 1.63, 1.42, { spread: .472, scale: .789, depth: 4.34 }],
  ['latte', 6, -4.15, .3, .79, { spread: .509, scale: .882, depth: 3.16 }],
  ['lights', 6, 3.54, 4.1, 2.99, { spread: .54, scale: .395, depth: 4.65 }],
  ['coffee', 6, 3.34, 3.22, 1.86, { spread: .55, scale: .46, depth: 3.86 }],
  ['fire', 6, -2.02, .15, 1.4, { spread: .745, scale: .695, depth: .35 }],
  ['cairn', 7, 2.32, .27, 1.09, { spread: .615, scale: .85 }],
  ['gull', 7, -3.02, .34, 1.22, { spread: .46, scale: .79 }]
]

export const sources = {
  hello: new URL('./assets/web/hello.webp', import.meta.url).href,
  summit: new URL('./assets/web/summit.webp', import.meta.url).href,
  walk: new URL('./assets/web/walk.webp', import.meta.url).href,
  sidewalk: new URL('./assets/web/sidewalk.webp', import.meta.url).href,
  stride: new URL('./assets/web/stride.webp', import.meta.url).href,
  ascent: new URL('./assets/web/ascent.webp', import.meta.url).href
}

let railway

// A dropped request should not erase a landmark for the entire visit.
// Share the retry with anyone who arrives while the request is in flight.
function retryOnce(load) {
  return load().catch(async () => {
    await new Promise(resolve => setTimeout(resolve, 350))
    return load()
  })
}

// Reuse the resolved promise on direct TD visits. A second import() can
// otherwise defer construction of the bridge past the first paint.
export function loadRailway() {
  return railway ??= retryOnce(() => import('./railway-model.js')).catch(error => {
    railway = undefined
    throw error
  })
}

// Keep the Three.js builders outside the reading page. Each chapter and
// family of plants shares one import, including during a quick return.
const collections = new Map()
for (const [names, load] of [
  ['trail cedar squirrel fox', () => import('./scenery/trailhead.js')],
  ['windmill', () => import('./scenery/windmill.js')],
  ['liveoak lonestar', () => import('./scenery/prairie.js')],
  ['bluebonnets', () => import('./scenery/bluebonnets.js')],
  ['school campus quad', () => import('./scenery/foster.js')],
  ['sakura irises maplepass goldenlarch', () => import('./scenery/groves.js')],
  ['mill cascade swordfern', () => import('./scenery/quantum.js')],
  ['highwatch hemp journal pine', () => import('./scenery/overlook.js')],
  ['red blue gold ducks boathouse', () => import('./scenery/lake.js')],
  ['chair lights fire cedars', () => import('./scenery/camp.js')],
  ['coffee', () => import('./scenery/coffee.js')],
  ['latte', () => import('./scenery/latte.js')],
  ['cairn gull seattle', () => import('./scenery/coast.js')],
  ['gate', () => import('./scenery/gate.js')],
  ['bay', () => import('./scenery/bay.js')],
  ['cherry fir maple cypress', () => import('./scenery/branches.js')],
  ['fern paintbrush lupines poppies daisies', () => import('./scenery/meadow.js')],
  ['sedges lilies mushrooms', () => import('./scenery/wetlands.js')]
]) {
  const group = { load }
  for (const name of names.split(' ')) collections.set(name, group)
}

export function loadScenery(name) {
  const group = collections.get(name)
  return group.request ??= retryOnce(group.load).catch(error => {
    group.request = undefined
    throw error
  })
}

// A model can be preloaded from both neighbouring stops. Give failed
// downloads another chance when we enter the chapter itself. A late
// rejection after departure must not block a future approach.
export function requestModel(item, nearby, attach, repaint, focused = nearby) {
  if (item.model) return
  if (!nearby || (focused && !item.focused)) item.failed = false
  item.nearby = nearby
  item.focused = focused
  if (!nearby || item.requested || item.failed) return
  item.requested = true
  loadScenery(item.name).then(module => {
    const create = module.create || module.createGate || module.createBay
    const model = create(item.name)
    model.name = item.name
    attach(item, model)
    item.model = model
    repaint()
  }).catch(error => {
    item.requested = false
    item.failed = item.nearby
    console.warn('Unable to build ' + item.name + '.', error)
  })
}

export function prepareOpening(index, pose) {
  const point = trailPosition(index)
  const key = index === 0 ? 'hello' : index === 7 ? 'summit' : 'walk'
  pose.src = sources[key]
  const opening = []
  for (const [name, stop] of placements) {
    if (point === stop) opening.push(loadScenery(name))
  }
  if (point === 1) opening.push(loadScenery('seattle'))
  if (index === 7) opening.push(loadScenery('bay'), loadScenery('gate'))
  return { key, models: Promise.all(opening) }
}
