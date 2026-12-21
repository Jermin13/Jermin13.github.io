import {
  Curve, Vector3, TubeGeometry, MeshStandardMaterial, MeshPhysicalMaterial, Mesh, BufferGeometry, Float32BufferAttribute,
  LineBasicMaterial, LineSegments, LineLoop, Group, Color, Shape, Path, ExtrudeGeometry, EdgesGeometry, MeshBasicMaterial,
  AdditiveBlending, NormalBlending, DoubleSide,
} from 'three'

export const ORANGE = new Color('#ff4f12')

/** Curva del nudo de trébol: el símbolo de "trinidad" que da identidad al portafolio. */
export class TrefoilCurve extends Curve {
  constructor(scale = 1) { super(); this.scale = scale }
  getPoint(t, target = new Vector3()) {
    const a = t * Math.PI * 2
    const x = Math.sin(a) + 2 * Math.sin(2 * a)
    const y = Math.cos(a) - 2 * Math.cos(2 * a)
    const z = -Math.sin(3 * a)
    return target.set(x, y, z * 1.25).multiplyScalar(this.scale)
  }
}

/** Nudo sólido con anillos, como una manguera corrugada (escultura de la portada). */
export function ribbedKnot({ radius = 0.62, ribs = 260, depth = 0.07, tubular = 1400, radial = 40 } = {}) {
  const curve = new TrefoilCurve(1)
  const geo = new TubeGeometry(curve, tubular, radius, radial, true)
  const pos = geo.attributes.position
  const center = new Vector3()
  const v = new Vector3()
  for (let i = 0; i <= tubular; i++) {
    const u = i / tubular
    curve.getPointAt(u, center)
    const k = 1 + depth * Math.pow(Math.abs(Math.sin(u * ribs * Math.PI)), 0.6)
    for (let j = 0; j <= radial; j++) {
      const idx = i * (radial + 1) + j
      v.fromBufferAttribute(pos, idx).sub(center).multiplyScalar(k).add(center)
      pos.setXYZ(idx, v.x, v.y, v.z)
    }
  }
  geo.computeVertexNormals()
  const mat = new MeshPhysicalMaterial({
    color: '#ff4a0c', roughness: 0.38, metalness: 0.0, clearcoat: 0.35, clearcoatRoughness: 0.5, sheen: 0.4, sheenColor: new Color('#ff9a5c'),
  })
  return new Mesh(geo, mat)
}

/**
 * Nudo de líneas (malla): varias copias del recorrido desplazadas alrededor del tubo.
 * Es el estilo "tuberías" de las páginas interiores. Admite dibujo progresivo.
 */
export function wireKnot({ strands = 26, radius = 0.5, segments = 900, color = ORANGE, opacity = 0.9, additive = false, scale = 1 } = {}) {
  const curve = new TrefoilCurve(scale)
  const frames = curve.computeFrenetFrames(segments, true)
  const group = new Group()
  const mat = new LineBasicMaterial({
    color, transparent: true, opacity, depthWrite: false, blending: additive ? AdditiveBlending : NormalBlending,
  })
  const lines = []
  for (let s = 0; s < strands; s++) {
    const theta = (s / strands) * Math.PI * 2
    const pts = []
    const p = new Vector3()
    for (let i = 0; i <= segments; i++) {
      const u = i / segments
      curve.getPointAt(u, p)
      const N = frames.normals[i % segments]
      const B = frames.binormals[i % segments]
      // Pequeña torsión para que las líneas se entrelacen como en el boceto
      const th = theta + u * Math.PI * 2 * 1
      const r = radius * scale
      pts.push(
        p.x + r * (Math.cos(th) * N.x + Math.sin(th) * B.x),
        p.y + r * (Math.cos(th) * N.y + Math.sin(th) * B.y),
        p.z + r * (Math.cos(th) * N.z + Math.sin(th) * B.z),
      )
    }
    const g = new BufferGeometry()
    g.setAttribute('position', new Float32BufferAttribute(pts, 3))
    const line = new LineLoop(g, mat)
    group.add(line)
    lines.push(line)
  }
  group.userData.material = mat
  /** 0..1: porcentaje del recorrido dibujado */
  group.userData.setDraw = (p) => {
    const n = Math.max(2, Math.floor(p * (segments + 1)))
    lines.forEach((l) => l.geometry.setDrawRange(0, n))
  }
  return group
}

