import * as THREE from 'three'
import type { Level, Shape as Pieces, Spot } from '../shared/grove'
import { Blocks, merge } from '../shared/kit'
import type { Surface } from '../shared/look'
import { palmShape, place, treeShape } from '../shared/models'
import { rng } from '../shared/rand'
import { HOOPS, PLAIN, SHAPES, WHEELS, type Shape } from './fleet'
import { stalls } from './stalls'
import { localCoach } from './trains'

/* Whatever there are many of outside the old town: trees, parked cars, benches, huts and boats.
   Each one is modelled once, facing +x, in a careful version for close up and a plain one for further off. */

export type Kind =
  | 'tree' | 'rain' | 'palm' | 'mast' | 'bush' | 'bloom' | 'mangrove' | 'jungle'
  | 'lamp' | 'twin' | 'bench' | 'bin' | 'chai' | 'vada' | 'fruit' | 'coconut' | 'veg' | 'parasol' | 'barricade' | 'cooler'
  | 'taxi' | 'auto' | 'car' | 'hatch' | 'bus' | 'truck' | 'scooter' | 'bike'
  | 'hutA' | 'hutB' | 'hutC' | 'boat' | 'crate' | 'coach' | 'motor' | 'pots' | 'drums' | 'flamingo' | 'deer' | 'monkey'

interface Thing {
  levels: () => Level[]
  /** How thick the trunk or post is, or how long and wide the whole thing is. Without either it can be driven through. */
  r?: number
  size?: [number, number]
  /** The material that takes each one's own colour. */
  dye?: Surface
  shadow?: boolean
}

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z)
const one = (g: THREE.BufferGeometry): Pieces => ({ each: (f) => f('paint', g) })
const draw = (f: (b: Blocks) => void) => {
  const b = new Blocks()
  f(b)
  return b
}

/** A lumpy ball of leaves, darker underneath. */
export function crown(b: Blocks, x: number, y: number, z: number, rx: number, ry: number, rz: number, hue: number, seed: number, detail = 1) {
  const r = rng(seed)
  const g = new THREE.IcosahedronGeometry(1, detail)
  const [p, uv] = [g.getAttribute('position'), g.getAttribute('uv')]
  const lumps = Array.from({ length: 5 }, () => V(r() - 0.5, r() * 0.8, r() - 0.5).normalize())
  const v = new THREE.Vector3()
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i)
    const k = 0.84 + 0.3 * Math.max(0, ...lumps.map((l) => l.dot(v))) ** 3
    // the flat green picture is wrapped on tight, so it reads as leaves
    uv.setXY(i, (v.x * 1.3 + v.y) * rx * 2.2 + x, (v.z * 1.3 - v.y) * rz * 2.2 + z)
    p.setXYZ(i, v.x * k, v.y * k, v.z * k)
  }
  g.computeVertexNormals()
  const n = g.getAttribute('normal')
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i).normalize()
    n.setXYZ(i, v.x, v.y * 0.7 + 0.3, v.z)
  }
  const low = y - ry
  return b.on('canopy').add(g, (q) => `hsl(${hue}, 34%, ${Math.round(30 + 42 * Math.min(1, Math.max(0, (q.y - low) / (ry * 2))))}%)`, place(x, y, z, 0, 0, 0, rx, ry, rz))
}
/** Cards of leaves scattered over a ball. */
function leaves(b: Blocks, n: number, y: number, rx: number, ry: number, size: number, seed: number, low = -0.3) {
  const r = rng(seed)
  const mid = V(0, y - ry * 0.4, 0)
  const v = new THREE.Vector3()
  b.on('leaf')
  for (let i = 0; i < n; i++) {
    const t = Math.acos(1 - (1 - low) * ((i + 0.5) / n))
    const a = i * 2.4 + r() * 0.5
    const s = size * (0.85 + r() * 0.4)
    const g = new THREE.PlaneGeometry(s, s).applyMatrix4(place(Math.sin(t) * Math.cos(a) * rx, y + Math.cos(t) * ry, Math.sin(t) * Math.sin(a) * rx, r() * 3, r() * 3, r() * 3))
    const [p, q] = [g.getAttribute('position'), g.getAttribute('normal')]
    for (let k = 0; k < 4; k++) {
      v.fromBufferAttribute(p, k).sub(mid).normalize()
      q.setXYZ(k, v.x, v.y * 0.8 + 0.25, v.z)
    }
    b.add(g, `hsl(0, 0%, ${Math.round(66 + r() * 26)}%)`)
  }
  return b
}
const trunk = (b: Blocks, h: number, r1: number, r2: number, n = 6, color = '#6b5847') => b.on('plaster').add(new THREE.CylinderGeometry(r2, r1, h, n, 1, true), color, place(0, h / 2, 0))

