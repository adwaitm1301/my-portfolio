import { Nearby } from '../shared/nearby'
import * as C from './city'
import * as L from './land'

/* What happens when two things meet. Everything on wheels has a weight and can spin, and a knock lands at the
   spot where they touched: catch a car by its tail and the tail goes round. */

/** Everything a cab can run into, sorted by where it is. */
const SOLID = new Nearby<C.Box>()
for (const b of [...C.SOLID, ...C.FURNITURE, ...C.ENDS, ...C.CAB_ONLY]) {
  const c = Math.abs(Math.cos(b.a ?? 0)), s = Math.abs(Math.sin(b.a ?? 0))
  const rx = (b.w * c + b.d * s) / 2, rz = (b.w * s + b.d * c) / 2
  SOLID.add(b, b.x - rx, b.x + rx, b.z - rz, b.z + rz)
}
const POSTS = new Nearby<C.P & { r: number }>()
for (const p of C.POSTS) POSTS.add(p, p.x, p.x, p.z, p.z)

/** Something loose: where it is, how it is moving and turning, and how heavy it is. */
export interface Mass {
  x: number
  z: number
  vx: number
  vz: number
  /** Turning, in radians a second. */
  spin: number
  kg: number
  /** How hard it is to turn. */
  turn: number
}
export const inertia = (kg: number, long: number, wide: number) => (kg * (4 * long * long + 4 * wide * wide)) / 12

/** A knock at (px, pz) that pushes `p` along (nx, nz), and `q` the other way if it can move. Returns how hard they met. */
export function collide(p: Mass, q: Mass | null, px: number, pz: number, nx: number, nz: number, bounce: number, grip: number) {
  const ax = px - p.x, az = pz - p.z
  const bx = q ? px - q.x : 0, bz = q ? pz - q.z : 0
  // how fast the two spots are closing. A turn to the right carries (x, z) towards (-z, x)
  let vx = p.vx - p.spin * az
  let vz = p.vz + p.spin * ax
  if (q) {
    vx -= q.vx - q.spin * bz
    vz -= q.vz + q.spin * bx
  }
  const into = -(vx * nx + vz * nz)
  if (into <= 0) return 0
  const push = (x: number, z: number, j: number) => {
    p.vx += (x * j) / p.kg
    p.vz += (z * j) / p.kg
    p.spin += ((ax * z - az * x) * j) / p.turn
    if (!q) return
    q.vx -= (x * j) / q.kg
    q.vz -= (z * j) / q.kg
    q.spin -= ((bx * z - bz * x) * j) / q.turn
  }
  const give = (x: number, z: number) => {
    const a = ax * z - az * x, b = bx * z - bz * x
    return 1 / p.kg + (a * a) / p.turn + (q ? 1 / q.kg + (b * b) / q.turn : 0)
  }
  // slow bumps are dead, fast ones spring back a little
  const j = ((1 + (into > 1.5 ? bounce : 0)) * into) / give(nx, nz)
  push(nx, nz, j)
  // paint on paint: they drag on each other as they slide past
  const slide = -vx * nz + vz * nx
  const drag = Math.min(grip * j, Math.abs(slide) / give(-nz, nx)) * -Math.sign(slide)
  push(-nz, nx, drag)
  return into
}

