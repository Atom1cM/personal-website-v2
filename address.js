export const select = selector => document.querySelector(selector)
export const sections = [...document.querySelectorAll('.journal section')]
export const last = sections.length - 1

export function indexFromURL(hash = location.hash) {
  // Legacy bookmarks point to the notes inside their replacement chapters.
  const chapter = document.getElementById(hash.slice(1))?.closest('.journal section')
  return Math.max(0, sections.indexOf(chapter))
}

// Leave browser history usable without adding one entry per scroll. WebKit
// can throttle History API calls when readers move very quickly or resize.
let lastWrite = -Infinity
let pending

export function setAddress(id, push = false) {
  // A shortcut adds a history entry. First finish any deferred change to the
  // entry we're leaving, so Back reaches the stop the reader just saw.
  cancelAddress(push)
  const hash = '#' + id
  if (location.hash === hash || (!push && !location.hash && id === 'trailhead')) return
  const wait = 175 - (performance.now() - lastWrite)
  if (!push && wait > 0) {
    const from = location.href
    const timer = setTimeout(() => {
      pending = null
      if (location.href === from) setAddress(id)
    }, Math.ceil(wait))
    pending = { timer, from, hash }
    return
  }
  write(hash, push)
}

function write(hash, push) {
  try {
    // Keep a shortcut in Back history if walking would turn it into a
    // duplicate of the preceding stop (e.g. TD → map to Quantum → TD).
    if (push || history.state?.trailFrom === hash) {
      const trailFrom = location.hash || '#trailhead'
      history.pushState({ trailFrom }, '', hash)
    } else history.replaceState(history.state, '', hash)
    lastWrite = performance.now()
  } catch {
    // Some embedded and private browsers disallow writes. Keep the scene usable.
  }
}

export function cancelAddress(flush = false) {
  clearTimeout(pending?.timer)
  if (flush && pending?.from === location.href) write(pending.hash, false)
  pending = null
}