/** A parked car, wheels on. */
const parked = (s: Shape) => () => {
  const w = WHEELS[s]
  const hoop = HOOPS[w.hoop]()
  const k = w.size ?? 1
  const whole = merge([SHAPES[s](), ...w.at.map(([x, y, z]) => hoop.clone().applyMatrix4(place(x, y, z, 0, 0, 0, k, k, k)))])
  return [{ shape: one(whole), reach: 42, most: 40 }, { shape: one(PLAIN[s]()), reach: 240, most: 160 }]
}
const cart = (kind: 'chai' | 'vada' | 'fruit' | 'coconut') => () => {
  const far = draw((b) => {
    const [cover, goods] = { chai: ['#2b5f9e', '#b9682c'], vada: ['#e3a51c', '#c98a2a'], fruit: ['#c23a2c', '#e89a1c'], coconut: ['#2f7d4f', '#6f9a38'] }[kind]
    b.finish(0.85, 0, -1).box(0, 0.5, 0, 0.86, 0.3, 1.8, '#7a5230').box(0, 0.8, 0, 0.7, 0.2, 1.6, goods).box(0.1, 2.05, 0, 1.3, 0.08, 2, cover)
    for (const f of [-0.38, 0.38]) for (const l of [-0.86, 0.86]) b.box(f, 0.2, l, 0.05, 1.9, 0.05, '#4c4f55')
  })
  return [{ shape: draw((b) => stalls(b, [{ x: 0, z: 0, a: 0, kind }])), reach: 48, most: 24 }, { shape: far, reach: 170, most: 60 }]
}

/** One room or two, whatever the walls are made of, and a tin roof held down with whatever was to hand. */
function hut(seed: number, close: boolean) {
  const r = rng(seed)
  const b = new Blocks('plaster')
  const [w, d] = [4.2, 4]
  const two = seed % 3 !== 0
  const h = two ? 5.4 : 3
  b.box(0, 0, 0, w, 2.8, d, '#ffffff')
  if (two) b.box(0.15, 2.8, 0, w + 0.3, h - 2.8, d + 0.1, '#ffffff')
  b.on('paint').finish(0.6, 0.35, -1)
  const lean = 0.09
  const roof = (x: number, z: number, wide: number, long: number, color: string) => b.add(new THREE.BoxGeometry(wide, 0.06, long), color, place(x, h + 0.22 - x * lean, z, 0, 0, -lean))
  if (!close) {
    roof(0.2, 0, w + 1, d + 0.7, seed % 2 ? '#8d9aa3' : '#a0785a')
    return b.box(w / 2 + 0.02, 0, -0.9, 0.05, 2, 0.95, '#3b2a20').box(w / 2 + (two ? 0.32 : 0.02), two ? 3.6 : 1.1, 0.7, 0.05, 1, 1.1, '#20262b')
  }
  for (let k = 0; k < 8; k++) roof(0.2, -d / 2 - 0.1 + k * 0.6, w + 1, 0.56, k % 3 === seed % 3 ? '#a0785a' : k % 2 ? '#8d9aa3' : '#7f8d96')
  // a tarpaulin over the leak, with tyres on it
  b.finish(0.75, 0, -1).add(new THREE.BoxGeometry(2, 0.05, 1.9), ['#2f6fb0', '#2b7fa8', '#c98a1f'][seed % 3], place(0.3, h + 0.26, 0.7, 0, 0.1, -lean))
  for (const [x, z] of [[-0.3, 0.3], [0.9, 1.3]]) b.add(new THREE.TorusGeometry(0.24, 0.09, 5, 10), '#1a1a1c', place(x, h + 0.33, z, Math.PI / 2))
  // a door with a curtain, a window with a grille, the meter and a step
  const front = w / 2
  b.finish(0.8, 0, -1).box(front + 0.02, 0.1, -0.9, 0.06, 2, 1, '#3b2a20').box(front + 0.05, 0.4, -1.1, 0.03, 1.65, 0.5, ['#b8433a', '#3c6fa0', '#d59b2b'][seed % 3])
  b.box(front + 0.35, 0, -0.9, 0.7, 0.16, 1.2, '#9a9088').box(front + 0.02, 1.05, 0.8, 0.06, 1, 1.1, '#20262b')
  for (let k = -2; k < 3; k++) b.box(front + 0.06, 1.05, 0.8 + k * 0.24, 0.03, 1, 0.03, '#4a6f8a')
  b.box(front + 0.05, 1.7, 0.05, 0.12, 0.4, 0.3, '#6b6e73')
  if (two) {
    const up = front + 0.32
    b.box(up, 3.6, 0.5, 0.06, 1, 1.6, '#20262b').box(up + 0.02, 3.6, 0.1, 0.04, 1, 0.06, '#d8d2c4').box(up + 0.1, 3.5, 0.5, 0.2, 0.08, 1.8, '#d8d2c4')
    // the washing, and the iron ladder that is the staircase
    for (let k = 0; k < 3; k++) b.box(up + 0.28, 2.55 + (k % 2) * 0.12, -1.5 + k * 0.72, 0.03, 0.75, 0.6, ['#e8e3d6', '#c43b2f', '#2f7a68', '#e0932f'][(k + seed) % 4])
    b.box(up + 0.28, 3.3, -0.8, 0.02, 0.02, 2.4, '#3a3d42')
    b.finish(0.6, 0.4, -1)
    for (const s of [-0.22, 0.22]) b.add(new THREE.BoxGeometry(0.05, 3.3, 0.05), '#4a6f8a', place(front + 0.62, 1.55, 1.65 + s, 0, 0, 0.2))
    for (let k = 0; k < 7; k++) b.box(front + 0.9 - k * 0.085, 0.4 + k * 0.42, 1.65, 0.05, 0.04, 0.44, '#4a6f8a')
  }
  // the water drum and the dish
  b.finish(0.5, 0, -1).add(new THREE.CylinderGeometry(0.3, 0.3, 0.9, 10), '#2766a8', place(front + 0.42, 0.45, two ? 0.7 : 1.7))
  b.add(new THREE.SphereGeometry(0.42, 9, 4, 0, 6.3, 0, 0.9), '#d5d7da', place(-1.2, h + 0.9, -1.3, 0, 0, -0.9 + r() * 0.2, 1, 0.5, 1)).box(-1.2, h + 0.2, -1.3, 0.04, 0.6, 0.04, '#6b6e73')
  return b
}

