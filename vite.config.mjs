import { defineConfig } from 'vite'

function siteOrigin(value) {
  // Check the input before URL can normalize away paths like /../ or extra slashes.
  if (!/^https?:\/\/[^\s/\\@?#]+\/?$/i.test(value) || /:\/?$/.test(value) || !URL.canParse(value)) return
  const { hostname, origin } = new URL(value)
  if (hostname.startsWith('[')) return origin // URL already validated the IPv6 literal.
  // URL accepts quotes and other unsafe characters even in a parsed hostname.
  const host = hostname.replace(/\.$/, '')
  const label = /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/
  if (host.length <= 253 && host.split('.').every(part => label.test(part))) return origin
}

const site = process.env.SITE_URL
const origin = siteOrigin(site)

export default defineConfig({
  plugins: [{
    name: 'social-urls',
    apply(_, { mode }) {
      const hosted = mode === 'hosted'
      if (!hosted && !site) return false
      if (!origin || (hosted && !origin.startsWith('https://'))) {
        const scheme = hosted ? 'HTTPS' : 'HTTP or HTTPS'
        throw new Error(`Set SITE_URL to an ${scheme} origin without credentials, path, query or fragment.`)
      }
      return true
    },
    transformIndexHtml(html, context) {
      const url = origin + (context.path.endsWith('/about.html') ? '/about.html' : '/')
      for (const key of ['og:image', 'twitter:image']) {
        const source = `"${key}" content="/lucas-daniel.jpg"`
        if (!html.includes(source)) throw new Error(`Missing local ${key} in ${context.path}`)
        html = html.replace(source, `"${key}" content="${origin}/lucas-daniel.jpg"`)
      }
      // Vite prepends these tags so clients can see them in a partial response.
      return {
        html,
        tags: [
          { tag: 'link', attrs: { rel: 'canonical', href: url } },
          { tag: 'meta', attrs: { property: 'og:url', content: url } }
        ]
      }
    }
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
    rolldownOptions: {
      input: ['index.html', 'about.html'],
      output: {
        codeSplitting: {
          groups: [
            { name: 'three-core', test: /[\\/]three[\\/]src[\\/]/ }
          ]
        }
      }
    }
  }
})
