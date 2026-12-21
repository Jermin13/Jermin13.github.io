import { lazyMount, onScrollProgress, reducedMotion } from '../main.js'
import { initCounters, initMagnetic } from '../anim.js'
import '../../css/home.css'

// --- Capítulo 1: escultura 3D (se carga en cuanto la portada es visible) ---
const heroArt = document.querySelector('[data-hero-art]')
const hero = document.querySelector('[data-hero]')
let heroScroll = 0
onScrollProgress(hero, (p) => { heroScroll = p })
lazyMount(heroArt, async () => {
  const { mountHeroKnot } = await import('../three/scenes.js')
  mountHeroKnot(heroArt, { getScroll: () => heroScroll, pauseButton: document.querySelector('[data-hero-pause]') })
})

// --- Capítulo 2: la geometría se dibuja mientras avanza la línea de tiempo ---
const exp = document.querySelector('[data-story-exp]')
const timeline = document.querySelector('[data-timeline]')
let expProgress = 0
onScrollProgress(exp, (p) => {
  expProgress = Math.min(1, Math.max(0.04, (p - 0.1) / 0.6))
  timeline.style.setProperty('--line', Math.min(1, Math.max(0, (p - 0.2) / 0.5)).toFixed(3))
})
lazyMount(document.querySelector('[data-exp-art]'), async () => {
  const { mountWireKnot } = await import('../three/scenes.js')
  mountWireKnot(document.querySelector('[data-exp-art]'), { variant: 'scroll', getProgress: () => (reducedMotion ? 0 : expProgress), color: '#ff5a1f' })
})

// --- Capítulo 3: tarjetas apiladas que se inclinan hacia atrás al quedar cubiertas ---
const cards = [...document.querySelectorAll('.stack__card')]
if (!reducedMotion && matchMedia('(min-width: 901px)').matches) {
  let raf = 0
  const update = () => {
    raf = 0
    cards.forEach((card, i) => {
      const next = cards[i + 1]
      if (!next) return
      const r = card.getBoundingClientRect()
      const n = next.getBoundingClientRect()
      const cover = Math.min(1, Math.max(0, 1 - (n.top - r.top) / r.height))
      card.style.setProperty('--sc', (1 - cover * 0.06).toFixed(4))
      card.style.setProperty('--rx', `${(cover * 6).toFixed(2)}deg`)
      card.style.setProperty('--br', (1 - cover * 0.25).toFixed(3))
    })
  }
  addEventListener('scroll', () => { if (!raf) raf = requestAnimationFrame(update) }, { passive: true })
  update()
}

// --- Capítulo 4: revelado cinematográfico de la fotografía ---
const photo = document.querySelector('[data-photo-reveal]')
onScrollProgress(photo, (p) => {
  const k = reducedMotion ? 1 : Math.min(1, p / 0.55)
  photo.style.setProperty('--clip', `${(18 * (1 - k)).toFixed(2)}%`)
  photo.style.setProperty('--zoom', (1.25 - 0.25 * k).toFixed(3))
})

// --- Capítulo 5: cierre luminoso con la geometría inicial ---
lazyMount(document.querySelector('[data-close-art]'), async () => {
  const { mountWireKnot } = await import('../three/scenes.js')
  mountWireKnot(document.querySelector('[data-close-art]'), { variant: 'glow' })
})

initCounters()
initMagnetic('.hero__actions .btn, .story-close .btn--orange')