function boat(close: boolean) {
  const b = new Blocks()
  b.finish(0.6)
  // the planks sweep up to a high bow
  const hull = new THREE.CylinderGeometry(1, 0.72, 1.3, close ? 14 : 8, 1, false)
  b.add(hull, '#ffffff', place(0, 0.65, 0, 0, 0, 0, 3.9, 1, 1.15), (v) => {
    if (v.x > 0.3 && v.y > 0) v.y += (v.x - 0.3) ** 2 * 1.5
  })
  b.finish(0.8, 0, -1).add(new THREE.CylinderGeometry(0.9, 0.9, 0.1, close ? 14 : 8), '#5b4330', place(-0.2, 1.16, 0, 0, 0, 0, 3.5, 1, 1))
  b.box(-2, 1.2, 0, 1.3, 1.15, 1.2, '#efe9dc').box(-2, 2.35, 0, 1.7, 0.1, 1.5, '#d8432f').box(0.9, 1, 0, 0.12, 4.6, 0.12, '#6a4a30')
  if (!close) return b
  b.box(-1.34, 1.7, 0, 0.04, 0.45, 0.9, '#20262b')
  for (let k = 0; k < 3; k++) b.add(new THREE.BoxGeometry(0.02, 0.42, 0.7), ['#e8762a', '#f2ede2', '#2f8a4c'][k], place(0.9, 5.2 - k * 0.5, 0.4))
  // nets, floats and rope
  for (let k = 0; k < 7; k++) b.add(new THREE.SphereGeometry(0.3 + (k % 3) * 0.06, 6, 4), ['#2f7f86', '#3c8f7a', '#c96f2a'][k % 3], place(0.1 + (k % 4) * 0.45, 1.32, (k % 2 ? -1 : 1) * 0.36, 0, k, 0, 1.2, 0.55, 1))
  for (let k = 0; k < 5; k++) b.add(new THREE.SphereGeometry(0.11, 6, 4), '#e8b51c', place(2 + (k % 2) * 0.2, 1.75, -0.4 + k * 0.2))
  b.add(new THREE.CylinderGeometry(0.02, 0.02, 4.7, 4), '#8d8272', place(2.1, 3.3, 0, 0, 0, 0.62)).add(new THREE.CylinderGeometry(0.02, 0.02, 4.1, 4), '#8d8272', place(-0.4, 3.6, 0, 0, 0, -0.6))
  return b
}

