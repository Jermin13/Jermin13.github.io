import { reducedMotion } from './main.js'

/** Cuenta animada para cifras (ej.: 99,6 %). Se activa al entrar en pantalla. */
export function initCounters(scope = document) {
  const fmt = (n, d) => n.toLocaleString('es-EC', { minimumFractionDigits: d, maximumFractionDigits: d })
  scope.querySelectorAll('[data-count]').forEach((el) => {
    const target = parseFloat(el.dataset.count)
    const dec = parseInt(el.dataset.decimals || '0', 10)
    if (reducedMotion) { el.textContent = fmt(target, dec); return }
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return
      io.disconnect()
      const t0 = performance.now()
      const dur = 1800
      const step = (now) => {
        const k = Math.min(1, (now - t0) / dur)
        const eased = 1 - Math.pow(1 - k, 4)
        el.textContent = fmt(target * eased, dec)
        if (k < 1) requestAnimationFrame(step)
      }
      requestAnimationFrame(step)
    }, { threshold: 0.6 })
    io.observe(el)
  })
}

/** Inclinación 3D con reflejo que sigue al cursor (tarjetas de proyectos y certificados). */
export function initTilt(selector, { max = 8 } = {}) {
  if (reducedMotion || matchMedia('(hover: none)').matches) return
  document.querySelectorAll(selector).forEach((card) => {
    let raf = 0
    card.addEventListener('pointermove', (e) => {
      const r = card.getBoundingClientRect()
      const x = (e.clientX - r.left) / r.width
      const y = (e.clientY - r.top) / r.height
      cancelAnimationFrame(raf)
      raf = requestAnimationFrame(() => {
        card.style.setProperty('--ry', `${(x - 0.5) * max * 2}deg`)
        card.style.setProperty('--rx', `${(0.5 - y) * max * 2}deg`)
        card.style.setProperty('--mx', `${x * 100}%`)
        card.style.setProperty('--my', `${y * 100}%`)
      })
    })
    card.addEventListener('pointerleave', () => {
      cancelAnimationFrame(raf)
      card.style.setProperty('--rx', '0deg')
      card.style.setProperty('--ry', '0deg')
    })
  })
}

/** Botones "magnéticos": se desplazan levemente hacia el cursor. */
export function initMagnetic(selector = '[data-magnetic]') {
  if (reducedMotion || matchMedia('(hover: none)').matches) return
  document.querySelectorAll(selector).forEach((el) => {
    el.addEventListener('pointermove', (e) => {
      const r = el.getBoundingClientRect()
      el.style.transform = `translate(${(e.clientX - r.left - r.width / 2) * 0.18}px, ${(e.clientY - r.top - r.height / 2) * 0.3}px)`
    })
    el.addEventListener('pointerleave', () => { el.style.transform = '' })
  })
}
