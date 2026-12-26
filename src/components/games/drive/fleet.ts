import * as THREE from 'three'
import { Blocks } from '../shared/kit'
import { carShape, path, place, slab, wheelShape } from '../shared/models'
import type { Ride } from './traffic'

/* What Mumbai drives, facing +x with the wheels left off: those are drawn, and turned, on their own. */

type V3 = [number, number, number]
const CHROME = '#c9ccd2'
const BLACK = '#121216'

function rod(b: Blocks, p: V3, q: V3, r: number, color: string, sides = 6) {
  const [a, c] = [new THREE.Vector3(...p), new THREE.Vector3(...q)]
  const l = a.distanceTo(c)
  const m = new THREE.Matrix4().compose(a.clone().add(c).multiplyScalar(0.5), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), c.clone().sub(a).normalize()), new THREE.Vector3(1, 1, 1))
  b.add(new THREE.CylinderGeometry(r, r, l, sides), color, m)
}
const lamp = (b: Blocks, x: number, y: number, z: number, c: string, glow: number, sx: number, sy: number, sz: number) => b.finish(0.2, 0, glow).add(new THREE.SphereGeometry(1, 8, 6), c, place(x, y, z, 0, 0, 0, sx, sy, sz))

function scooter() {
  const b = new Blocks()
  b.finish(0.3, 0.1)
  // leg shield, floor, and the rounded tail under the seat
  b.add(slab(path([[0.52, 0.32], [0.62, 0.36], [0.5, 0.92], [0.42, 0.98], [0.38, 0.92], [0.46, 0.4]]), 0.36, 0.04), '#ffffff')
  b.add(slab(path([[0.5, 0.24], [0.5, 0.33], [-0.1, 0.33], [-0.16, 0.24]]), 0.3, 0.03), '#ffffff')
  b.add(slab(path([[-0.08, 0.28], [-0.12, 0.68], [-0.72, 0.74], [-0.86, 0.68, -0.84, 0.56], [-0.6, 0.36], [-0.3, 0.28]]), 0.32, 0.07), '#ffffff')
  b.add(slab(path([[0.68, 0.44], [0.86, 0.36], [0.9, 0.28], [0.82, 0.3], [0.66, 0.36]]), 0.15, 0.03), '#ffffff')
  b.finish(0.75, 0, -1).add(slab(path([[-0.06, 0.7], [-0.1, 0.79], [-0.5, 0.82], [-0.76, 0.8], [-0.76, 0.74]]), 0.28, 0.05), '#1b1a1d')
  b.finish(0.35, 0.7, -1)
  rod(b, [0.64, 0.24, 0], [0.44, 0.98, 0], 0.03, '#77797f')
  rod(b, [0.4, 0.99, -0.31], [0.4, 0.99, 0.31], 0.018, BLACK)
  for (const s of [-1, 1]) {
    rod(b, [0.4, 0.99, s * 0.2], [0.34, 0.99, s * 0.32], 0.022, BLACK)
    rod(b, [0.42, 1.0, s * 0.2], [0.44, 1.2, s * 0.3], 0.008, BLACK, 4)
    b.box(0.43, 1.17, s * 0.33, 0.02, 0.09, 0.13, '#2a2c31')
  }
  rod(b, [-0.35, 0.3, 0.17], [-0.86, 0.34, 0.19], 0.05, '#3a3b40', 8)
  b.finish(0.35, 0.1).add(new THREE.SphereGeometry(1, 10, 7), '#ffffff', place(0.45, 0.98, 0, 0, 0, 0, 0.11, 0.1, 0.13))
  lamp(b, 0.545, 0.98, 0, '#fff0cf', 5, 0.03, 0.055, 0.08)
  lamp(b, -0.85, 0.62, 0, '#e00a04', 0.9, 0.03, 0.05, 0.1)
  b.finish(0.5, 0, -1).box(-0.88, 0.42, 0, 0.015, 0.1, 0.18, '#eceae4')
  return b
}

