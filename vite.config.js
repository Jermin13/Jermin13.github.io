import { defineConfig } from 'vite'
import { resolve } from 'node:path'
import { readFileSync, readdirSync, existsSync } from 'node:fs'

const root = __dirname

// Páginas independientes (sitio multipágina): cada ruta genera su propio HTML estático,
// lo que permite a Google indexar cada página con su título y descripción propios.
// Se descubren solas: cualquier carpeta con un index.html es una página (proyectos, inglés, privacidad…)
const skip = new Set(['node_modules', 'dist', 'historial', 'public', 'src', 'partials', 'scripts', 'cv'])
function findPages(dir, prefix = '') {
  const found = {}
  if (existsSync(resolve(dir, 'index.html'))) found[prefix || 'home'] = resolve(dir, 'index.html')
  for (const d of readdirSync(dir, { withFileTypes: true })) {
    if (!d.isDirectory() || d.name.startsWith('.') || (!prefix && skip.has(d.name))) continue
    Object.assign(found, findPages(resolve(dir, d.name), prefix ? `${prefix}-${d.name}` : d.name))
  }
  return found
}
const pages = findPages(root)

const pageFromPath = (path = '/') => {
  if (path.startsWith('/experience')) return 'experience'
  if (path.startsWith('/projects')) return 'projects'
  if (path.startsWith('/about')) return 'about'
  if (path.startsWith('/contact')) return 'contact'
  if (path.startsWith('/privacidad')) return 'privacy'
  return 'home'
}

// Páginas que existen en español y en inglés (/en/...): se enlazan entre sí con hreflang
const bilingual = ['/', '/experience/', '/projects/', '/about/', '/contact/']
const siteUrl = (() => {
  try { return readFileSync(resolve(root, '.env'), 'utf8').match(/VITE_SITE_URL=(\S+)/)[1].replace(/\/$/, '') } catch { return '' }
})()

// Inserta el encabezado y el pie compartidos (partials/) en cada página durante el build,
// así el HTML final es estático y no hay que repetir el menú en cada archivo.
function partials() {
  return {
    name: 'jv-partials',
    transformIndexHtml: {
      order: 'pre',
      handler(html, ctx) {
        const raw = ctx.path.replace(/index\.html$/, '')
        const en = raw === '/en' || raw.startsWith('/en/')
        const path = en ? raw.slice(3) || '/' : raw
        const page = pageFromPath(path)
        const sfx = en ? '.en' : ''
        const read = (name) => readFileSync(resolve(root, 'partials', `${name}${sfx}.html`), 'utf8')
        const both = bilingual.includes(path)
        const other = both ? (en ? path : `/en${path}`) : en ? '/' : '/en/'
        const header = read('header')
          .replace(new RegExp(`data-nav="${page}"`), `data-nav="${page}" aria-current="page"`)
          .replace('%LANG_URL%', other)
        const alternates = both
          ? `\n  <link rel="alternate" hreflang="es" href="${siteUrl}${path}" />` +
            `\n  <link rel="alternate" hreflang="en" href="${siteUrl}/en${path}" />` +
            `\n  <link rel="alternate" hreflang="x-default" href="${siteUrl}${path}" />\n</head>`
          : '</head>'
        return html
          .replace('</head>', alternates)
          .replace('<!-- @header -->', header)
          .replace('<!-- @footer -->', read('footer'))
      },
    },
  }
}

export default defineConfig({
  plugins: [partials()],
  // La carpeta historial/ guarda los sitios anteriores: Vite no debe analizarla
  optimizeDeps: { entries: Object.values(pages) },
  server: { watch: { ignored: ['**/historial/**'] } },
  build: {
    target: 'es2020',
    cssCodeSplit: true,
    chunkSizeWarningLimit: 600, // three.js (~128 KB comprimido) se carga solo cuando hace falta
    rollupOptions: {
      input: pages,
      output: {
        // Three.js en su propio archivo: se descarga una sola vez y queda en caché
        manualChunks: (id) => (id.includes('node_modules/three') ? 'three' : undefined),
      },
    },
  },
})
