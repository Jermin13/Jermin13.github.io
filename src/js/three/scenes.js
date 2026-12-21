import { HemisphereLight, DirectionalLight, PointLight, Group, MathUtils, BufferGeometry, Float32BufferAttribute, LineSegments, LineBasicMaterial, IcosahedronGeometry, OctahedronGeometry, EdgesGeometry } from 'three'
import { createStage, enableDrag } from './stage.js'
import { ribbedKnot, wireKnot, wireGear, wireSheet, wireRing, wireSphere } from './shapes.js'

const lerp = MathUtils.lerp

/** Portada: escultura sólida que gira con el scroll y se puede arrastrar. */
export function mountHeroKnot(container, { getScroll = () => 0, pauseButton } = {}) {
  const stage = createStage(container, { fov: 32, z: 14.5 })
  const { scene } = stage
  scene.add(new HemisphereLight('#fff4ea', '#5a2a10', 1.4))
  const key = new DirectionalLight('#ffffff', 2.6); key.position.set(4, 6, 8); scene.add(key)
  const rim = new DirectionalLight('#ffb48a', 1.6); rim.position.set(-6, -2, -4); scene.add(rim)
  const fill = new PointLight('#ff6a2a', 18, 20); fill.position.set(-3, 3, 5); scene.add(fill)

  const holder = new Group()
  const knot = ribbedKnot()
  holder.add(knot)
  holder.rotation.set(0.2, -0.12, 0.1)
  scene.add(holder)
  const drag = enableDrag(container, knot)

  stage.onFrame((t, dt, p) => {
    const s = getScroll()
    knot.rotation.z += dt * 0.12
    drag(dt)
    holder.rotation.y = -0.12 + s * Math.PI * 1.2 + p.x * 0.25
    holder.rotation.x = 0.2 + p.y * -0.2 + s * 0.6
    holder.position.y = Math.sin(t * 0.8) * 0.12
  })

  if (pauseButton) {
    pauseButton.addEventListener('click', () => {
      stage.setPaused(!stage.paused)
      pauseButton.setAttribute('aria-pressed', String(stage.paused))
      // Icono: pausa mientras gira, reproducir cuando está detenido
      pauseButton.querySelector('.art-control__icon path')?.setAttribute('d', stage.paused ? 'M8 5v14l11-7z' : 'M7 5h3v14H7zm7 0h3v14h-3z')
      pauseButton.querySelector('[data-label]').textContent = document.documentElement.lang === 'en' ? (stage.paused ? 'Resume animation' : 'Drag to rotate') : (stage.paused ? 'Reanudar animación' : 'Arrastra para girar')
    })
  }
  return stage
}

/**
 * Nudo de malla para páginas interiores.
 * variant: 'draw' (se dibuja con el scroll), 'glow' (luminoso en fondo oscuro), 'float' (flota y sigue el cursor)
 */
export function mountWireKnot(container, { variant = 'float', getProgress = () => 1, strands, color, opacity } = {}) {
  const stage = createStage(container, { fov: 34, z: 12, toneMapping: false })
  const knot = wireKnot({
    strands: strands ?? (variant === 'glow' ? 34 : 24),
    color: color ?? (variant === 'glow' ? '#ff6a2a' : '#ff4f12'),
    opacity: opacity ?? (variant === 'glow' ? 0.75 : 0.85),
    additive: variant === 'glow',
    radius: 0.55,
  })
  const holder = new Group(); holder.add(knot); stage.scene.add(holder)
  const api = { spin: 0, pulse: 0 }

  stage.onFrame((t, dt, p) => {
    if (variant === 'draw') knot.userData.setDraw(getProgress())
    // 'scroll': el nudo está completo y gira según el avance de la página
    if (variant === 'scroll') {
      const target = getProgress() * Math.PI * 2.4
      knot.rotation.y += (target - knot.rotation.y) * 0.08
    }
    api.spin = lerp(api.spin, 0, 0.04)
    api.pulse = lerp(api.pulse, 0, 0.05)
    knot.rotation.z += dt * (0.18 + api.spin)
    holder.rotation.x = lerp(holder.rotation.x, 0.5 + p.y * 0.35, 0.08)
    holder.rotation.y = lerp(holder.rotation.y, p.x * 0.5 + Math.sin(t * 0.3) * 0.2, 0.08)
    const s = 1 + api.pulse * 0.08 + Math.sin(t * 1.2) * 0.012
    holder.scale.setScalar(s)
    if (variant === 'glow') knot.userData.material.opacity = 0.6 + Math.sin(t * 1.6) * 0.12
  })

  return {
    stage,
    /** Pequeño impulso: se usa al cambiar los filtros de proyectos */
    kick() { api.spin = 2.2; api.pulse = 1 },
  }
}