function bike() {
  const b = new Blocks()
  // tank and side panels take the colour
  b.finish(0.22, 0.2).add(slab(path([[0.36, 0.76], [0.4, 0.88], [0.2, 0.98, 0.0, 0.93], [-0.12, 0.8], [-0.1, 0.72]]), 0.26, 0.08), '#ffffff')
  b.add(slab(path([[-0.12, 0.56], [-0.08, 0.74], [-0.7, 0.8], [-0.84, 0.76], [-0.5, 0.58]]), 0.2, 0.04), '#ffffff')
  b.finish(0.75, 0, -1).add(slab(path([[-0.06, 0.78], [-0.1, 0.86], [-0.5, 0.86], [-0.86, 0.9], [-0.86, 0.82], [-0.5, 0.78]]), 0.24, 0.04), '#19181b')
  // engine, exhaust, frame
  b.finish(0.45, 0.7, -1).box(0.05, 0.34, 0, 0.36, 0.2, 0.22, '#4d4f55').add(new THREE.CylinderGeometry(0.1, 0.1, 0.26, 8), '#6a6c72', place(0.12, 0.6, 0, 0, 0, -0.35))
  for (let k = 0; k < 4; k++) b.add(new THREE.CylinderGeometry(0.125, 0.125, 0.012, 8), '#8b8d93', place(0.1 + k * 0.018, 0.56 + k * 0.045, 0, 0, 0, -0.35))
  rod(b, [0.16, 0.38, 0.13], [-0.5, 0.32, 0.17], 0.032, CHROME, 7)
  rod(b, [-0.36, 0.33, 0.17], [-0.92, 0.42, 0.19], 0.052, CHROME, 8)
  rod(b, [0.46, 0.86, 0], [0.2, 0.3, 0], 0.028, BLACK)
  rod(b, [-0.25, 0.4, 0], [-0.62, 0.32, 0], 0.03, BLACK)
  for (const s of [-1, 1]) {
    rod(b, [0.7, 0.3, s * 0.09], [0.44, 0.96, s * 0.09], 0.024, CHROME)
    rod(b, [-0.62, 0.32, s * 0.12], [-0.5, 0.72, s * 0.12], 0.026, '#5a5c62')
    rod(b, [0.4, 1.02, s * 0.06], [0.3, 1.04, s * 0.36], 0.017, BLACK)
    rod(b, [0.38, 1.03, s * 0.22], [0.42, 1.24, s * 0.3], 0.008, BLACK, 4)
    b.box(0.41, 1.2, s * 0.33, 0.02, 0.08, 0.12, '#2a2c31')
    lamp(b, 0.56, 0.9, s * 0.16, '#ff9a2e', 1.4, 0.03, 0.03, 0.03)
    b.finish(0.45, 0.7, -1)
  }
  rod(b, [0.4, 1.02, -0.07], [0.4, 1.02, 0.07], 0.02, BLACK)
  b.finish(0.3, 0.2, -1).add(new THREE.TorusGeometry(0.33, 0.045, 5, 8, 1.7), BLACK, place(0.7, 0.3, 0, 0, 0, 0.55, 1, 1, 1.4)).add(new THREE.TorusGeometry(0.33, 0.05, 5, 8, 1.5), BLACK, place(-0.62, 0.3, 0, 0, 0, 1.3, 1, 1, 1.5))
  b.finish(0.3, 0.4, -1).add(new THREE.CylinderGeometry(0.09, 0.07, 0.1, 10), BLACK, place(0.52, 0.9, 0, 0, 0, -Math.PI / 2))
  lamp(b, 0.565, 0.9, 0, '#fff0cf', 5, 0.025, 0.075, 0.075)
  lamp(b, -0.94, 0.74, 0, '#e00a04', 0.9, 0.03, 0.04, 0.07)
  b.finish(0.5, 0, -1).box(-0.95, 0.52, 0, 0.012, 0.09, 0.16, '#eceae4')
  return b
}