function lamp(close: boolean) {
  const b = new Blocks()
  const n = close ? 8 : 4
  b.finish(0.45, 0.7).add(new THREE.CylinderGeometry(0.06, 0.12, 8.4, n), '#3a3d45', place(0, 4.2, 0)).add(new THREE.CylinderGeometry(0.04, 0.05, 2.3, n), '#3a3d45', place(1.05, 8.45, 0, 0, 0, Math.PI / 2 - 0.12))
  return b.finish(0.4, 0, 7).box(2.05, 8.42, 0, 0.7, 0.07, 0.26, '#ffd08a')
}

/** The tall ones down the middle of the highway, an arm over each side. */
const twin = (n: number) => () => {
  const b = new Blocks()
  b.finish(0.45, 0.7).add(new THREE.CylinderGeometry(0.08, 0.15, 10.4, n), '#5b5e66', place(0, 5.2, 0))
  for (const s of [-1, 1]) b.add(new THREE.CylinderGeometry(0.05, 0.06, 3.3, n), '#5b5e66', place(s * 1.6, 10.5, 0, 0, 0, s * (Math.PI / 2 - 0.1)))
  b.finish(0.4, 0, 7)
  for (const s of [-1, 1]) b.box(s * 3.1, 10.5, 0, 0.8, 0.08, 0.32, '#ffd08a')
  return b
}

/** One coach of a local train on a siding, running along z. */
const COACH = (kind: 'general' | 'cab'): Thing => ({ levels: () => [{ shape: one(localCoach(kind, 5)), reach: 46, most: 14 }, { shape: one(localCoach(kind, 5, true)), reach: 640, most: 80 }] })

/** A flamingo with its head up, or down in the mud. */
/** A spotted deer with its head down in the grass. */
function deer(close: boolean) {
  const b = new Blocks()
  b.finish(0.9)
  const ball = (x: number, y: number, sx: number, sy: number, sz: number, color: string, tilt = 0, z = 0) => b.add(new THREE.SphereGeometry(1, close ? 9 : 5, close ? 6 : 4), color, place(x, y, z, 0, 0, tilt, sx, sy, sz))
  ball(0, 0.86, 0.56, 0.26, 0.22, '#b5763f')
  ball(0, 0.75, 0.46, 0.17, 0.19, '#f1e2c8')
  ball(0.62, 0.8, 0.34, 0.1, 0.09, '#b5763f', -0.75)
  ball(0.92, 0.46, 0.17, 0.08, 0.08, '#a86a36', -0.9)
  for (const x of [-0.36, 0.36]) for (const z of [-0.12, 0.12]) b.box(x, 0, z, 0.06, 0.74, 0.06, '#9a6334')
  if (!close) return b
  ball(-0.56, 0.98, 0.07, 0.11, 0.05, '#f8f0de', 0.6)
  for (const z of [-0.09, 0.09]) {
    ball(0.8, 0.62, 0.04, 0.1, 0.03, '#b5763f', 0.4, z)
    b.add(new THREE.CylinderGeometry(0.012, 0.02, 0.5, 4), '#5a4330', place(0.66, 0.84, z * 1.7, z * 3, 0, 0.5)).add(new THREE.CylinderGeometry(0.01, 0.014, 0.24, 4), '#5a4330', place(0.72, 0.92, z * 2.4, z * 3, 0, -0.5))
  }
  for (let i = 0; i < 14; i++) b.add(new THREE.SphereGeometry(0.026, 5, 4), '#f8f0de', place(-0.4 + (i % 7) * 0.13, 0.95 + (i % 2) * 0.06, i < 7 ? 0.17 : -0.17))
  return b
}
/** A langur sitting by the road, waiting for somebody to open a packet of chips. */
function monkey(close: boolean) {
  const b = new Blocks()
  b.finish(0.95)
  const ball = (x: number, y: number, z: number, sx: number, sy: number, sz: number, color: string, tilt = 0) => b.add(new THREE.SphereGeometry(1, close ? 8 : 5, close ? 6 : 4), color, place(x, y, z, 0, 0, tilt, sx, sy, sz))
  ball(0, 0.3, 0, 0.17, 0.27, 0.17, '#b9b0a2', 0.15)
  ball(0.05, 0.64, 0, 0.13, 0.13, 0.13, '#ddd6c8')
  ball(0.13, 0.62, 0, 0.07, 0.09, 0.08, '#1d1a18')
  if (!close) return b
  for (const z of [-0.13, 0.13]) {
    ball(0.16, 0.2, z, 0.2, 0.08, 0.07, '#b0a797', 0.5)
    b.box(0.2, 0.02, z * 0.8, 0.05, 0.4, 0.05, '#a89f90')
  }
  for (let i = 0; i < 7; i++) b.add(new THREE.CylinderGeometry(0.022, 0.026, 0.17, 5), '#a89f90', place(-0.2 - i * 0.13, 0.06 + Math.sin(i * 0.5) * 0.12, 0, 0, 0, Math.PI / 2 - Math.cos(i * 0.5) * 0.4))
  return b
}
function flamingo(close: boolean) {
  const b = new Blocks()
  b.finish(0.8, 0, -1)
  for (const l of [-0.08, 0.08]) b.box(l, 0, l, 0.035, 0.78, 0.035, '#c96a78')
  b.finish(0.8).add(new THREE.SphereGeometry(0.27, close ? 9 : 5, close ? 6 : 4), '#ffffff', place(0, 0.94, 0, 0, 0, 0.12, 1.45, 0.82, 0.8))
  if (!close) return b.box(0.38, 0.95, 0, 0.07, 0.62, 0.07, '#ffffff').box(0.46, 1.5, 0, 0.22, 0.1, 0.09, '#ffffff')
  b.add(new THREE.ConeGeometry(0.16, 0.42, 6), '#ffffff', place(-0.48, 0.9, 0, 0, 0, 1.35))
  // the neck goes out, up and over
  const neck = [[0.3, 1.02], [0.47, 1.14], [0.44, 1.32], [0.36, 1.46], [0.4, 1.62], [0.5, 1.66]]
  for (let i = 0; i + 1 < neck.length; i++) {
    const [[x1, y1], [x2, y2]] = [neck[i], neck[i + 1]]
    b.add(new THREE.CylinderGeometry(0.045, 0.055, Math.hypot(x2 - x1, y2 - y1) + 0.05, 6), '#ffffff', place((x1 + x2) / 2, (y1 + y2) / 2, 0, 0, 0, -Math.atan2(x2 - x1, y2 - y1)))
  }
  return b.add(new THREE.SphereGeometry(0.08, 7, 5), '#ffffff', place(0.52, 1.66, 0, 0, 0, 0, 1.3, 1, 0.9)).finish(0.5, 0, -1).add(new THREE.ConeGeometry(0.05, 0.2, 5), '#1a1518', place(0.66, 1.58, 0, 0, 0, -2.3))
}

