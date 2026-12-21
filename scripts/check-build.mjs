// Pruebas del build: cada página existe, tiene SEO propio y no carga Three.js de forma bloqueante.
import { readFileSync, existsSync, readdirSync, statSync } from 'node:fs'
import { join } from 'node:path'

const dist = new URL('../dist/', import.meta.url).pathname.replace(/^\/([A-Z]:)/, '$1')
// Todas las páginas generadas (se descubren solas)
const walk = (d, rel = '') => readdirSync(join(d, rel), { withFileTypes: true }).flatMap((e) =>
  e.isDirectory() ? (e.name === 'assets' || e.name === 'docs' || e.name === 'img' ? [] : walk(d, join(rel, e.name))) : e.name === 'index.html' ? [join(rel, e.name).replace(/\\/g, '/')] : [])
const pages = walk(dist)
const expected = ['index.html', 'experience/index.html', 'projects/index.html', 'about/index.html', 'contact/index.html']
expected.forEach((p) => { if (!pages.includes(p)) pages.push(p) })
let failed = 0
const titles = new Set()
const descs = new Set()
const check = (ok, msg) => { console.log(`${ok ? '✓' : '✗'} ${msg}`); if (!ok) failed++ }

for (const p of pages) {
  const file = join(dist, p)
  check(existsSync(file), `${p} existe`)
  if (!existsSync(file)) continue
  const html = readFileSync(file, 'utf8')
  const title = html.match(/<title>(.*?)<\/title>/)?.[1]
  const desc = html.match(/<meta name="description" content="(.*?)"/)?.[1]
  check(title && !titles.has(title), `${p}: título único`)
  check(desc && desc.length >= 70 && desc.length <= 170 && !descs.has(desc), `${p}: descripción única de ${desc?.length} caracteres`)
  titles.add(title); descs.add(desc)
  check(/rel="canonical" href="https:\/\//.test(html), `${p}: canonical absoluto`)
  check(/<h1[\s>]/.test(html) && html.match(/<h1[\s>]/g).length === 1, `${p}: un solo h1`)
  check(html.includes('application/ld+json'), `${p}: datos estructurados`)
  if (!p.startsWith('privacidad')) check(html.includes('aria-current="page"'), `${p}: menú marca la página actual`)
  if (!p.includes('privacidad') && !/^projects\/.+\//.test(p)) check(html.includes('hreflang="en"') && html.includes('hreflang="es"'), `${p}: enlaza su versión en el otro idioma`)
  check(!/<script[^>]+three/.test(html), `${p}: Three.js no se carga en el HTML inicial`)
  check(!html.includes('%VITE_SITE_URL%'), `${p}: URLs del sitio reemplazadas`)
  const imgs = [...html.matchAll(/<img [^>]*>/g)].map((m) => m[0])
  check(imgs.every((i) => /alt="/.test(i)), `${p}: todas las imágenes tienen alt`)
}

const assets = readdirSync(join(dist, 'assets'))
const sizeKb = (f) => Math.round(statSync(join(dist, 'assets', f)).size / 1024)
const three = assets.find((f) => f.startsWith('three') && f.endsWith('.js'))
check(Boolean(three), `Three.js en un archivo aparte (${three}: ${three ? sizeKb(three) : 0} KB)`)
const pageJs = assets.filter((f) => f.endsWith('.js') && !f.startsWith('three'))
check(pageJs.every((f) => sizeKb(f) < 60), `JS de cada página < 60 KB (${pageJs.map((f) => `${f}: ${sizeKb(f)} KB`).join(', ')})`)
check(existsSync(join(dist, 'sitemap.xml')) && existsSync(join(dist, 'robots.txt')), 'sitemap.xml y robots.txt publicados')

console.log(failed ? `\n${failed} pruebas fallaron` : '\nTodas las pruebas pasaron')
process.exit(failed ? 1 : 0)