/** Whatever stands still and touches a circle of radius `r`: which way out, and how far. */
export function solids(x: number, z: number, r: number, hit: (nx: number, nz: number, deep: number) => void) {
  for (const list of [SOLID.at(x, z), L.SOLID.at(x, z)])
    for (let i = 0; i < list.length; i++) {
      const b = list[i]
      const wx = x - b.x, wz = z - b.z
      if (Math.abs(wx) + Math.abs(wz) > b.w + b.d + r * 2) continue
      const c = Math.cos(b.a ?? 0), s = Math.sin(b.a ?? 0)
      const dx = wx * c + wz * s, dz = wz * c - wx * s
      const ox = b.w / 2 + r - Math.abs(dx)
      const oz = b.d / 2 + r - Math.abs(dz)
      if (ox <= 0 || oz <= 0) continue
      const ex = dx - Math.max(-b.w / 2, Math.min(b.w / 2, dx))
      const ez = dz - Math.max(-b.d / 2, Math.min(b.d / 2, dz))
      const d = Math.hypot(ex, ez)
      let nx = 0, nz = 0, deep = 0
      if (d > 0.001) {
        if (d >= r) continue
        nx = ex / d
        nz = ez / d
        deep = r - d
      } else if (ox < oz) {
        nx = Math.sign(dx) || 1
        deep = ox
      } else {
        nz = Math.sign(dz) || 1
        deep = oz
      }
      hit(nx * c - nz * s, nx * s + nz * c, deep)
      x += (nx * c - nz * s) * deep
      z += (nx * s + nz * c) * deep
    }
  for (const list of [POSTS.at(x, z), L.POSTS.at(x, z)])
    for (let i = 0; i < list.length; i++) {
      const p = list[i]
      const d = Math.hypot(x - p.x, z - p.z)
      const deep = r + p.r - 0.12 - d
      if (deep <= 0 || d < 0.001) continue
      const nx = (x - p.x) / d, nz = (z - p.z) / d
      hit(nx, nz, deep)
      x += nx * deep
      z += nz * deep
    }
  // the sea wall
  if (z > C.NORTH && z < C.SOUTH && !C.atMouth(z)) {
    const t = C.lie(z)
    const deep = (C.coast(z) + 0.73 - x) * Math.cos(t) + r
    if (deep > 0 && deep < 5) hit(Math.cos(t), Math.sin(t), deep)
  }
}

const tall = (list: readonly C.Box[], x: number, z: number) => {
  for (let i = 0; i < list.length; i++) {
    const b = list[i]
    if (b.h < 2.4 || b.low) continue
    const wx = x - b.x, wz = z - b.z
    const c = Math.cos(b.a ?? 0), s = Math.sin(b.a ?? 0)
    if (Math.abs(wx * c + wz * s) < b.w / 2 + 0.45 && Math.abs(wz * c - wx * s) < b.d / 2 + 0.45) return true
  }
  return false
}
/** How far back the camera can go from (x, z), looking along `yaw`, before there is a wall behind it. */
export function room(x: number, z: number, yaw: number, far: number, near: number) {
  const c = Math.cos(yaw), s = Math.sin(yaw)
  for (let d = near; d < far; d += 0.4) {
    const u = x - c * d, v = z - s * d
    if (tall(SOLID.at(u, v), u, v) || tall(L.SOLID.at(u, v), u, v)) return Math.max(near, d - 0.4)
  }
  return far
}

interface Bodied {
  x: number
  z: number
  a: number
  long: number
  wide: number
}
/** Where two boxes that overlap are touching: the middle of the corners that are inside the other one. */
export function touching(p: Bodied, q: Bodied, nx: number, nz: number) {
  let [x, z, n] = [0, 0, 0]
  for (const [a, b] of [[p, q], [q, p]]) {
    const ca = Math.cos(a.a), sa = Math.sin(a.a), cb = Math.cos(b.a), sb = Math.sin(b.a)
    for (const f of [1, -1])
      for (const l of [1, -1]) {
        const u = a.x + ca * a.long * f - sa * a.wide * l, v = a.z + sa * a.long * f + ca * a.wide * l
        const dx = u - b.x, dz = v - b.z
        if (Math.abs(dx * cb + dz * sb) > b.long + 0.03 || Math.abs(dz * cb - dx * sb) > b.wide + 0.03) continue
        x += u
        z += v
        n++
      }
  }
  if (n) return { x: x / n, z: z / n }
  // crossed like swords, with no corner inside: halfway between them along the push
  const d = ((p.x - q.x) * nx + (p.z - q.z) * nz) / 2
  return { x: p.x - nx * d, z: p.z - nz * d }
}
