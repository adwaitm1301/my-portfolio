import * as THREE from 'three'
import { Blocks } from '../shared/kit'
import { path, place, slab } from '../shared/models'

const CARBON = '#0d0e11'
const PALE = '#eceae4'

/** Where the wheels sit: along, across, radius, width. */
export const AXLES = [
  [1.72, -0.8, 0.355, 0.31],
  [1.72, 0.8, 0.355, 0.31],
  [-1.78, -0.77, 0.36, 0.4],
  [-1.78, 0.77, 0.36, 0.4],
]

/** Cross-sections along x (x, across, up, half width, half height, squareness), skinned into one smooth body. */
function skin(b: Blocks, rows: number[][], paint: (x: number, up: number) => string | null, steps = FINE[0], around = FINE[1]) {
  rows = [...rows].sort((p, q) => p[0] - q[0])
  const fine: number[][] = []
  for (let i = 0; i + 1 < rows.length; i++)
    for (let k = 0; k < steps; k++) {
      const t = k / steps
      const [p, q, r, s] = [rows[Math.max(0, i - 1)], rows[i], rows[i + 1], rows[Math.min(rows.length - 1, i + 2)]]
      fine.push(
        q.map((_, c) => {
          const m = i ? (r[c] - p[c]) / (r[0] - p[0]) : (r[c] - q[c]) / (r[0] - q[0])
          const n = i + 2 < rows.length ? (s[c] - q[c]) / (s[0] - q[0]) : (r[c] - q[c]) / (r[0] - q[0])
          const d = r[0] - q[0]
          return q[c] * (1 + 2 * t) * (1 - t) ** 2 + m * d * t * (1 - t) ** 2 + r[c] * t * t * (3 - 2 * t) + n * d * t * t * (t - 1)
        }),
      )
    }
  fine.push(rows[rows.length - 1])
  const pos: number[] = []
  for (const [x, z, y, w, h, n] of fine)
    for (let k = 0; k < around; k++) {
      const a = (k / around) * Math.PI * 2
      const [c, s] = [Math.cos(a), Math.sin(a)]
      pos.push(x, y + h * Math.sign(s) * Math.abs(s) ** (2 / n), z + w * Math.sign(c) * Math.abs(c) ** (2 / n))
    }
  const groups = new Map<string | null, number[]>()
  const put = (c: string | null, ...i: number[]) => {
    if (!groups.has(c)) groups.set(c, [])
    groups.get(c)!.push(...i)
  }
  for (let i = 0; i + 1 < fine.length; i++)
    for (let k = 0; k < around; k++) {
      const j = (k + 1) % around
      const [A, B, C, D] = [i * around + k, (i + 1) * around + k, (i + 1) * around + j, i * around + j]
      put(paint((fine[i][0] + fine[i + 1][0]) / 2, Math.sin(((k + 0.5) / around) * Math.PI * 2)), A, B, C, A, C, D)
    }
  const last = (fine.length - 1) * around
  for (let k = 1; k + 1 < around; k++) put(CARBON, last, last + k + 1, last + k), put(CARBON, 0, k, k + 1)
  const whole = new THREE.BufferGeometry()
  whole.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  whole.setIndex([...groups.values()].flat())
  whole.computeVertexNormals()
  for (const [c, idx] of groups) {
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', whole.getAttribute('position'))
    g.setAttribute('normal', whole.getAttribute('normal'))
    g.setIndex(idx)
    // null is the team colour, which takes the tint of each car
    if (c === null) b.finish(0.2, 0.15, 0)
    else b.finish(c === CARBON ? 0.42 : 0.22, 0.1, -1)
    b.add(g, c ?? BODY)
  }
}
let BODY = '#ffffff'
let FINE = [4, 22]