/** The black roadster every dabbawala rides. */
function cycle() {
  const b = new Blocks()
  const F = '#1b1d22'
  b.finish(0.4, 0.4, -1)
  const [head, seat, crank, rear, front]: V3[] = [[0.38, 0.92, 0], [-0.2, 0.86, 0], [-0.05, 0.32, 0], [-0.52, 0.34, 0], [0.54, 0.34, 0]]
  rod(b, head, seat, 0.017, F)
  rod(b, [0.4, 0.8, 0], crank, 0.018, F)
  rod(b, seat, crank, 0.017, F)
  for (const s of [-1, 1]) {
    rod(b, [seat[0], seat[1] - 0.05, s * 0.02], [rear[0], rear[1], s * 0.06], 0.011, F, 4)
    rod(b, [crank[0], crank[1], s * 0.03], [rear[0], rear[1], s * 0.06], 0.011, F, 4)
    rod(b, [0.4, 0.8, s * 0.03], [front[0], front[1], s * 0.055], 0.013, F, 4)
    rod(b, [0.36, 1.03, s * 0.03], [0.2, 1.05, s * 0.27], 0.012, CHROME, 5)
  }
  rod(b, [0.4, 0.8, 0], [0.36, 1.03, 0], 0.016, CHROME)
  rod(b, [0.36, 1.03, -0.04], [0.36, 1.03, 0.04], 0.014, CHROME)
  b.finish(0.8, 0, -1).add(new THREE.SphereGeometry(1, 8, 5), '#3a261b', place(-0.24, 0.95, 0, 0, 0, 0, 0.15, 0.05, 0.1))
  // carrier, and lunch for half an office
  b.finish(0.4, 0.5, -1).box(-0.55, 0.72, 0, 0.42, 0.02, 0.2, '#5d6067')
  b.finish(0.3, 0.75, -1)
  for (const [x, z] of [[-0.66, -0.17], [-0.66, 0.17], [-0.44, -0.17], [-0.44, 0.17], [-0.55, 0]]) b.add(new THREE.CylinderGeometry(0.078, 0.078, 0.26, 8), '#c3c6cc', place(x, 0.87, z)).add(new THREE.CylinderGeometry(0.03, 0.03, 0.02, 6), '#7f8288', place(x, 1.01, z))
  b.finish(0.5, 0, -1).box(-0.7, 0.55, 0, 0.01, 0.12, 0.06, '#c2281c')
  return b
}

function cart() {
  const b = new Blocks()
  const wood = '#8a5f38'
  b.finish(0.85, 0, -1)
  for (const s of [-1, 1]) {
    rod(b, [-1.95, 0.8, s * 0.46], [1.9, 0.78, s * 0.46], 0.045, '#6f4a2a', 7)
    rod(b, [0.1, 0.5, s * 0.5], [0.1, 0.78, s * 0.46], 0.04, '#5a3c22')
  }
  for (let k = 0; k < 15; k++) b.box(-1.35 + k * 0.22, 0.8, 0, 0.18, 0.035, 1.06, k % 3 ? wood : '#9c7046')
  rod(b, [-1.95, 0.82, -0.5], [-1.95, 0.82, 0.5], 0.035, '#6f4a2a', 7)
  rod(b, [0.1, 0.5, -0.56], [0.1, 0.5, 0.56], 0.03, '#3b3d42')
  // sacks, crates, and one thing too many
  const sack = (x: number, y: number, z: number, yaw: number, c: string) => b.finish(0.95, 0, -1).add(new THREE.SphereGeometry(1, 9, 7), c, place(x, y, z, 0, yaw, 0, 0.42, 0.17, 0.25))
  for (const [x, z] of [[-0.75, -0.26], [-0.75, 0.27], [0.1, -0.25], [0.12, 0.27]]) sack(x, 0.99, z, 0.1, '#c9b48c')
  sack(-0.4, 1.26, -0.02, 0.2, '#d6c49c')
  sack(-0.1, 1.27, 0.24, -0.3, '#bfa77c')
  b.finish(0.8, 0, -1).box(1.05, 0.84, -0.2, 0.62, 0.42, 0.5, '#b0843f').box(1.05, 0.84, 0.32, 0.6, 0.3, 0.46, '#2f6c9a').box(1.03, 1.26, -0.16, 0.56, 0.34, 0.46, '#a8763a')
  for (const y of [0.98, 1.12]) b.box(1.05, y, -0.2, 0.635, 0.025, 0.515, '#7b5525')
  rod(b, [-1.1, 1.17, -0.45], [1.3, 1.62, 0.1], 0.012, '#d8d2c0', 4)
  rod(b, [-1.1, 1.17, 0.45], [1.3, 1.62, -0.1], 0.012, '#d8d2c0', 4)
  return b
}

