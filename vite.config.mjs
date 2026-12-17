import { defineConfig } from 'vite'

function siteRoot(value) {
  // Accept a project directory, but reject traversal before URL can normalize it.
  const address = /^https?:\/\/([^\s/\\@?#]+)(?:\/[\w-]+)*\/?$/i.exec(value)
  if (!address || address[1].endsWith(':') || !URL.canParse(value)) return
  const url = new URL(value.endsWith('/') ? value : value + '/')
  const { hostname } = url
  if (hostname.startsWith('[')) return url // URL already validated the IPv6 literal.
  // URL accepts quotes and other unsafe characters even in a parsed hostname.
  const host = hostname.replace(/\.$/, '')
  const label = /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/
  if (host.length <= 253 && host.split('.').every(part => label.test(part))) return url
}

const site = process.env.SITE_URL
const root = siteRoot(site)

// Keep the card text in sync with each page, even when scripts are disabled.
function socialTags(html, { path }) {
  const title = html.match(/<title>([^<]+)<\/title>/)?.[1]
  const description = html.match(/<meta\s+name="description"\s+content="([^"]+)"/)?.[1]
  if (!title || !description) throw new Error(`Missing title or description for ${path}`)
  const base = root?.href || '/'
  const url = base + (path.endsWith('/about.html') ? 'about.html' : '')
  const shared = {
    title, description, image: base + 'lucas-daniel.jpg',
    'image:alt': 'Lucas Daniel’s illustrated trail from North Texas to San Francisco'
  }
  const tags = []
  function add(attribute, prefix, fields) {
    for (const [key, value] of Object.entries(fields)) {
      tags.push(`<meta ${attribute}="${prefix}:${key}" content="${value.replaceAll('"', '&quot;')}">`)
    }
  }
  if (root) tags.push(`<link rel="canonical" href="${url}">`, `<meta property="og:url" content="${url}">`)
  add('property', 'og', { type: 'profile', site_name: 'Lucas Daniel', ...shared,
    'image:type': 'image/jpeg', 'image:width': '1200', 'image:height': '630' })
  add('name', 'twitter', { card: 'summary_large_image', ...shared })
  // Keep the charset first and the Open Graph tags within the first 2 KiB.
  return html.replace('<title>', () => tags.join('\n  ') + '\n  <title>')
}

export default defineConfig({
  base: root?.pathname || '/',
  plugins: [{
    name: 'social-cards',
    config(_, { mode }) {
      const hosted = mode === 'hosted'
      if (hosted ? root?.protocol !== 'https:' : site && !root) {
        const scheme = hosted ? 'HTTPS' : 'HTTP or HTTPS'
        throw new Error(`Set SITE_URL to an ${scheme} site URL without credentials, query or fragment.`)
      }
    },
    transformIndexHtml: socialTags
  }],
  // Bundle the source modules so unused Three.js classes can drop out.
  resolve: {
    alias: [{ find: /^three$/, replacement: 'three/src/Three.js' }]
  },
  // Keep the terrain entry importable when the browser blocks workers.
  // Vite normally drops all exports from a worker bundle.
  worker: {
    format: 'es',
    plugins: () => [{ name: 'terrain-fallback', options: opts => ({ ...opts, preserveEntrySignatures: 'strict' }) }]
  },
  build: {
    license: { fileName: 'licenses/dependencies.md' },
    rolldownOptions: { input: ['index.html', 'about.html'] }
  }
})
