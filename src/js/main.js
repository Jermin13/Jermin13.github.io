// Comportamiento compartido por todas las páginas: menú, progreso, apariciones y reloj.
import '@fontsource-variable/manrope'
import '../css/base.css'

export const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches

function initNav() {
  const nav = document.querySelector('.nav')
  const toggle = document.querySelector('[data-nav-toggle]')
  if (!nav || !toggle) return
  toggle.addEventListener('click', () => {
    const open = nav.classList.toggle('is-open')
    toggle.setAttribute('aria-expanded', String(open))
  })
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && nav.classList.contains('is-open')) {
      nav.classList.remove('is-open')
      toggle.setAttribute('aria-expanded', 'false')
      toggle.focus()
    }
  })
}

// Precarga la página siguiente al pasar el cursor por el menú: la navegación se siente instantánea.
function initPrefetch() {
  const done = new Set()
  document.querySelectorAll('a[href^="/"]').forEach((a) => {
    a.addEventListener('pointerenter', () => {
      const href = a.getAttribute('href')
      if (done.has(href) || href === location.pathname) return
      done.add(href)
      const link = document.createElement('link')
      link.rel = 'prefetch'
      link.href = href
      document.head.appendChild(link)
    }, { once: true, passive: true })
  })
}

function initScroll() {
  const header = document.querySelector('[data-header]')
  const root = document.documentElement
  const darkZones = [...document.querySelectorAll('[data-header-dark]')]
  let ticking = false
  const update = () => {
    const max = root.scrollHeight - innerHeight
    root.style.setProperty('--progress', max > 0 ? (scrollY / max).toFixed(4) : 0)
    header?.classList.toggle('is-scrolled', scrollY > 10)
    // El menú cambia a claro cuando pasa por encima de una sección oscura
    const overDark = darkZones.some((z) => {
      const r = z.getBoundingClientRect()
      return r.top <= 42 && r.bottom >= 42
    })
    header?.classList.toggle('is-dark', overDark)
    ticking = false
  }
  addEventListener('scroll', () => {
    if (!ticking) { ticking = true; requestAnimationFrame(update) }
  }, { passive: true })
  addEventListener('resize', update, { passive: true })
  update()
}

export function initReveal(scope = document) {
  const els = scope.querySelectorAll('[data-reveal], .split-line')
  if (reducedMotion || !('IntersectionObserver' in window)) {
    els.forEach((el) => el.classList.add('is-in'))
    return
  }
  const io = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add('is-in')
        io.unobserve(entry.target)
      }
    })
  }, { rootMargin: '0px 0px -12% 0px' })
  els.forEach((el) => io.observe(el))
}

function initClock() {
  const el = document.querySelector('[data-clock]')
  const year = document.querySelector('[data-year]')
  if (year) year.textContent = new Date().getFullYear()
  if (!el) return
  const fmt = new Intl.DateTimeFormat('es-EC', { hour: '2-digit', minute: '2-digit', timeZone: 'America/Guayaquil', hour12: false })
  const tick = () => { el.textContent = fmt.format(new Date()) }
  tick()
  setInterval(tick, 30_000)
}

/** Ejecuta `cb(progreso 0..1)` según cuánto de `el` ha recorrido la pantalla. */
export function onScrollProgress(el, cb) {
  let raf = 0
  const run = () => {
    raf = 0
    const r = el.getBoundingClientRect()
    const total = r.height + innerHeight
    const p = Math.min(1, Math.max(0, (innerHeight - r.top) / total))
    cb(p)
  }
  addEventListener('scroll', () => { if (!raf) raf = requestAnimationFrame(run) }, { passive: true })
  addEventListener('resize', run, { passive: true })
  run()
}

/** Carga un módulo 3D solo cuando su contenedor se acerca a la pantalla. */
export function lazyMount(el, loader) {
  if (!el) return
  const io = new IntersectionObserver((entries) => {
    if (entries.some((e) => e.isIntersecting)) {
      io.disconnect()
      loader().catch((err) => console.warn('No se pudo cargar la escena 3D', err))
    }
  }, { rootMargin: '300px' })
  io.observe(el)
}

initNav()
initPrefetch()
initScroll()
initReveal()
initClock()

// Piezas 3D decorativas: <div class="deco" data-deco="gyro|globe|gear|sheet|knot"></div>
document.querySelectorAll('[data-deco]').forEach((el) => {
  let progress = 0
  onScrollProgress(el, (p) => { progress = p })
  lazyMount(el, async () => {
    const { mountDeco } = await import('./three/scenes.js')
    mountDeco(el, { type: el.dataset.deco, getProgress: () => (reducedMotion ? 0 : progress) })
  })
})