/** Clay pots put out to dry, a couple of dozen at a time. */
function pots(close: boolean) {
  const b = new Blocks()
  b.finish(0.9)
  const curve = [[0.02, 0], [0.13, 0.02], [0.19, 0.13], [0.15, 0.25], [0.09, 0.29], [0.12, 0.34]].map(([x, y]) => new THREE.Vector2(x, y))
  for (let i = 0; i < 24; i++) {
    const [x, z, s] = [-0.95 + (i % 6) * 0.38, -0.6 + Math.floor(i / 6) * 0.4, 0.8 + ((i * 7) % 5) * 0.08]
    if (close) b.add(new THREE.LatheGeometry(curve, 8), ['#c8704a', '#b9603c', '#d58a5c'][i % 3], place(x, 0, z, 0, 0, 0, s, s, s))
    else b.box(x, 0, z, 0.3 * s, 0.3 * s, 0.3 * s, ['#c8704a', '#b9603c', '#d58a5c'][i % 3])
  }
  return b
}
/** Blue drums, waiting to be water tanks again. */
function drums(n: number) {
  const b = new Blocks()
  b.finish(0.5)
  for (const [x, y, z] of [[-0.62, 0, -0.62], [0, 0, -0.62], [0.62, 0, -0.62], [-0.62, 0, 0], [0, 0, 0], [0.62, 0, 0], [-0.3, 0.92, -0.4], [0.32, 0.92, -0.4]]) {
    b.add(new THREE.CylinderGeometry(0.29, 0.29, 0.9, n), '#ffffff', place(x, y + 0.45, z))
    if (n > 6) for (const h of [0.3, 0.62]) b.add(new THREE.CylinderGeometry(0.305, 0.305, 0.05, n), '#e6e6e6', place(x, y + h, z))
  }
  return b
}

const HUT = (seed: number): Thing => ({ levels: () => [{ shape: hut(seed, true), reach: 62, most: 60 }, { shape: hut(seed, false), reach: 330, most: 260 }], dye: 'plaster', size: [4.4, 4.1] })