/** Painted within an inch of its life. */
function truck() {
  const b = new Blocks()
  const [orange, blue, yellow, red, green] = ['#e07a16', '#1d4f94', '#f1bd2a', '#b8241b', '#2c7a44']
  b.finish(0.85, 0.2, -1).box(-0.15, 0.48, 0, 5.7, 0.26, 1.0, '#15161a').box(-0.6, 0.62, 0, 4.8, 0.2, 1.9, '#1c1d22')
  // the cab
  b.finish(0.35, 0.05, -1).add(slab(path([[1.42, 0.62], [3.0, 0.6], [3.08, 0.66, 3.08, 1.0], [3.0, 1.5], [2.82, 2.3], [2.7, 2.42], [1.42, 2.42]]), 2.06, 0.08), orange)
  b.finish(0.06, 0, -1).add(new THREE.BoxGeometry(0.04, 0.72, 1.78), '#0a0d12', place(2.915, 1.92, 0, 0, 0, 0.22))
  for (const s of [-1, 1]) b.box(2.2, 1.55, s * 1.012, 0.78, 0.6, 0.05, '#0a0d12')
  // the crown over the windscreen
  b.finish(0.5, 0, -1).add(slab(path([[2.5, 2.4], [3.02, 2.44], [3.06, 2.95], [2.92, 3.05], [2.5, 3.02]]), 2.16, 0.06), yellow)
  for (let k = -4; k <= 4; k++) b.box(3.07, 2.56, k * 0.22, 0.03, 0.28, 0.13, [red, green, blue][(k + 9) % 3])
  b.finish(0.4, 0.3, -1).box(3.08, 0.86, 0, 0.05, 0.34, 1.35, '#2a2b30')
  for (let k = 0; k < 5; k++) b.finish(0.3, 0.8, -1).box(3.11, 0.9 + k * 0.06, 0, 0.02, 0.022, 1.3, CHROME)
  b.finish(0.5, 0.2, -1).box(3.1, 0.46, 0, 0.16, 0.24, 2.1, yellow)
  for (let k = -4; k <= 4; k++) b.box(3.185, 0.47, k * 0.23, 0.01, 0.22, 0.1, k % 2 ? BLACK : red)
  for (const s of [-1, 1]) {
    lamp(b, 3.1, 0.98, s * 0.8, '#fff0cf', 5, 0.05, 0.12, 0.12)
    lamp(b, -3.02, 0.62, s * 0.86, '#e00a04', 0.9, 0.04, 0.09, 0.09)
    b.finish(0.4, 0.4, -1)
    rod(b, [2.7, 2.0, s * 1.03], [2.95, 2.1, s * 1.24], 0.015, BLACK, 4)
    b.box(2.96, 1.72, s * 1.22, 0.05, 0.36, 0.2, BLACK)
  }
  // the body: boards, panels, and flowers on every one of them
  b.finish(0.6, 0, -1).box(-0.85, 0.82, 0, 4.3, 0.1, 2.16, '#5b4028')
  for (const s of [-1, 1]) {
    b.box(-0.85, 0.92, s * 1.05, 4.3, 1.3, 0.07, blue).box(-0.85, 2.18, s * 1.05, 4.34, 0.1, 0.11, yellow).box(-0.85, 0.9, s * 1.05, 4.34, 0.1, 0.11, red)
    for (let k = 0; k < 5; k++) {
      const x = -2.55 + k * 0.85
      b.box(x, 1.08, s * 1.092, 0.7, 0.98, 0.012, [yellow, green, orange, yellow, green][k])
      b.box(x, 1.16, s * 1.1, 0.56, 0.82, 0.01, [red, '#f3e9d2', blue, blue, '#f3e9d2'][k])
      for (let p = 0; p < 6; p++) b.add(new THREE.CircleGeometry(0.085, 6), [yellow, red, '#f3e9d2', yellow, red][k], place(x + Math.cos(p * 1.047) * 0.14, 1.57 + Math.sin(p * 1.047) * 0.14, s * 1.108, 0, s < 0 ? Math.PI : 0))
      b.add(new THREE.CircleGeometry(0.075, 8), orange, place(x, 1.57, s * 1.111, 0, s < 0 ? Math.PI : 0))
      b.box(x + 0.425, 0.92, s * 1.07, 0.07, 1.3, 0.1, red)
    }
  }
  b.box(-2.98, 0.92, 0, 0.07, 1.3, 2.1, yellow).box(-3.02, 0.98, 0, 0.012, 0.44, 1.9, red).box(1.28, 0.92, 0, 0.07, 1.5, 2.1, blue)
  // a tarpaulin over a load that is higher than it should be
  b.finish(0.95, 0, -1).add(slab(path([[-1.0, 2.1], [1.0, 2.1], [0.98, 2.5], [0.5, 3.05, 0, 3.1], [-0.5, 3.05, -0.98, 2.5]]), 4.1, 0.14).rotateY(Math.PI / 2), '#6d6a4a', place(-0.85, 0, 0))
  for (const x of [-2.3, -1.3, -0.3, 0.7]) b.finish(0.9, 0, -1).add(new THREE.TorusGeometry(1.0, 0.016, 4, 14, Math.PI), '#d8cfb0', place(x, 2.12, 0, 0, Math.PI / 2, 0, 1, 1.0, 1))
  // slippers and lemons, against the evil eye
  rod(b, [-3.05, 0.52, 0.2], [-3.05, 0.3, 0.2], 0.05, BLACK, 5)
  return b
}