/** A Grand Prix car facing +x, about five metres long. `plain` leaves out what nobody can see from above, and has its wheels on. */
export function formula(color: string, plain = false) {
  BODY = color
  FINE = plain ? [1, 10] : [4, 22]
  const b = new Blocks()
  const both = [-1, 1]
  const plate = (pts: number[][], y: number, h: number, c: string) => {
    const s = new THREE.Shape(pts.map(([x, z]) => new THREE.Vector2(x, z)))
    b.add(new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: false }).rotateX(-Math.PI / 2), c, place(0, y, 0))
  }
  const twin = (pts: number[][]) => [...pts, ...pts.map(([x, z]) => [x, -z]).reverse()]
  const foil = (x: number, y: number, chord: number, tilt: number, span: number, c: string | null, thick = 0.07) => {
    if (c === null) b.finish(0.2, 0.15, 0)
    else b.finish(0.4, 0.1, -1)
    b.add(slab(path([[0, 0], [chord * 0.35, thick * chord * 3, chord, 0.012], [chord, 0], [chord * 0.4, thick * chord * 0.8, 0, -0.008]]), span, 0), c ?? color, place(x, y, 0, 0, 0, tilt))
  }
  const rod = (p: number[], q: number[], r: number, c: string) => {
    const [a, d] = [new THREE.Vector3(...p), new THREE.Vector3(...q)]
    const m = new THREE.Matrix4().compose(a.clone().add(d).multiplyScalar(0.5), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().sub(a).normalize()), new THREE.Vector3(1, 1, 0.45))
    b.add(new THREE.CylinderGeometry(r, r, a.distanceTo(d), 6), c, m)
  }

  // floor, with the plank and the kick up into the diffuser
  b.finish(0.5, 0.1, -1)
  plate(twin([[1.05, 0.3], [0.75, 0.68], [0.2, 0.76], [-1.2, 0.76], [-1.42, 0.5], [-2.1, 0.44]]), 0.055, 0.035, CARBON)
  b.add(new THREE.BoxGeometry(0.62, 0.03, 0.96), CARBON, place(-2.1, 0.17, 0, 0, 0, -0.42))
  if (!plain) for (const z of [-0.42, -0.2, 0, 0.2, 0.42]) b.box(-2.13, 0.07, z, 0.5, 0.2, 0.014, '#1b1c20')

  // nose and survival cell
  skin(b, [
    [2.62, 0, 0.2, 0.06, 0.035, 2.2],
    [2.4, 0, 0.25, 0.1, 0.06, 2.4],
    [1.9, 0, 0.35, 0.145, 0.1, 2.6],
    [1.3, 0, 0.42, 0.2, 0.15, 2.8],
    [0.75, 0, 0.45, 0.28, 0.2, 3],
    [0.3, 0, 0.47, 0.32, 0.21, 3],
    [-0.4, 0, 0.45, 0.31, 0.2, 3],
    [-1.3, 0, 0.36, 0.17, 0.2, 2.6],
    [-2.0, 0, 0.32, 0.08, 0.13, 2.4],
  ], (x, up) => (x > 2.28 ? PALE : up < -0.55 ? CARBON : up > 0.82 && x > 0.8 ? PALE : null))
  // air box and engine cover
  skin(b, [
    [-0.2, 0, 0.83, 0.1, 0.1, 2.4],
    [-0.42, 0, 0.77, 0.15, 0.17, 2.4],
    [-0.9, 0, 0.62, 0.17, 0.24, 2.3],
    [-1.5, 0, 0.5, 0.1, 0.2, 2.2],
    [-2.0, 0, 0.42, 0.045, 0.12, 2.2],
  ], (x, up) => (x > -0.55 && up > 0.35 ? CARBON : null))
  b.finish(0.2, 0.15, 0).add(slab(path([[-0.75, 0.8], [-1.75, 0.8], [-1.8, 0.5], [-1.2, 0.6]]), 0.016, 0), color)
  // side pods, undercut and tucked in towards the back
  for (const s of both)
    skin(b, [
      [0.5, s * 0.5, 0.49, 0.15, 0.11, 3.4],
      [0.3, s * 0.52, 0.46, 0.21, 0.15, 3.2],
      [-0.2, s * 0.5, 0.41, 0.22, 0.18, 2.8],
      [-0.8, s * 0.4, 0.32, 0.19, 0.16, 2.6],
      [-1.35, s * 0.25, 0.24, 0.12, 0.1, 2.4],
      [-1.7, s * 0.16, 0.2, 0.05, 0.05, 2.2],
    ], (x, up) => (up < -0.4 ? CARBON : x > 0.02 && x < 0.2 ? PALE : null))

  // cockpit, driver, halo
  b.finish(0.85, 0, -1).add(new THREE.SphereGeometry(1, plain ? 8 : 16, plain ? 4 : 8), '#060607', place(0.12, 0.655, 0, 0, 0, 0, 0.46, 0.045, 0.225))
  b.finish(0.12, 0.1, -1).add(new THREE.SphereGeometry(0.135, plain ? 8 : 16, plain ? 6 : 12), '#f5c11c', place(-0.02, 0.77, 0, 0, 0, 0, 1.08, 1, 0.95))
  b.finish(0.05, 0.2, -1).add(new THREE.SphereGeometry(0.137, 14, 5, -0.95 + Math.PI, 1.9, 1.2, 0.55), '#0b0f18', place(-0.015, 0.775, 0, 0, 0, 0, 1.1, 1, 0.97))
  b.finish(0.35, 0.3, -1)
  const ring = new THREE.CatmullRomCurve3([[-0.42, 0.72, 0.27], [-0.1, 0.86, 0.285], [0.3, 0.885, 0.2], [0.47, 0.875, 0], [0.3, 0.885, -0.2], [-0.1, 0.86, -0.285], [-0.42, 0.72, -0.27]].map((p) => new THREE.Vector3(...p)))
  b.add(new THREE.TubeGeometry(ring, plain ? 10 : 26, 0.032, plain ? 5 : 8), '#17181c')
  rod([0.47, 0.87, 0], [0.72, 0.62, 0], 0.028, '#17181c')

  // front wing: four elements a side, end plates and pylons
  for (let k = 0; k < (plain ? 2 : 4); k++) foil(2.28 + k * -0.02 + (k ? -0.02 : 0.05), 0.09 + k * 0.048, 0.3 - k * 0.035, -0.08 - k * 0.12, 1.86, k === 1 ? null : k === 3 ? PALE : CARBON)
  for (const s of both) {
    b.finish(0.2, 0.15, 0).add(slab(path([[2.05, 0.07], [2.66, 0.07], [2.6, 0.17], [2.2, 0.33], [2.03, 0.31]]), 0.022, 0), color, place(0, 0, s * 0.935))
    b.finish(0.4, 0.1, -1).box(2.45, 0.11, s * 0.075, 0.2, 0.13, 0.02, CARBON)
  }

  // rear wing, the part everyone behind you gets to read
  foil(-2.42, 0.83, 0.4, -0.16, 1.02, CARBON)
  // the upper flap moves, so up close it is a piece of its own
  if (plain) foil(-2.52, 0.96, 0.22, -0.5, 1.02, null)
  foil(-2.3, 0.44, 0.24, -0.25, 0.9, CARBON)
  for (const s of both)
    b.finish(0.2, 0.15, 0).add(slab(path([[-1.98, 0.98], [-2.02, 0.74], [-2.12, 0.5], [-2.2, 0.2], [-2.42, 0.22], [-2.5, 0.5], [-2.56, 0.74], [-2.56, 1.04], [-2.05, 1.03]]), 0.02, 0), color, place(0, 0, s * 0.515))
  b.finish(0.35, 0.4, -1).add(slab(path([[-1.95, 0.42], [-2.1, 0.42], [-2.34, 0.85], [-2.24, 0.88]]), 0.03, 0), '#17181c')
  b.finish(0.3, 0, 2.6).box(-2.3, 0.27, 0, 0.05, 0.13, 0.07, '#ff1206')
  b.finish(0.25, 0.9, -1).add(new THREE.CylinderGeometry(0.055, 0.05, 0.2, 12, 1, true), '#8a8178', place(-2.2, 0.38, 0, 0, 0, Math.PI / 2))

  if (!plain) {
    // wishbones, push rods, brake ducts, mirrors, camera pod
    b.finish(0.4, 0.2, -1)
    for (const [x, z, , w] of AXLES) {
      const s = Math.sign(z)
      const front = x > 0
      const hub = z - s * (w / 2 + 0.02)
      const root = front ? 0.15 : 0.12
      for (const o of [-0.26, 0.24]) rod([x + o, front ? 0.45 : 0.42, s * root], [x, 0.44, hub], 0.02, '#17181c'), rod([x + o * 1.25, 0.24, s * root], [x, 0.23, hub], 0.02, '#17181c')
      rod([x - 0.05, front ? 0.5 : 0.5, s * root], [x, 0.24, hub], 0.016, '#17181c')
      b.box(x, 0.17, z - s * (w / 2 + 0.05), 0.34, 0.36, 0.09, CARBON)
    }
    for (const s of both) {
      rod([0.62, 0.6, s * 0.24], [0.6, 0.67, s * 0.5], 0.012, '#17181c')
      b.finish(0.2, 0.15, 0).add(new THREE.SphereGeometry(1, 10, 8), color, place(0.6, 0.69, s * 0.56, 0, 0, 0, 0.05, 0.045, 0.1))
      b.finish(0.02, 1, -1).box(0.555, 0.66, s * 0.56, 0.008, 0.055, 0.15, '#aab2bd')
      b.finish(0.4, 0.1, -1)
      for (let k = 0; k < 4; k++) b.add(new THREE.BoxGeometry(0.24, 0.2, 0.012), CARBON, place(0.95 - k * 0.09, 0.2, s * (0.4 + k * 0.08), 0, s * 0.3, 0))
      // cooling louvres
      for (let k = 0; k < 6; k++) b.add(new THREE.BoxGeometry(0.018, 0.012, 0.16), '#060607', place(-0.35 - k * 0.075, 0.566 - k * 0.018, s * (0.44 - k * 0.012), 0, 0, 0.2))
    }
    b.finish(0.3, 0, -1).box(-0.28, 0.935, 0, 0.13, 0.05, 0.2, '#f2d21b')
    rod([1.0, 0.6, 0], [1.02, 0.78, 0], 0.006, '#17181c')
  } else for (const [x, z, r, w] of AXLES) b.finish(0.9, 0, -1).add(new THREE.CylinderGeometry(r, r, w, 12), '#101013', place(x, r, z, Math.PI / 2))
  return b
}