export const THINGS: Record<Kind, Thing> = {
  tree: { levels: () => [{ shape: treeShape(8), reach: 55 }, { shape: treeShape(8, 11, 1.45), reach: 170 }, { shape: treeShape(8, 5, 2), reach: 520, most: 260 }], r: 0.2 },
  // the big spreading ones that meet over the road
  rain: {
    levels: () => {
      const near = trunk(new Blocks(), 3.4, 0.46, 0.3, 9)
      for (let k = 0; k < 6; k++) near.add(new THREE.CylinderGeometry(0.09, 0.2, 3.8, 6), '#6b5847', place(Math.cos(k * 1.05) * 1.35, 4.6, Math.sin(k * 1.05) * 1.35, Math.sin(k * 1.05) * 0.8, 0, -Math.cos(k * 1.05) * 0.8))
      return [
        { shape: leaves(near, 46, 5.6, 4.1, 1.9, 3.2, 31, 0), reach: 60, most: 60 },
        { shape: leaves(trunk(new Blocks(), 5, 0.42, 0.3, 4), 16, 5.6, 3.9, 1.7, 4.6, 32, 0.1), reach: 190 },
        { shape: leaves(trunk(new Blocks(), 5, 0.42, 0.3, 3), 7, 5.6, 3.3, 1.4, 6.4, 33, 0.2), reach: 480, most: 200 },
      ]
    },
    r: 0.45,
  },
  palm: { levels: () => [{ shape: palmShape(2), reach: 70 }, { shape: palmShape(2, 9, 2), reach: 420, most: 240 }], r: 0.22 },
  // the narrow drooping ones planted along every compound wall
  mast: {
    levels: () => {
      const spire = (n: number) => (b: Blocks) => void trunk(b, 2, 0.12, 0.1, n).on('canopy').add(new THREE.CylinderGeometry(0.1, 0.62, 7.6, n + 2, 3, true), (v) => `hsl(98, 34%, ${Math.round(26 + v.y * 3)}%)`, place(0, 4.6, 0))
      const near = draw(spire(6))
      const r = rng(41)
      near.on('leaf')
      for (let k = 0; k < 20; k++) {
        const [y, a] = [1.3 + k * 0.34, k * 2.4]
        const wide = 0.75 * (1 - (y / 8.8) * 0.7)
        near.add(new THREE.PlaneGeometry(1.3, 1.5).applyMatrix4(place(Math.cos(a) * wide, y, Math.sin(a) * wide, -0.5, Math.PI / 2 - a, r())), `hsl(0, 0%, ${62 + Math.round(r() * 22)}%)`)
      }
      return [{ shape: near, reach: 48, most: 80 }, { shape: draw(spire(4)), reach: 330, most: 260 }]
    },
    r: 0.2,
  },
  bush: {
    levels: () => [
      { shape: leaves(crown(new Blocks(), 0, 0.5, 0, 0.75, 0.6, 0.7, 96, 5, 0), 9, 0.55, 0.7, 0.5, 0.9, 51, 0), reach: 45, most: 220 },
      { shape: crown(new Blocks(), 0, 0.5, 0, 0.9, 0.75, 0.85, 96, 5, 0), reach: 190, most: 420 },
    ],
    dye: 'canopy',
    shadow: false,
  },
  bloom: {
    levels: () => {
      const bed = (n: number, b = new Blocks()) => {
        crown(b, 0, 0.22, 0, 0.6, 0.32, 0.6, 104, 6, 0).on('paint').finish(0.8)
        for (let k = 0; k < n; k++) b.add(new THREE.OctahedronGeometry(0.11), '#ffffff', place(Math.cos(k * 2.4) * (0.12 + k * 0.035), 0.52 - k * 0.012, Math.sin(k * 2.4) * (0.12 + k * 0.035)))
        return b
      }
      return [{ shape: bed(14), reach: 40, most: 260 }, { shape: draw((b) => crown(b, 0, 0.25, 0, 0.6, 0.35, 0.6, 104, 6, 0).on('paint').finish(0.8).add(new THREE.OctahedronGeometry(0.42), '#ffffff', place(0, 0.4, 0, 0, 0, 0, 1, 0.55, 1))), reach: 130, most: 300 }]
    },
    dye: 'paint',
    shadow: false,
  },
  mangrove: {
    levels: () => {
      const roots = (b: Blocks, n: number) => {
        b.on('plaster')
        for (let k = 0; k < n; k++) b.add(new THREE.CylinderGeometry(0.03, 0.05, 1.7, 4, 1, true), '#5a4a3c', place(Math.cos(k * 1.3) * 0.75, 0.55, Math.sin(k * 1.3) * 0.75, Math.sin(k * 1.3) * 0.7, 0, -Math.cos(k * 1.3) * 0.7))
        return b
      }
      return [
        { shape: leaves(crown(roots(new Blocks(), 7), 0, 1.9, 0, 1.6, 1.0, 1.6, 88, 9, 1), 16, 1.95, 1.6, 0.9, 1.5, 61, 0), reach: 50, most: 90 },
        { shape: crown(new Blocks(), 0, 1.7, 0, 1.9, 1.3, 1.8, 88, 9, 1), reach: 300, most: 420 },
      ]
    },
    r: 0.5,
  },
  // the leafy half of a forest tree: its trunk and the mass of it are part of the hill
  jungle: { levels: () => [{ shape: leaves(new Blocks(), 30, 0.1, 4, 2.9, 3.7, 71, -0.25), reach: 70, most: 130 }], shadow: false },
  lamp: { levels: () => [{ shape: lamp(true), reach: 60, most: 40 }, { shape: lamp(false), reach: 420, most: 200 }], r: 0.12 },
  twin: { levels: () => [{ shape: twin(6)(), reach: 480, most: 80 }] },
  bench: {
    levels: () => {
      const seat = (b: Blocks, slats: number) => {
        b.finish(0.8)
        for (let k = 0; k < slats; k++) b.box(-0.19 + (k * 0.38) / Math.max(1, slats - 1), 0.42, 0, slats > 1 ? 0.15 : 0.5, 0.06, 1.8, '#6a4329')
        b.box(-0.27, 0.6, 0, 0.05, 0.36, 1.8, '#6a4329')
        for (const l of [-0.7, 0.7]) b.box(0, 0, l, 0.42, 0.42, 0.07, '#26272c')
      }
      return [{ shape: draw((b) => seat(b, 3)), reach: 40, most: 40 }, { shape: draw((b) => seat(b, 1)), reach: 130, most: 90 }]
    },
    size: [0.6, 1.8],
  },
  bin: {
    levels: () => [{ shape: draw((b) => void b.finish(0.55, 0, -1).add(new THREE.CylinderGeometry(0.27, 0.22, 0.75, 9), '#2f7a45', place(0, 0.55, -0.34)).add(new THREE.CylinderGeometry(0.27, 0.22, 0.75, 9), '#2b5f9e', place(0, 0.55, 0.34)).box(0, 0, 0, 0.08, 1, 0.08, '#4c4f55')), reach: 70, most: 40 }],
    size: [0.6, 1.2],
  },
  chai: { levels: cart('chai'), size: [1, 2] },
  vada: { levels: cart('vada'), size: [1, 2] },
  fruit: { levels: cart('fruit'), size: [1, 2] },
  coconut: { levels: cart('coconut'), size: [1, 2] },
  // somebody's whole shop: baskets on a sack, under a sheet on bamboo
  veg: {
    levels: () => {
      const pile = (b: Blocks, close: boolean) => {
        b.finish(0.9, 0, -1).box(0, 0, 0, 1.5, 0.05, 2.2, '#8a7a5a')
        const goods = ['#d8431f', '#4f8f2f', '#e8a01c', '#7a3f8a', '#e6d9b8', '#2f7a3a']
        goods.forEach((c, k) => {
          const [x, z] = [-0.42 + (k % 2) * 0.72, -0.78 + (k >> 1) * 0.76]
          b.add(new THREE.CylinderGeometry(0.33, 0.24, 0.24, close ? 9 : 5), '#a5793f', place(x, 0.17, z)).add(new THREE.SphereGeometry(0.3, close ? 8 : 5, 4, 0, 6.3, 0, 1.6), c, place(x, 0.26, z, 0, 0, 0, 1, 0.75, 1))
        })
        for (const [x, z] of [[-0.8, -1.15], [-0.8, 1.15], [0.85, -1.15], [0.85, 1.15]]) b.box(x, 0, z, 0.06, 2.3 - x * 0.12, 0.06, '#9b7a4a')
        b.finish(0.85).add(new THREE.BoxGeometry(2.3, 0.05, 2.9), '#ffffff', place(0, 2.32, 0, 0, 0, -0.12))
      }
      return [{ shape: draw((b) => pile(b, true)), reach: 45, most: 50 }, { shape: draw((b) => pile(b, false)), reach: 160, most: 120 }]
    },
    dye: 'paint',
    size: [1.6, 2.3],
  },
  parasol: {
    levels: () => [{ shape: draw((b) => void b.finish(0.6, 0.2, -1).box(0, 0, 0, 0.05, 2.3, 0.05, '#d8d6d0').finish(0.85).add(new THREE.ConeGeometry(1.4, 0.5, 8), '#ffffff', place(0, 2.35, 0)).finish(0.8, 0, -1).add(new THREE.CylinderGeometry(0.45, 0.45, 0.05, 10), '#f4f1ea', place(0, 0.75, 0)).box(0.85, 0, 0, 0.45, 0.45, 0.45, '#c8482f').box(-0.85, 0, 0, 0.45, 0.45, 0.45, '#c8482f')), reach: 170, most: 120 }],
    dye: 'paint',
    r: 0.5,
  },
  // METRO WORK IN PROGRESS, as it has been for years
  barricade: {
    levels: () => [
      {
        shape: draw((b) => {
          b.finish(0.55, 0.1, -1).box(0, 0.15, 0, 0.08, 1.85, 2.4, '#e9eaec').box(0, 1.2, 0, 0.1, 0.5, 2.41, '#1d5fa8').box(0, 0.2, 0, 0.1, 0.25, 2.41, '#f1b21c')
          for (const l of [-1.1, 1.1]) b.box(0, 0, l, 0.7, 0.15, 0.14, '#5b5e66')
          for (let k = 0; k < 4; k++) b.add(new THREE.BoxGeometry(0.11, 0.24, 0.24), '#17181c', place(0, 0.325, -0.9 + k * 0.6, 0.6))
        }),
        reach: 260,
      },
    ],
    size: [0.4, 2.4],
  },
  // a rooftop cooling unit
  cooler: { levels: () => [{ shape: draw((b) => void b.finish(0.6, 0.3, -1).box(0, 0, 0, 1.9, 1.2, 1.3, '#c9ccd0').add(new THREE.CylinderGeometry(0.45, 0.45, 0.08, 10), '#3a3d42', place(-0.42, 1.24, 0)).add(new THREE.CylinderGeometry(0.45, 0.45, 0.08, 10), '#3a3d42', place(0.5, 1.24, 0))), reach: 150 }], shadow: false },
  taxi: { levels: parked('taxi'), size: [4.2, 1.7], dye: 'paint' },
  auto: { levels: parked('auto'), size: [2.8, 1.4], dye: 'paint' },
  car: { levels: parked('car'), size: [4.2, 1.7], dye: 'paint' },
  hatch: { levels: parked('hatch'), size: [3.6, 1.6], dye: 'paint' },
  bus: { levels: parked('bus'), size: [9.2, 2.5], dye: 'paint' },
  truck: { levels: parked('truck'), size: [6.3, 2.2], dye: 'paint' },
  scooter: { levels: parked('scooter'), size: [1.8, 0.7], dye: 'paint' },
  bike: { levels: parked('bike'), size: [2, 0.7], dye: 'paint' },
  hutA: HUT(1),
  hutB: HUT(2),
  hutC: HUT(3),
  boat: { levels: () => [{ shape: boat(true), reach: 70, most: 40 }, { shape: boat(false), reach: 420, most: 90 }], dye: 'paint', size: [7.4, 2.2] },
  crate: { levels: () => [{ shape: draw((b) => void b.finish(0.6, 0.3).box(0, 0, 0, 6.06, 2.6, 2.44, '#ffffff').finish(0.7, 0.3, -1).box(3.04, 0.15, 0, 0.03, 2.3, 0.06, '#3a3d42').box(3.05, 0.3, 0.5, 0.04, 2, 0.05, '#c9ccd0').box(3.05, 0.3, -0.5, 0.04, 2, 0.05, '#c9ccd0')), reach: 520, most: 260 }], dye: 'paint', size: [6.1, 2.5] },
  coach: COACH('general'),
  motor: COACH('cab'),
  pots: { levels: () => [{ shape: pots(true), reach: 40, most: 40 }, { shape: pots(false), reach: 150, most: 120 }], shadow: false },
  drums: { levels: () => [{ shape: drums(10), reach: 45, most: 40 }, { shape: drums(5), reach: 170, most: 120 }], dye: 'paint', size: [1.9, 1.7] },
  deer: { levels: () => [{ shape: deer(true), reach: 60, most: 24 }, { shape: deer(false), reach: 200, most: 24 }], shadow: false },
  monkey: { levels: () => [{ shape: monkey(true), reach: 45, most: 24 }, { shape: monkey(false), reach: 130, most: 50 }], shadow: false },
  flamingo: { levels: () => [{ shape: flamingo(true), reach: 60, most: 90 }, { shape: flamingo(false), reach: 460, most: 420 }], dye: 'paint', shadow: false },
}

export const PAINT = ['#d8d7d2', '#f1efe9', '#8d9096', '#33363c', '#7e1a13', '#1f3f6b', '#b7b2a4', '#4b5a4a', '#a8482a', '#5d6d7c']
export type Lists = Map<Kind, Spot[]>