/** Engranaje de malla naranja: contorno extruido + anillos interiores. */
export function wireGear({ teeth = 12, outer = 1, inner = 0.82, hole = 0.3, depth = 0.28, color = ORANGE } = {}) {
  const shape = new Shape()
  const steps = teeth * 4
  for (let i = 0; i <= steps; i++) {
    const a = (i / steps) * Math.PI * 2
    const r = (i % 4 === 0 || i % 4 === 1) ? outer : inner
    const x = Math.cos(a) * r, y = Math.sin(a) * r
    i === 0 ? shape.moveTo(x, y) : shape.lineTo(x, y)
  }
  const h = new Path()
  h.absarc(0, 0, hole, 0, Math.PI * 2, true)
  shape.holes.push(h)
  const geo = new ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: 24 })
  geo.translate(0, 0, -depth / 2)
  const group = new Group()
  group.add(new LineSegments(new EdgesGeometry(geo, 1), new LineBasicMaterial({ color, transparent: true, opacity: 0.95 })))
  group.add(new Mesh(geo, new MeshBasicMaterial({ color, transparent: true, opacity: 0.08, side: DoubleSide, depthWrite: false })))
  // Anillos concéntricos y radios: refuerzan el aspecto de malla
  const ringMat = new LineBasicMaterial({ color, transparent: true, opacity: 0.55 })
  for (const rr of [hole + 0.12, (hole + inner) / 2, inner - 0.08]) {
    const pts = []
    for (let i = 0; i <= 96; i++) { const a = (i / 96) * Math.PI * 2; pts.push(Math.cos(a) * rr, Math.sin(a) * rr, 0) }
    const g = new BufferGeometry(); g.setAttribute('position', new Float32BufferAttribute(pts, 3))
    group.add(new LineLoop(g, ringMat))
  }
  const spokes = []
  for (let i = 0; i < teeth; i++) {
    const a = (i / teeth) * Math.PI * 2
    spokes.push(Math.cos(a) * (hole + 0.12), Math.sin(a) * (hole + 0.12), 0, Math.cos(a) * (inner - 0.08), Math.sin(a) * (inner - 0.08), 0)
  }
  const sg = new BufferGeometry(); sg.setAttribute('position', new Float32BufferAttribute(spokes, 3))
  group.add(new LineSegments(sg, new LineBasicMaterial({ color, transparent: true, opacity: 0.35 })))
  return group
}

/** Hoja curva de malla (cuadrícula de líneas) para la sección de Tecnologías. */
export function wireSheet({ w = 3.2, h = 2.2, nx = 30, ny = 22, bend = 0.35, color = ORANGE } = {}) {
  const pts = []
  const f = (x, y) => Math.sin((x / w) * Math.PI) * bend - Math.cos((y / h) * Math.PI * 0.9) * bend * 0.6
  const P = (i, j) => {
    const x = (i / nx - 0.5) * w
    const y = (j / ny - 0.5) * h
    return [x, f(x + w / 2, y + h / 2), y]
  }
  for (let j = 0; j <= ny; j++) for (let i = 0; i < nx; i++) pts.push(...P(i, j), ...P(i + 1, j))
  for (let i = 0; i <= nx; i++) for (let j = 0; j < ny; j++) pts.push(...P(i, j), ...P(i, j + 1))
  const g = new BufferGeometry(); g.setAttribute('position', new Float32BufferAttribute(pts, 3))
  const group = new Group()
  group.add(new LineSegments(g, new LineBasicMaterial({ color, transparent: true, opacity: 0.75 })))
  // Borde más marcado
  const edge = []
  for (let i = 0; i < nx; i++) edge.push(...P(i, 0), ...P(i + 1, 0), ...P(i, ny), ...P(i + 1, ny))
  for (let j = 0; j < ny; j++) edge.push(...P(0, j), ...P(0, j + 1), ...P(nx, j), ...P(nx, j + 1))
  const eg = new BufferGeometry(); eg.setAttribute('position', new Float32BufferAttribute(edge, 3))
  group.add(new LineSegments(eg, new LineBasicMaterial({ color: '#c2410c' })))
  return group
}

/** Anillo de malla: un toro de líneas finas (meridianos + paralelos). */
export function wireRing({ R = 1.6, r = 0.12, seg = 160, tube = 10, color = ORANGE, opacity = 0.85 } = {}) {
  const pts = []
  const at = (u, v) => [(R + r * Math.cos(v)) * Math.cos(u), (R + r * Math.cos(v)) * Math.sin(u), r * Math.sin(v)]
  for (let j = 0; j < tube; j++) {
    const v = (j / tube) * Math.PI * 2
    for (let i = 0; i < seg; i++) pts.push(...at((i / seg) * Math.PI * 2, v), ...at(((i + 1) / seg) * Math.PI * 2, v))
  }
  for (let i = 0; i < seg; i += 4) {
    const u = (i / seg) * Math.PI * 2
    for (let j = 0; j < tube; j++) pts.push(...at(u, (j / tube) * Math.PI * 2), ...at(u, ((j + 1) / tube) * Math.PI * 2))
  }
  const g = new BufferGeometry(); g.setAttribute('position', new Float32BufferAttribute(pts, 3))
  return new LineSegments(g, new LineBasicMaterial({ color, transparent: true, opacity }))
}

/** Esfera de malla con paralelos y meridianos. */
export function wireSphere({ radius = 1.6, lat = 14, lon = 22, color = ORANGE, opacity = 0.6 } = {}) {
  const pts = []
  const P = (t, f) => [radius * Math.sin(t) * Math.cos(f), radius * Math.cos(t), radius * Math.sin(t) * Math.sin(f)]
  const n = 96
  for (let a = 1; a < lat; a++) {
    const t = (a / lat) * Math.PI
    for (let i = 0; i < n; i++) pts.push(...P(t, (i / n) * Math.PI * 2), ...P(t, ((i + 1) / n) * Math.PI * 2))
  }
  for (let b = 0; b < lon; b++) {
    const f = (b / lon) * Math.PI * 2
    for (let i = 0; i < n / 2; i++) pts.push(...P((i / (n / 2)) * Math.PI, f), ...P(((i + 1) / (n / 2)) * Math.PI, f))
  }
  const g = new BufferGeometry(); g.setAttribute('position', new Float32BufferAttribute(pts, 3))
  return new LineSegments(g, new LineBasicMaterial({ color, transparent: true, opacity }))
}
