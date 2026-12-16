import { loadRailway, prepareOpening } from './art.js'
import { indexFromURL, last, sections } from './address.js'

// The article is the page. Add the walk only for readers who want it and
// have a working 3D context. A direct story link never fetches the renderer.
const root = document.documentElement
const resume = document.querySelector('.resume')
const initial = indexFromURL()
const session = new AbortController()

if (root.classList.contains('trail')) {
  const scene = document.querySelector('#landscape')
  const canvas = scene.content.querySelector('canvas')
  let context
  try {
    context = window.WebGL2RenderingContext && canvas.getContext('webgl2', { alpha: true, antialias: true })
  } catch {
    // A privacy setting can block context creation entirely.
  }
  if (context) {
    // Start the visible evening landscape before inserting the scene.
    // CSS shares this request and still selects the painting on rotation.
    if (initial >= 5) {
      const portrait = matchMedia('(max-aspect-ratio: 9/10)').matches
      const painting = new Image()
      painting.fetchPriority = 'high'
      painting.src = initial === 7
        ? new URL('./assets/level/night.webp', import.meta.url).href
        : new URL(`./assets/web/alpenglow-${portrait ? 'phone' : 'wide'}.webp`, import.meta.url).href
    }
    // An empty, broken picture can otherwise draw a rule across the sky.
    // Reveal the ridge as soon as it loads, even before the engine is ready.
    const ridge = scene.content.querySelector('.spires img')
    ridge.addEventListener('load', () => { ridge.hidden = false })
    ridge.addEventListener('error', () => { ridge.hidden = true })
    // The ridge is the largest painting on a daytime opening. At camp
    // and at the summit, leave the hidden daytime layers unfetched.
    if (initial >= 6) {
      const sky = scene.content.querySelector('.skyline')
      sky.hidden = true
      for (const image of scene.content.querySelectorAll('.spires img, .cloud')) image.loading = 'lazy'
      if (initial === 7) scene.content.querySelector('.sun img').loading = 'lazy'
    }
    scene.replaceWith(scene.content)
    canvas.addEventListener('webglcontextlost', event => {
      event.preventDefault()
      // No working scene exists to restore during initial shader linking.
      if (root.classList.contains('starting')) return readStory()
      root.classList.add('interrupted')
    }, { signal: session.signal })
    canvas.addEventListener('webglcontextrestored', () => root.classList.remove('interrupted'), { signal: session.signal })
    const { key, models } = prepareOpening(initial, document.querySelector('.pose'))
    // A direct link to the pass needs the railway in the opening frame.
    // On every other route it loads only when the reader approaches TD.
    const railway = sections[initial].id === 'td' && loadRailway()
    const trail = import('./trail.js').then(module => module.prepareTrail(context, key, session.signal, readStory))
    Promise.all([trail, loadTerrain(), railway, models]).then(([start, terrain]) => {
      if (!session.signal.aborted) start(terrain)
    }).catch(readStory)
  } else readStory()
} else {
  resume.hidden = false
  readStory()
}

function readStory(error) {
  if (session.signal.aborted) return
  if (error) console.warn('The illustrated trail is unavailable. Opening the story.', error)
  const leavingControl = document.activeElement?.closest('.skip, .map-button, .route, .advance, #map')
  session.abort()
  root.className = ''
  document.getElementById('landscape')?.remove()
  document.title = 'Lucas Daniel · My story'
  const about = document.querySelector('.about')
  const header = document.querySelector('header')
  about.search = '?view=story'
  // A larger default font or extra text spacing can wrap the return links.
  // Keep the bookmarked heading just below the full sticky header.
  function sizeHeader() {
    root.style.setProperty('--reading-height', header.offsetHeight + 'px')
  }
  sizeHeader()
  if (window.ResizeObserver) new ResizeObserver(sizeHeader).observe(header)
  let current
  function linkToStop(index) {
    if (index === current) return
    current = index
    resume.hash = about.hash = index ? sections[index].id : ''
    const label = index ? 'Walk the trail · ' + sections[index].querySelector('h2').textContent : 'Walk the trail'
    resume.setAttribute('aria-label', label)
  }
  function followChapter() {
    const index = indexFromURL()
    linkToStop(index)
    if (location.hash) sections[index].scrollIntoView()
  }
  for (const section of sections) {
    section.hidden = false
    section.inert = false
    section.removeAttribute('style')
    section.querySelector('h2')?.removeAttribute('aria-level')
  }
  followChapter()
  // Hand off keyboard focus only when its trail control has disappeared.
  if (leavingControl) {
    const heading = sections[current].querySelector('h1,h2')
    heading.tabIndex = -1
    heading.focus({ preventScroll: true })
  }
  window.addEventListener('hashchange', followChapter)
  if (error && !location.hash) window.scrollTo(0, 0)

  // Follow the first chapter below the sticky header without changing
  // browser history. Near the end, a linked chapter may be too far down
  // to reach the top even when the page has scrolled as far as it can.
  window.addEventListener('scroll', () => {
    if (getComputedStyle(header).position !== 'sticky') return
    const top = header.getBoundingClientRect().bottom
    if (scrollY > 0 && scrollY + innerHeight >= root.scrollHeight - 1) {
      const linked = indexFromURL()
      // Old bookmarks land on the handwritten note within the section.
      const anchor = document.getElementById(location.hash.slice(1))
      const preserve = linked && anchor.getBoundingClientRect().top >= top - 1
      return linkToStop(preserve ? linked : last)
    }
    const line = top + Math.min(90, innerHeight * .18)
    const next = sections.findIndex(section => section.getBoundingClientRect().bottom > line)
    linkToStop(next < 0 ? last : next)
  }, { passive: true })
}

// Compute the folded landscape in parallel with the engine download. Keep
// the walk usable on browsers and hosts that disable background workers.
async function loadTerrain() {
  let worker
  try {
    worker = new Worker(new URL('./terrain.worker.js', import.meta.url), { type: 'module' })
    return await new Promise((resolve, reject) => {
      worker.onmessage = event => resolve(event.data)
      worker.onerror = reject
      worker.onmessageerror = reject
    })
  } catch {
    const { buildTerrain } = await import('./terrain.js')
    return buildTerrain()
  } finally {
    worker?.terminate()
  }
}
