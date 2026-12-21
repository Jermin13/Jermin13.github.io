import { lazyMount, onScrollProgress, reducedMotion } from '../main.js'
import { initCounters } from '../anim.js'
import '../../css/about.css'

// Tecnologías: cuatro hojas de malla que levitan
lazyMount(document.querySelector('[data-sheets-art]'), async () => {
  const { mountSheets } = await import('../three/scenes.js')
  mountSheets(document.querySelector('[data-sheets-art]'))
})

// Certificaciones: tres engranajes en zigzag que giran con el scroll
const certs = document.querySelector('.certs')
let certsP = 0
onScrollProgress(certs, (p) => { certsP = p })
lazyMount(document.querySelector('[data-gears-art]'), async () => {
  const { mountGears } = await import('../three/scenes.js')
  mountGears(document.querySelector('[data-gears-art]'), { getProgress: () => certsP })
})

// Formación: ondas naranjas en canvas 2D (ligero, sin Three.js)
function waves(canvas) {
  const ctx = canvas.getContext('2d')
  let w = 0, h = 0, raf = 0, visible = false, scroll = 0
  const dpr = Math.min(devicePixelRatio, 2)
  const resize = () => {
    w = canvas.clientWidth; h = canvas.clientHeight
    canvas.width = w * dpr; canvas.height = h * dpr
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    draw(1)
  }
  function draw(t) {
    ctx.clearRect(0, 0, w, h)
    const lines = 22
    for (let i = 0; i < lines; i++) {
      const k = i / lines
      ctx.beginPath()
      ctx.strokeStyle = `rgba(255, ${90 + k * 60}, ${30 + k * 30}, ${0.08 + k * 0.32})`
      ctx.lineWidth = 1
      for (let x = 0; x <= w; x += 8) {
        const y = h * (0.55 + k * 0.4)
          + Math.sin(x * 0.006 + t * 0.6 + i * 0.25 + scroll * 4) * (26 + k * 30)
          + Math.cos(x * 0.0023 - t * 0.35 + i * 0.1) * 30
        x === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)
      }
      ctx.stroke()
    }
  }
  const loop = (now) => { draw(now / 1000); if (visible) raf = requestAnimationFrame(loop) }
  new ResizeObserver(resize).observe(canvas)
  new IntersectionObserver(([e]) => {
    visible = e.isIntersecting && !reducedMotion
    cancelAnimationFrame(raf)
    if (visible) raf = requestAnimationFrame(loop)
  }).observe(canvas)
  onScrollProgress(canvas, (p) => { scroll = p })
}
waves(document.querySelector('[data-waves]'))

// Idiomas: ondas suaves que se mecen lentamente (líneas SVG)
function soundwave(svg) {
  const ns = 'http://www.w3.org/2000/svg'
  const lines = [
    { amp: 26, freq: 1.6, speed: 0.35, phase: 0, op: 0.95, w: 2 },
    { amp: 18, freq: 2.1, speed: 0.25, phase: 1.4, op: 0.5, w: 1.5 },
    { amp: 12, freq: 2.7, speed: 0.18, phase: 2.6, op: 0.28, w: 1.2 },
  ].map((cfg) => {
    const p = document.createElementNS(ns, 'path')
    p.setAttribute('fill', 'none')
    p.setAttribute('stroke-width', String(cfg.w))
    p.setAttribute('stroke-linecap', 'round')
    p.setAttribute('opacity', String(cfg.op))
    p.setAttribute('vector-effect', 'non-scaling-stroke')
    svg.appendChild(p)
    return { p, ...cfg }
  })
  let raf = 0
  const draw = (t) => {
    lines.forEach(({ p, amp, freq, speed, phase }) => {
      let d = ''
      for (let x = 0; x <= 600; x += 6) {
        const u = x / 600
        const env = Math.sin(u * Math.PI) // se apaga en los extremos
        const y = 60 + Math.sin(u * Math.PI * 2 * freq + t * speed * 2 + phase) * amp * env
        d += (x ? 'L' : 'M') + x + ' ' + y.toFixed(2)
      }
      p.setAttribute('d', d)
    })
  }
  draw(0.8)
  if (reducedMotion) return
  const loop = (now) => { draw(now / 1000); raf = requestAnimationFrame(loop) }
  new IntersectionObserver(([e]) => {
    cancelAnimationFrame(raf)
    if (e.isIntersecting) raf = requestAnimationFrame(loop)
  }).observe(svg)
}
soundwave(document.querySelector('[data-soundwave]'))

initCounters()
