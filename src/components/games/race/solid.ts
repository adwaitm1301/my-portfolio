import { clamp } from '../shared/rand'
import type { Car } from './car'
import { STEP, type Track } from './track'

/** Half the length and half the width of a car, and how far the middle of the box sits ahead of the car's own middle. */
export const LONG = 2.62
export const WIDE = 1
const MID = 0.05
/** How hard a car is to turn round, per kilogram. */
const INERTIA = 2.6
const BOUNCE = 0.15
const SCRAPE = 0.3
/** Cars are left this far apart after a touch, so they never settle into each other. */
const GAP = 0.006

export interface Hit {
  x: number
  z: number
  /** How fast they came together, in metres a second. */
  force: number
  a: Car
  /** The other car, or null for a barrier. */
  b: Car | null
}

const CORNERS = [
  [LONG, WIDE],
  [LONG, -WIDE],
  [-LONG, WIDE],
  [-LONG, -WIDE],
]

/** Change a car's speed and spin with a push (px, pz) that lands (rx, rz) away from its middle. */
function kick(c: Car, px: number, pz: number, rx: number, rz: number) {
  const [ca, sa] = [Math.cos(c.a), Math.sin(c.a)]
  const vx = ca * c.v - sa * c.slip + px
  const vz = sa * c.v + ca * c.slip + pz
  c.v = vx * ca + vz * sa
  c.slip = vz * ca - vx * sa
  c.spin = clamp(c.spin + (rx * pz - rz * px) / INERTIA, -5, 5)
}

/** Speed of the spot (rx, rz) of a car, over the ground. */
function moving(c: Car, rx: number, rz: number) {
  const [ca, sa] = [Math.cos(c.a), Math.sin(c.a)]
  return [ca * c.v - sa * c.slip - c.spin * rz, sa * c.v + ca * c.slip + c.spin * rx]
}

/**
 * Two cars can't be in the same place. Looks for a line that fits between the boxes. If there is none, they are pushed
 * apart along the line that still fitted a moment ago, so a car that arrives too fast is stopped instead of squeezed out sideways.
 * `was` remembers that line. Returns how deep they were, 0 if they did not touch.
 */
export function bump(a: Car, b: Car, was: { axis: number }, hits: Hit[]): number {
  const [ca, sa, cb, sb] = [Math.cos(a.a), Math.sin(a.a), Math.cos(b.a), Math.sin(b.a)]
  const dx = b.x + cb * MID - a.x - ca * MID
  const dz = b.z + sb * MID - a.z - sa * MID
  if (dx * dx + dz * dz > 32) {
    was.axis = -1
    return 0
  }
  const axes = [
    [ca, sa],
    [-sa, ca],
    [cb, sb],
    [-sb, cb],
  ]
  const deep = axes.map(([x, z]) => {
    const reachA = LONG * Math.abs(x * ca + z * sa) + WIDE * Math.abs(z * ca - x * sa)
    const reachB = LONG * Math.abs(x * cb + z * sb) + WIDE * Math.abs(z * cb - x * sb)
    return reachA + reachB - Math.abs(dx * x + dz * z)
  })
  let k = 0
  for (let i = 1; i < 4; i++) if (deep[i] < deep[k]) k = i
  if (deep[k] <= 0) {
    was.axis = k
    return 0
  }
  if (was.axis >= 0 && deep[was.axis] < 3.4) k = was.axis
  let [nx, nz] = axes[k]
  if (dx * nx + dz * nz < 0) [nx, nz] = [-nx, -nz]
  const push = deep[k] / 2 + GAP

  // where they touch: the middle of all the corners that are inside the other car
  let [px, pz, count] = [0, 0, 0]
  for (const [one, c, s, two, tc, ts] of [
    [a, ca, sa, b, cb, sb],
    [b, cb, sb, a, ca, sa],
  ] as const)
    for (const [l, w] of CORNERS) {
      const x = one.x + c * (l + MID) - s * w
      const z = one.z + s * (l + MID) + c * w
      const [qx, qz] = [x - two.x - tc * MID, z - two.z - ts * MID]
      if (Math.abs(qx * tc + qz * ts) < LONG + 0.02 && Math.abs(qz * tc - qx * ts) < WIDE + 0.02) {
        px += x
        pz += z
        count++
      }
    }
  if (count) {
    px /= count
    pz /= count
  } else {
    px = (a.x + b.x) / 2
    pz = (a.z + b.z) / 2
  }
  a.x -= nx * push
  a.z -= nz * push
  b.x += nx * push
  b.z += nz * push

  const [ax, az, bx, bz] = [px - a.x, pz - a.z, px - b.x, pz - b.z]
  const [va, vb] = [moving(a, ax, az), moving(b, bx, bz)]
  const [rx, rz] = [vb[0] - va[0], vb[1] - va[1]]
  const close = rx * nx + rz * nz
  if (close < 0) {
    const heavy = (x: number, z: number) => 2 + ((ax * z - az * x) ** 2 + (bx * z - bz * x) ** 2) / INERTIA
    const j = (-(1 + BOUNCE) * close) / heavy(nx, nz)
    const [tx, tz] = [-nz, nx]
    const rub = clamp(-(rx * tx + rz * tz) / heavy(tx, tz), -SCRAPE * j, SCRAPE * j)
    const [jx, jz] = [nx * j + tx * rub, nz * j + tz * rub]
    kick(a, -jx, -jz, ax, az)
    kick(b, jx, jz, bx, bz)
    if (-close > 4) for (const c of [a, b]) c.dazed = Math.max(c.dazed, Math.min(0.9, -close * 0.03))
    if (-close > 0.6) hits.push({ x: px, z: pz, force: -close, a, b })
  }
  return deep[k]
}