/** Tres engranajes de malla en zigzag, girando sincronizados en sentidos opuestos. */
export function mountGears(container, { getProgress = () => 0 } = {}) {
  const stage = createStage(container, { fov: 30, z: 11, toneMapping: false })
  const g1 = wireGear({ teeth: 12, outer: 1.05, inner: 0.86 })
  const g2 = wireGear({ teeth: 16, outer: 1.4, inner: 1.2, hole: 0.38 })
  const g3 = wireGear({ teeth: 12, outer: 1.05, inner: 0.86 })
  g1.position.set(-0.9, 2.25, 0)
  g2.position.set(0.95, 0.15, 0)
  g3.position.set(-0.9, -2.05, 0)
  const holder = new Group(); holder.add(g1, g2, g3); holder.rotation.set(-0.35, 0.45, 0)
  stage.scene.add(holder)
  stage.onFrame((t, dt, p) => {
    const s = getProgress() * 4
    const base = t * 0.35 + s
    g1.rotation.z = base
    g2.rotation.z = -base * (12 / 16) + 0.12
    g3.rotation.z = base + 0.2
    holder.rotation.y = lerp(holder.rotation.y, 0.45 + p.x * 0.35, 0.06)
    holder.rotation.x = lerp(holder.rotation.x, -0.35 + p.y * 0.25, 0.06)
  })
  return stage
}

/** Cuatro hojas de malla que levitan de forma independiente. */
export function mountSheets(container) {
  const stage = createStage(container, { fov: 30, z: 12, toneMapping: false })
  stage.camera.position.set(0, 7.5, 9.5)
  stage.camera.lookAt(0, 0, 0)
  const holder = new Group()
  const sheets = [0, 1, 2, 3].map((i) => {
    const s = wireSheet({ bend: 0.35 + i * 0.04 })
    s.position.y = 1.9 - i * 1.25
    s.rotation.y = -0.5
    s.userData.phase = i * 1.3
    holder.add(s)
    return s
  })
  stage.scene.add(holder)
  stage.onFrame((t, dt, p) => {
    sheets.forEach((s, i) => {
      const ph = s.userData.phase
      s.position.y = 2.1 - i * 1.4 + Math.sin(t * 0.9 + ph) * 0.16
      s.rotation.z = Math.sin(t * 0.6 + ph) * 0.05
      s.rotation.x = 0.28 + Math.cos(t * 0.7 + ph) * 0.06
      s.rotation.y = -0.5 + Math.sin(t * 0.4 + ph) * 0.06 + p.x * 0.15
    })
    holder.rotation.x = lerp(holder.rotation.x, p.y * 0.12, 0.05)
  })
  return stage
}

/**
 * Piezas decorativas en el mismo lenguaje de malla naranja.
 * type: 'gyro' (anillos tipo giroscopio), 'globe' (esfera con anillo orbital),
 *       'gear' (par de engranajes), 'sheet' (dos hojas levitando), 'knot' (nudo de malla pequeño)
 */
