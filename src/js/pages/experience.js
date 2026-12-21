import { lazyMount, onScrollProgress, reducedMotion } from '../main.js'
import { initCounters } from '../anim.js'
import '../../css/experience.css'

// Avance de toda la página (0..1): hace girar el nudo, que ya está completo
let pageProgress = 0
const updatePage = () => {
  const max = document.documentElement.scrollHeight - innerHeight
  pageProgress = max > 0 ? scrollY / max : 0
}
addEventListener('scroll', updatePage, { passive: true })
updatePage()

lazyMount(document.querySelector('[data-exp-hero-art]'), async () => {
  // Portada de Experiencia: planeta de malla con anillo (el nudo queda solo en la línea de tiempo)
  const { mountDeco } = await import('../three/scenes.js')
  mountDeco(document.querySelector('[data-exp-hero-art]'), { type: 'globe', getProgress: () => pageProgress })
})

// Nudo lateral: completo, gira a medida que se recorre la línea de tiempo
const list = document.querySelector('[data-exp-list]')
const yearLabel = document.querySelector('[data-year-label]')
let listProgress = 0
onScrollProgress(list, (p) => { listProgress = p })
lazyMount(document.querySelector('[data-exp-sync-art]'), async () => {
  const { mountWireKnot } = await import('../three/scenes.js')
  mountWireKnot(document.querySelector('[data-exp-sync-art]'), { variant: 'scroll', getProgress: () => (reducedMotion ? 0 : listProgress), strands: 18 })
})

// Resalta el puesto que se está leyendo y actualiza el año grande
const roles = [...document.querySelectorAll('.exp-role')]
const io = new IntersectionObserver((entries) => {
  entries.forEach((e) => {
    if (!e.isIntersecting) return
    roles.forEach((r) => r.classList.toggle('is-active', r === e.target))
    const y = e.target.dataset.year
    if (yearLabel && yearLabel.textContent !== y) {
      yearLabel.textContent = y
      yearLabel.classList.add('is-flash')
      setTimeout(() => yearLabel.classList.remove('is-flash'), 700)
    }
  })
}, { rootMargin: '-45% 0px -45% 0px' })
roles.forEach((r) => io.observe(r))

initCounters()