/** What is written on the back. */
export function motto(font: string) {
  const cv = document.createElement('canvas')
  cv.width = 512
  cv.height = 118
  const c = cv.getContext('2d')!
  c.fillStyle = '#b8241b'
  c.fillRect(0, 0, 512, 118)
  c.strokeStyle = '#f1bd2a'
  c.lineWidth = 7
  c.strokeRect(6, 6, 500, 106)
  c.fillStyle = '#ffe9b0'
  c.font = `700 66px ${font}, sans-serif`
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  c.fillText('HORN OK PLEASE', 256, 63, 470)
  const map = new THREE.CanvasTexture(cv)
  map.colorSpace = THREE.SRGBColorSpace
  map.anisotropy = 4
  return new THREE.MeshStandardMaterial({ map, roughness: 0.6 })
}

/** A spoked wheel: thin for a bicycle, wooden for a cart. */
function spokes(r: number, w: number, rim: string, thick: number, n: number) {
  const b = new Blocks()
  b.finish(0.85, 0, -1).add(new THREE.TorusGeometry(r - w / 2, w / 2, 6, 20), '#111113')
  b.finish(0.4, 0.5, -1).add(new THREE.TorusGeometry(r - w * 1.05, w * 0.28, 4, 20), rim)
  for (let k = 0; k < n; k++) rod(b, [0, 0, 0], [Math.cos((k / n) * 6.283) * (r - w), Math.sin((k / n) * 6.283) * (r - w), 0], thick, rim, 4)
  b.add(new THREE.CylinderGeometry(r * 0.12, r * 0.12, w * 2.6, 8), rim, place(0, 0, 0, Math.PI / 2))
  return b
}