export function mountDeco(container, { type = 'gyro', getProgress = () => 0 } = {}) {
  const stage = createStage(container, { fov: 30, z: type === 'sheet' ? 11 : type === 'globe' ? 10 : type === 'tower' ? 17 : 8.6, toneMapping: false })
  const holder = new Group()
  stage.scene.add(holder)
  let tick = () => {}

  if (type === 'gyro') {
    const rings = [2.1, 1.65, 1.2].map((R, i) => {
      const r = wireRing({ R, r: 0.07 + i * 0.015, opacity: 0.9 - i * 0.18 })
      holder.add(r); return r
    })
    const core = wireSphere({ radius: 0.55, lat: 8, lon: 12, opacity: 0.55 })
    holder.add(core)
    tick = (t, s) => {
      rings[0].rotation.set(t * 0.22 + s, 0.4, 0)
      rings[1].rotation.set(0.9, t * 0.3 + s * 1.3, 0.2)
      rings[2].rotation.set(t * 0.18, 0.3, t * 0.26 + s)
      core.rotation.y = -t * 0.2
    }
  } else if (type === 'globe') {
    const sphere = wireSphere({ radius: 1.55, opacity: 0.5 })
    const orbit = wireRing({ R: 2.35, r: 0.05, tube: 6, opacity: 0.85 })
    orbit.rotation.x = 1.25
    holder.add(sphere, orbit)
    holder.rotation.z = 0.35
    tick = (t, s) => { sphere.rotation.y = t * 0.15 + s * 2; orbit.rotation.z = -t * 0.25 }
  } else if (type === 'gear') {
    const a = wireGear({ teeth: 14, outer: 1.25, inner: 1.05, hole: 0.34 })
    const b = wireGear({ teeth: 10, outer: 0.92, inner: 0.75 })
    a.position.set(-0.55, 0.45, 0); b.position.set(1.32, -0.95, 0)
    holder.add(a, b); holder.rotation.set(-0.4, 0.5, 0)
    tick = (t, s) => { const k = t * 0.3 + s * 3; a.rotation.z = k; b.rotation.z = -k * 1.4 + 0.15 }
  } else if (type === 'sheet') {
    stage.camera.position.set(0, 4.4, 7); stage.camera.lookAt(0, 0, 0)
    const sh = [0, 1].map((i) => { const s = wireSheet({ w: 3, h: 2, bend: 0.4 + i * 0.05 }); holder.add(s); return s })
    tick = (t) => sh.forEach((s, i) => {
      s.position.y = 0.75 - i * 1.5 + Math.sin(t * 0.8 + i * 1.6) * 0.15
      s.rotation.set(0.3 + Math.cos(t * 0.6 + i) * 0.05, -0.5 + Math.sin(t * 0.4 + i) * 0.06, Math.sin(t * 0.5 + i) * 0.04)
    })
  } else if (type === 'tower') {
    // Torre de hiperboloides: líneas rectas que se tuercen entre anillos, apiladas en vertical
    const pts = []
    const levels = 4, H = 9.2, n = 36, r = 0.95, twist = Math.PI * 0.55
    for (let L = 0; L < levels; L++) {
      const y0 = -H / 2 + (L * H) / levels, y1 = y0 + H / levels
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2 + L * 0.3
        for (const dir of [1, -1]) pts.push(Math.cos(a) * r, y0, Math.sin(a) * r, Math.cos(a + dir * twist) * r, y1, Math.sin(a + dir * twist) * r)
      }
    }
    for (let L = 0; L <= levels; L++) {
      const y = -H / 2 + (L * H) / levels
      for (let i = 0; i < 96; i++) {
        const a = (i / 96) * Math.PI * 2, b = ((i + 1) / 96) * Math.PI * 2
        pts.push(Math.cos(a) * r, y, Math.sin(a) * r, Math.cos(b) * r, y, Math.sin(b) * r)
      }
    }
    const g = new BufferGeometry(); g.setAttribute('position', new Float32BufferAttribute(pts, 3))
    const tower = new LineSegments(g, new LineBasicMaterial({ color: '#ff4f12', transparent: true, opacity: 0.55 }))
    holder.add(tower)
    tick = (t, s) => { tower.rotation.y = t * 0.12 + s * Math.PI }
  } else if (type === 'poly') {
    // Poliedro: icosaedro facetado con un octaedro dentro, girando en sentidos opuestos
    const outer = new LineSegments(new EdgesGeometry(new IcosahedronGeometry(1.75, 1)), new LineBasicMaterial({ color: '#ff4f12', transparent: true, opacity: 0.9 }))
    const inner = new LineSegments(new EdgesGeometry(new OctahedronGeometry(0.85, 0)), new LineBasicMaterial({ color: '#ff4f12', transparent: true, opacity: 0.55 }))
    holder.add(outer, inner)
    tick = (t, s) => { outer.rotation.set(t * 0.18, t * 0.24 + s * 2, 0); inner.rotation.set(-t * 0.3, -t * 0.4, t * 0.2) }
  } else if (type === 'helix') {
    const pts = []
    const turns = 2.2, n = 220, R = 0.95, H = 4.4
    const at = (i, off) => { const a = (i / n) * Math.PI * 2 * turns + off; return [Math.cos(a) * R, (i / n - 0.5) * H, Math.sin(a) * R] }
    for (const off of [0, Math.PI]) for (let i = 0; i < n; i++) pts.push(...at(i, off), ...at(i + 1, off))
    for (let i = 0; i <= n; i += 10) pts.push(...at(i, 0), ...at(i, Math.PI))
    const g = new BufferGeometry(); g.setAttribute('position', new Float32BufferAttribute(pts, 3))
    const helix = new LineSegments(g, new LineBasicMaterial({ color: '#ff4f12', transparent: true, opacity: 0.85 }))
    const halo = wireRing({ R: 1.5, r: 0.04, tube: 5, opacity: 0.5 }); halo.rotation.x = Math.PI / 2
    holder.add(helix, halo); holder.rotation.z = -0.5
    tick = (t, s) => { helix.rotation.y = t * 0.35 + s * 2; halo.rotation.z = -t * 0.2 }
  } else {
    const k = wireKnot({ strands: 14, opacity: 0.85, scale: 0.62 })
    k.userData.setDraw?.(1)
    holder.add(k)
    tick = (t, s) => { k.rotation.z = t * 0.15; k.rotation.y = s * Math.PI * 1.5 }
  }

  stage.onFrame((t, dt, p) => {
    tick(t, getProgress())
    holder.rotation.y = lerp(holder.rotation.y, (type === 'gear' ? 0.5 : 0) + p.x * 0.3, 0.05)
    holder.rotation.x = lerp(holder.rotation.x, (type === 'gear' ? -0.4 : 0) + p.y * 0.2, 0.05)
  })
  return stage
}
