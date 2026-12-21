import { lazyMount, reducedMotion } from '../main.js'
import { initTilt } from '../anim.js'
import '../../css/projects.css'

// Geometría de la cabecera: reacciona a los filtros con un giro y un pulso
let knot = null
lazyMount(document.querySelector('[data-projects-art]'), async () => {
  const { mountWireKnot } = await import('../three/scenes.js')
  knot = mountWireKnot(document.querySelector('[data-projects-art]'), { variant: 'float' })
})

// Filtros con transición de salida y entrada
const cards = [...document.querySelectorAll('.pcard')]
document.querySelectorAll('[data-filter]').forEach((btn) => {
  btn.addEventListener('click', () => {
    const f = btn.dataset.filter
    document.querySelectorAll('[data-filter]').forEach((b) => {
      const on = b === btn
      b.classList.toggle('is-active', on)
      b.setAttribute('aria-pressed', String(on))
    })
    knot?.kick()
    const show = (c) => f === 'all' || c.dataset.cats.split(' ').includes(f)
    cards.forEach((c) => { if (!show(c)) c.classList.add('is-leaving') })
    setTimeout(() => {
      cards.forEach((c) => {
        const visible = show(c)
        c.classList.toggle('is-hidden', !visible)
        c.classList.toggle('pcard--wide', visible && c === cards[0] && f !== 'mobile')
        if (visible) {
          c.classList.add('is-leaving')
          requestAnimationFrame(() => requestAnimationFrame(() => c.classList.remove('is-leaving')))
        }
      })
    }, reducedMotion ? 0 : 320)
  })
})

// Vista ampliada de cada proyecto en un diálogo nativo (accesible con teclado y Esc)
const dialog = document.querySelector('[data-dialog]')
const media = dialog.querySelector('[data-dialog-media]')
cards.forEach((card) => {
  card.querySelector('[data-open]').addEventListener('click', () => {
    const img = card.querySelector('.pcard__media img')
    const light = card.querySelector('.pcard__media--light')
    media.innerHTML = ''
    media.classList.toggle('is-light', Boolean(light))
    const clone = img.cloneNode()
    clone.loading = 'eager'
    media.appendChild(clone)
    dialog.querySelector('[data-dialog-tag]').textContent = card.querySelector('.tag').textContent
    dialog.querySelector('[data-dialog-title]').textContent = card.querySelector('h2').textContent
    dialog.querySelector('[data-dialog-text]').innerHTML = card.querySelector('.pcard__detail').innerHTML
    dialog.showModal()
  })
})
dialog.querySelector('[data-close]').addEventListener('click', () => dialog.close())
dialog.addEventListener('click', (e) => { if (e.target === dialog) dialog.close() })

initTilt('.pcard', { max: 5 })
