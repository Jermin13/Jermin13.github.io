import { WebGLRenderer, Scene, PerspectiveCamera, Clock, SRGBColorSpace, ACESFilmicToneMapping } from 'three'

const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches

/**
 * Escenario 3D reutilizable.
 * - Se ajusta al tamaño del contenedor.
 * - Se pausa cuando sale de la pantalla o la pestaña está oculta (ahorra batería y CPU).
 * - Con "movimiento reducido" dibuja un solo cuadro estático.
 */
export function createStage(container, { fov = 35, z = 9, alpha = true, toneMapping = true } = {}) {
  const renderer = new WebGLRenderer({ antialias: true, alpha, powerPreference: 'low-power' })
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2))
  renderer.outputColorSpace = SRGBColorSpace
  if (toneMapping) renderer.toneMapping = ACESFilmicToneMapping
  renderer.domElement.setAttribute('aria-hidden', 'true')
  container.appendChild(renderer.domElement)

  const scene = new Scene()
  const camera = new PerspectiveCamera(fov, 1, 0.1, 100)
  camera.position.set(0, 0, z)

  const clock = new Clock()
  const frames = new Set()
  const pointer = { x: 0, y: 0, tx: 0, ty: 0 }
  let visible = true
  let running = false
  let paused = false

  const resize = () => {
    const w = container.clientWidth || 1
    const h = container.clientHeight || 1
    renderer.setSize(w, h, false)
    camera.aspect = w / h
    camera.updateProjectionMatrix()
    if (reduced || paused) render()
  }
  new ResizeObserver(resize).observe(container)

  container.addEventListener('pointermove', (e) => {
    const r = container.getBoundingClientRect()
    pointer.tx = ((e.clientX - r.left) / r.width) * 2 - 1
    pointer.ty = -(((e.clientY - r.top) / r.height) * 2 - 1)
  }, { passive: true })
  container.addEventListener('pointerleave', () => { pointer.tx = 0; pointer.ty = 0 }, { passive: true })

  function render() {
    renderer.render(scene, camera)
  }

  function loop() {
    if (!running) return
    const dt = Math.min(clock.getDelta(), 0.05)
    const t = clock.elapsedTime
    pointer.x += (pointer.tx - pointer.x) * 0.06
    pointer.y += (pointer.ty - pointer.y) * 0.06
    frames.forEach((fn) => fn(t, dt, pointer))
    render()
    requestAnimationFrame(loop)
  }

  function start() {
    if (running || reduced || paused || !visible || document.hidden) return
    running = true
    clock.getDelta()
    requestAnimationFrame(loop)
  }
  function stop() { running = false }

  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting
    visible ? start() : stop()
  }).observe(container)
  document.addEventListener('visibilitychange', () => (document.hidden ? stop() : start()))

  resize()

  return {
    renderer, scene, camera, pointer, reduced,
    onFrame(fn) { frames.add(fn); if (reduced) { fn(1.2, 0, pointer); render() } },
    render,
    start,
    setPaused(v) { paused = v; v ? stop() : start() },
    get paused() { return paused },
  }
}

/** Rotación por arrastre (ratón o táctil) con inercia suave. */
export function enableDrag(el, target, { strength = 0.006 } = {}) {
  const state = { vx: 0, vy: 0, dragging: false, lx: 0, ly: 0 }
  el.style.touchAction = 'pan-y'
  el.addEventListener('pointerdown', (e) => {
    // Los botones dentro del escenario (pausa) deben recibir su clic: no capturar ese toque
    if (e.target.closest('button, a')) return
    state.touch = e.pointerType === 'touch'
    state.dragging = true; state.lx = e.clientX; state.ly = e.clientY
    el.setPointerCapture(e.pointerId); el.style.cursor = 'grabbing'
  })
  el.addEventListener('pointermove', (e) => {
    if (!state.dragging) return
    // En pantallas táctiles el dedo recorre menos distancia: giro más sensible
    const k = state.touch ? strength * 2.5 : strength
    state.vy = (e.clientX - state.lx) * k
    state.vx = (e.clientY - state.ly) * k
    state.lx = e.clientX; state.ly = e.clientY
  })
  const end = () => { state.dragging = false; el.style.cursor = 'grab' }
  el.addEventListener('pointerup', end)
  el.addEventListener('pointercancel', end)
  el.style.cursor = 'grab'
  return (dt) => {
    target.rotation.y += state.vy
    target.rotation.x += state.vx
    state.vx *= 0.92; state.vy *= 0.92
  }
}