export type Shape = 'taxi' | 'auto' | 'car' | 'hatch' | 'bus' | 'truck' | 'scooter' | 'bike' | 'cycle' | 'cart'
export const SHAPES: Record<Shape, () => THREE.BufferGeometry> = {
  taxi: () => carShape('taxi', '', false).geometry(),
  auto: () => carShape('auto', '', false).geometry(),
  car: () => carShape('sedan', '#ffffff', false).geometry(),
  hatch: () => carShape('hatch', '#ffffff', false).geometry(),
  bus: () => carShape('bus', '', false).geometry(),
  truck: () => truck().geometry(),
  scooter: () => scooter().geometry(),
  bike: () => bike().geometry(),
  cycle: () => cycle().geometry(),
  cart: () => cart().geometry(),
}
export type Hoop = 'car' | 'small' | 'big' | 'thin' | 'wood'
export const HOOPS: Record<Hoop, () => THREE.BufferGeometry> = {
  car: () => wheelShape(0.33, 0.2).geometry(),
  small: () => wheelShape(0.23, 0.12).geometry(),
  big: () => wheelShape(0.5, 0.3).geometry(),
  thin: () => spokes(0.33, 0.045, CHROME, 0.004, 10).geometry(),
  wood: () => spokes(0.5, 0.07, '#7b5230', 0.02, 8).geometry(),
}
const four = (x: number, back: number, z: number, y: number): V3[] => [[x, y, -z], [x, y, z], [back, y, -z], [back, y, z]]
/** Where the wheels go, front ones first, and how many of them steer. */
export const WHEELS: Record<Shape, { hoop: Hoop; at: V3[]; steer: number; r: number; size?: number }> = {
  taxi: { hoop: 'car', at: four(1.28, -1.24, 0.74, 0.33), steer: 2, r: 0.33 },
  auto: { hoop: 'small', at: [[1.02, 0.24, 0], [-0.78, 0.24, -0.56], [-0.78, 0.24, 0.56]], steer: 1, r: 0.24, size: 1.04 },
  car: { hoop: 'car', at: four(1.28, -1.24, 0.74, 0.33), steer: 2, r: 0.33 },
  hatch: { hoop: 'car', at: four(1.14, -1.1, 0.69, 0.3), steer: 2, r: 0.3, size: 0.91 },
  bus: { hoop: 'big', at: four(2.7, -2.9, 1.08, 0.5), steer: 2, r: 0.5 },
  truck: { hoop: 'big', at: four(2.2, -1.75, 0.92, 0.5), steer: 2, r: 0.5 },
  scooter: { hoop: 'small', at: [[0.68, 0.22, 0], [-0.6, 0.22, 0]], steer: 1, r: 0.22, size: 0.96 },
  bike: { hoop: 'small', at: [[0.7, 0.3, 0], [-0.62, 0.3, 0]], steer: 1, r: 0.3, size: 1.3 },
  cycle: { hoop: 'thin', at: [[0.54, 0.34, 0], [-0.52, 0.34, 0]], steer: 1, r: 0.33 },
  cart: { hoop: 'wood', at: [[0.1, 0.5, -0.58], [0.1, 0.5, 0.58]], steer: 0, r: 0.5 },
}
export const LOOKS: Record<Ride, Shape> = { taxi: 'taxi', auto: 'auto', share: 'auto', car: 'car', hatch: 'hatch', bus: 'bus', truck: 'truck', scooter: 'scooter', couple: 'scooter', bike: 'bike', pair: 'bike', courier: 'bike', cycle: 'cycle', cart: 'cart' }
/** Lamps, front ones first: how far forward, how high, how far apart. A single one sits in the middle. */
export const LAMPS: Partial<Record<Shape, { front: V3; back: V3 }>> = {
  taxi: { front: [2.06, 0.62, 0.58], back: [-2.09, 0.72, 0.62] },
  car: { front: [2.06, 0.62, 0.58], back: [-2.09, 0.72, 0.62] },
  hatch: { front: [1.78, 0.7, 0.56], back: [-1.82, 0.86, 0.58] },
  auto: { front: [1.32, 0.84, 0], back: [-1.42, 0.6, 0.54] },
  bus: { front: [4.6, 0.86, 0.95], back: [-4.56, 1, 0.95] },
  truck: { front: [3.16, 0.98, 0.8], back: [-3.07, 0.62, 0.86] },
  scooter: { front: [0.58, 0.98, 0], back: [-0.89, 0.62, 0] },
  bike: { front: [0.6, 0.9, 0], back: [-0.98, 0.74, 0] },
}
/** Boxes for the shadow each one throws: length, height, width, then forward and up. */
export const BULK: Record<Shape, [number, number, number, number, number][]> = {
  taxi: [[4.05, 0.62, 1.66, 0, 0.26], [1.9, 0.56, 1.3, -0.3, 0.88]],
  car: [[4.05, 0.62, 1.66, 0, 0.26], [1.9, 0.56, 1.3, -0.3, 0.88]],
  hatch: [[3.5, 0.72, 1.56, 0, 0.24], [2.0, 0.55, 1.25, -0.55, 0.96]],
  auto: [[2.6, 0.56, 1.24, -0.05, 0.3], [0.34, 0.95, 1.22, -1.1, 0.85], [2.1, 0.12, 1.24, -0.1, 1.72]],
  bus: [[9, 3.9, 2.4, 0, 0.45]],
  truck: [[1.6, 2.4, 2, 2.2, 0.6], [4.3, 2.2, 2.1, -0.85, 0.8]],
  scooter: [[1.5, 0.5, 0.26, -0.05, 0.25], [0.1, 0.4, 0.5, 0.42, 0.75]],
  bike: [[1.5, 0.55, 0.2, -0.05, 0.35], [0.1, 0.2, 0.6, 0.38, 0.9]],
  cycle: [[1.1, 0.05, 0.04, 0, 0.85], [0.45, 0.35, 0.4, -0.55, 0.7]],
  cart: [[3.6, 0.1, 1.04, 0, 0.76], [2.5, 0.5, 0.9, 0.1, 0.86]],
}
export const PAINTS = ['#d8d7d2', '#f1efe9', '#8d9096', '#2a2d33', '#7e1a13', '#1f3f6b', '#b7b2a4', '#4b5a4a', '#a8482a', '#5d6d7c']