/** Barriers do not move. Checks all four corners of a car against the one beside it. Returns how far it had to be pushed back. */
export function fence(c: Car, t: Track, hits: Hit[]): number {
  if (Math.abs(c.o) + 3 < Math.min(t.wall[0][c.i], t.wall[1][c.i])) return 0
  let most = 0
  for (const [l, w] of CORNERS) {
    const [ca, sa] = [Math.cos(c.a), Math.sin(c.a)]
    const rx = ca * (l + MID) - sa * w
    const rz = sa * (l + MID) + ca * w
    const [x, z] = [c.x + rx, c.z + rz]
    const i = t.at(x, z)
    const o = (x - t.xs[i]) * -t.dz[i] + (z - t.zs[i]) * t.dx[i]
    const wall = t.wall[o < 0 ? 0 : 1]
    const along = ((x - t.xs[i]) * t.dx[i] + (z - t.zs[i]) * t.dz[i]) / STEP
    const j = t.wrap(i + (along < 0 ? -1 : 1))
    const u = Math.min(1, Math.abs(along))
    const over = Math.abs(o) - (wall[i] + (wall[j] - wall[i]) * u)
    if (over <= 0) continue
    // the way back onto the circuit, allowing for a barrier that runs at an angle to the road
    const lean = (wall[t.wrap(i + 1)] - wall[t.wrap(i - 1)]) / (2 * STEP)
    const s = o < 0 ? 1 : -1
    const len = Math.hypot(lean, 1)
    const nx = (t.dx[i] * lean - t.dz[i] * s) / len
    const nz = (t.dz[i] * lean + t.dx[i] * s) / len
    const back = over / len + GAP
    c.x += nx * back
    c.z += nz * back
    most = Math.max(most, back)
    const v = moving(c, rx, rz)
    const close = v[0] * nx + v[1] * nz
    if (close >= 0) continue
    const j2 = (-(1 + BOUNCE) * close) / (1 + (rx * nz - rz * nx) ** 2 / INERTIA)
    const [tx, tz] = [-nz, nx]
    const rub = clamp(-(v[0] * tx + v[1] * tz) / (1 + (rx * tz - rz * tx) ** 2 / INERTIA), -SCRAPE * j2, SCRAPE * j2)
    kick(c, nx * j2 + tx * rub, nz * j2 + tz * rub, rx, rz)
    if (-close > 4) c.dazed = Math.max(c.dazed, Math.min(0.9, -close * 0.03))
    if (-close > 0.6) hits.push({ x, z, force: -close, a: c, b: null })
  }
  return most
}

/** Nobody inside anybody, nobody inside a wall. Pushing one car can push it into the next, so it goes round until all is quiet. */
export function settle(cars: Car[], t: Track, was: { axis: number }[], hits: Hit[]) {
  const moved = new Set<Car>()
  for (let go = 0; go < 12; go++) {
    let worst = 0
    let k = 0
    for (let i = 0; i < cars.length; i++)
      for (let j = i + 1; j < cars.length; j++) {
        const deep = bump(cars[i], cars[j], was[k++], hits)
        if (deep) {
          moved.add(cars[i])
          moved.add(cars[j])
          worst = Math.max(worst, deep)
        }
      }
    for (const c of cars) {
      const back = fence(c, t, hits)
      if (back) {
        moved.add(c)
        worst = Math.max(worst, back)
      }
    }
    if (worst < 0.01) break
  }
  for (const c of moved) c.find()
}