/** The rear wing's upper flap, lying flat, with its hinge at the origin. On the car the hinge is at `HINGE`, tilted by `SHUT`. */
export const HINGE = [-2.52, 0.96]
export const SHUT = -0.5
export function flap() {
  const b = new Blocks().finish(0.2, 0.15, 0)
  b.add(slab(path([[0, 0], [0.077, 0.0462, 0.22, 0.012], [0.22, 0], [0.088, 0.0123, 0, -0.008]]), 1.02, 0), '#ffffff')
  return b
}

/** A slick: rounded shoulders, a painted band, a carbon cover with bright slots so you can see it spin. */
export function slick(r: number, w: number, band: string) {
  const b = new Blocks()
  const h = w / 2
  const roll = place(0, 0, 0, Math.PI / 2)
  b.finish(0.82, 0, -1).add(new THREE.LatheGeometry([[0.225, -h + 0.03], [0.26, -h], [r - 0.045, -h + 0.004], [r - 0.012, -h + 0.03], [r, -h + 0.075], [r, h - 0.075], [r - 0.012, h - 0.03], [r - 0.045, h - 0.004], [0.26, h], [0.225, h - 0.03]].map(([x, y]) => new THREE.Vector2(x, y)), 36), '#131316', roll)
  for (const s of [-1, 1]) {
    const face = (g: THREE.BufferGeometry, c: string, o: number, z = 0) => b.add(g, c, place(0, 0, s * (h + o), 0, s < 0 ? Math.PI : 0, z))
    b.finish(0.6, 0, -1)
    // the band is broken twice, like the lettering on a real one
    for (const a of [0.25, Math.PI + 0.25]) face(new THREE.RingGeometry(0.283, 0.304, 26, 1, a, 2.5), band, 0.002)
    b.finish(0.35, 0.5, -1)
    face(new THREE.CircleGeometry(0.228, 28), '#191a1e', -0.028)
    b.finish(0.3, 0.8, -1)
    face(new THREE.RingGeometry(0.212, 0.228, 28), '#9b9ea5', -0.02)
    for (let k = 0; k < 6; k++) face(new THREE.RingGeometry(0.09, 0.19, 4, 1, k * 1.047, 0.16), '#6d7078', -0.024)
    face(new THREE.CircleGeometry(0.045, 6), s > 0 ? '#c8281c' : '#2456a8', -0.01)
  }
  return b
}

/** The car's outline from above, blurred: the shade it sits in. */
export function underside() {
  const cv = document.createElement('canvas')
  cv.width = 256
  cv.height = 128
  const g = cv.getContext('2d')!
  const draw = (blur: number, alpha: number) => {
    g.filter = `blur(${blur}px)`
    g.fillStyle = `rgba(255,255,255,${alpha})`
    const box = (x: number, z: number, l: number, w: number) => g.fillRect(128 + (x - l / 2) * 42, 64 + (z - w / 2) * 42, l * 42, w * 42)
    box(-0.5, 0, 2.6, 1.4)
    box(1.6, 0, 2.2, 0.4)
    box(2.42, 0, 0.4, 1.85)
    box(-2.3, 0, 0.5, 1)
    for (const [x, z, r, w] of AXLES) box(x, z, r * 1.7, w)
  }
  draw(9, 0.5)
  draw(3, 0.62)
  const t = new THREE.CanvasTexture(cv)
  t.colorSpace = THREE.SRGBColorSpace
  return t
}