/** The same from down the road: a few flat pieces each, wheels and all. */
const plain = (shape: Shape, draw: (b: Blocks) => void) => () => {
  const b = new Blocks()
  draw(b)
  const w = WHEELS[shape]
  const slim = shape === 'cycle' || shape === 'cart' ? 0.05 : w.hoop === 'big' ? 0.3 : w.hoop === 'car' ? 0.2 : 0.12
  b.finish(0.9, 0, -1)
  for (const [x, y, z] of w.at) b.add(new THREE.CylinderGeometry(w.r, w.r, slim, 8), '#141416', place(x, y, z, Math.PI / 2))
  return b.geometry()
}
const cut = (b: Blocks, p: number[][], width: number, color: string) => b.add(slab(path(p), width, 0), color)
const saloon = (body: string, roof: string) => (b: Blocks) => {
  const own = body === '#ffffff' ? 0 : -1
  cut(b.finish(0.3, 0.1, own), [[-2.05, 0.3], [2.08, 0.28], [2.13, 0.6], [1.95, 0.74], [1.05, 0.86], [-1.7, 0.92], [-2.08, 0.84]], 1.62, body)
  cut(b.finish(0.08, 0, -1), [[1.05, 0.86], [0.42, 1.36], [-1.05, 1.38], [-1.62, 0.92]], 1.34, '#0b0e13')
  b.finish(0.35, 0, own).box(-0.33, 1.36, 0, 1.5, 0.07, 1.26, roof)
  b.finish(0.4, 0.5, -1).box(2.1, 0.36, 0, 0.08, 0.16, 1.5, '#9b9ea4').box(-2.08, 0.36, 0, 0.08, 0.16, 1.5, '#9b9ea4')
}
export const PLAIN: Record<Shape, () => THREE.BufferGeometry> = {
  taxi: plain('taxi', (b) => {
    saloon('#101115', '#d79a14')(b)
    b.finish(0.4, 0, 1.2).box(-0.25, 1.43, 0, 0.16, 0.16, 0.6, '#ffc93f')
  }),
  car: plain('car', saloon('#ffffff', '#ffffff')),
  hatch: plain('hatch', (b) => {
    cut(b.finish(0.3, 0.1), [[-1.72, 0.28], [1.74, 0.28], [1.8, 0.62], [1.2, 0.86], [-1.72, 0.94]], 1.52, '#ffffff')
    cut(b.finish(0.08, 0, -1), [[1.18, 0.86], [0.5, 1.46], [-1.4, 1.5], [-1.7, 0.94]], 1.3, '#0b0e13')
    b.finish(0.35).box(-0.45, 1.47, 0, 1.8, 0.06, 1.2, '#ffffff')
  }),
  bus: plain('bus', (b) => {
    b.finish(0.35, 0.1, -1).box(0, 0.45, 0, 9.05, 3.93, 2.45, '#a51d14').finish(0.5, 0, -1).box(0, 2.36, 0, 9.08, 0.16, 2.48, '#efe3cc')
    b.finish(0.06, 0, -1).box(-0.1, 1.45, 0, 8.3, 0.8, 2.5, '#0b0e13').box(-0.1, 2.95, 0, 8.3, 0.78, 2.5, '#0b0e13').box(4.5, 1.3, 0, 0.08, 1, 2.1, '#0b0e13').box(4.5, 2.95, 0, 0.08, 0.8, 2.1, '#0b0e13')
    b.finish(0.4, 0.1, -1)
    for (let x = -3; x < 4; x += 2.44) b.box(x, 1.4, 0, 0.14, 2.4, 2.52, '#a51d14')
    b.finish(0.5, 0, 1.6).box(4.56, 2.44, 0, 0.05, 0.36, 1.5, '#ffb347')
  }),
  truck: plain('truck', (b) => {
    b.finish(0.5, 0, -1).box(2.2, 0.62, 0, 1.62, 1.8, 2.04, '#e07a16').box(2.72, 2.42, 0, 0.55, 0.6, 2.14, '#f1bd2a').finish(0.08, 0, -1).box(2.99, 1.5, 0, 0.06, 0.7, 1.75, '#0b0e13')
    b.finish(0.6, 0, -1).box(-0.85, 0.82, 0, 4.36, 1.42, 2.16, '#1d4f94').box(-0.85, 2.18, 0, 4.4, 0.12, 2.2, '#f1bd2a').box(-0.85, 0.86, 0, 4.4, 0.12, 2.2, '#b8241b')
    for (let k = 0; k < 5; k++) b.box(-2.55 + k * 0.85, 1.14, 0, 0.56, 0.84, 2.19, ['#b8241b', '#f3e9d2', '#f1bd2a', '#2c7a44', '#e07a16'][k])
    b.finish(0.95, 0, -1).box(-0.85, 2.3, 0, 4.1, 0.55, 1.85, '#6d6a4a').box(-0.3, 0.5, 0, 5.4, 0.3, 1.0, '#15161a')
  }),
  auto: plain('auto', (b) => {
    cut(b.finish(0.35, 0.1, -1), [[-1.38, 0.34], [0.62, 0.34], [1.3, 0.5], [1.2, 1.04], [1.0, 1.08], [0.7, 0.54], [0.1, 0.52], [0, 0.88], [-1.4, 0.9]], 1.26, '#15161a')
    cut(b.finish(0.6, 0, -1), [[1.05, 1.08], [0.66, 1.76], [-0.2, 1.85], [-1.22, 1.72], [-1.4, 0.9], [-1.24, 0.9], [-1.14, 1.62], [-0.2, 1.75], [0.56, 1.67], [0.96, 1.08]], 1.32, '#e0a312')
    b.finish(0.9, 0, -1).box(-1.2, 0.9, 0, 0.1, 0.75, 1.22, '#c98f10').box(-0.6, 0.66, 0, 0.7, 0.28, 1.05, '#5a2020')
  }),
  scooter: plain('scooter', (b) => {
    cut(b.finish(0.35), [[0.6, 0.34], [0.46, 0.98], [0.38, 0.94], [0.42, 0.4], [-0.1, 0.34], [-0.12, 0.7], [-0.8, 0.72], [-0.6, 0.34], [0.4, 0.24]], 0.32, '#ffffff')
    b.finish(0.7, 0, -1).box(-0.42, 0.72, 0, 0.66, 0.08, 0.26, '#1b1a1d').box(0.4, 0.96, 0, 0.05, 0.05, 0.62, '#121216')
  }),
  bike: plain('bike', (b) => {
    cut(b.finish(0.3, 0.2), [[0.42, 0.74], [0.3, 0.95], [-0.1, 0.8], [-0.82, 0.8], [-0.5, 0.6]], 0.24, '#ffffff')
    b.finish(0.6, 0.4, -1).box(0.05, 0.3, 0, 0.42, 0.42, 0.22, '#4d4f55').box(-0.48, 0.8, 0, 0.8, 0.07, 0.24, '#19181b').box(0.38, 1.0, 0, 0.05, 0.05, 0.7, '#121216')
    b.add(new THREE.BoxGeometry(0.06, 0.72, 0.16), '#77797f', place(0.57, 0.64, 0, 0, 0, 0.36))
  }),
  cycle: plain('cycle', (b) => {
    b.finish(0.5, 0.3, -1).box(0.08, 0.84, 0, 0.6, 0.03, 0.03, '#1b1d22').add(new THREE.BoxGeometry(0.03, 0.66, 0.03), '#1b1d22', place(0.46, 0.62, 0, 0, 0, 0.28)).add(new THREE.BoxGeometry(0.03, 0.62, 0.03), '#1b1d22', place(-0.12, 0.6, 0, 0, 0, 0.24)).box(0.28, 1.02, 0, 0.03, 0.03, 0.5, '#8d9096').box(-0.24, 0.9, 0, 0.26, 0.07, 0.16, '#3a261b').box(-0.55, 0.72, 0, 0.4, 0.27, 0.46, '#b4b7bd')
  }),
  cart: plain('cart', (b) => {
    b.finish(0.85, 0, -1).box(0, 0.74, 0, 3.8, 0.08, 0.98, '#8a5f38').box(-0.35, 0.82, 0, 1.6, 0.42, 0.95, '#c9b48c').box(1.05, 0.82, 0, 0.64, 0.7, 0.98, '#b0843f')
  }),
}
