import { clamp } from '../shared/rand'
import { DRAG, grip, POWER, TOP, type Car } from './car'
import { HALF, STEP, type Track } from './track'

/** The quickest way round: where to be on the road at each point, and how fast the tyres allow there. */
export interface Line {
  /** Metres right of the middle. */
  o: Float32Array
  v: Float32Array
  /** Seconds for a flying lap that follows it perfectly. */
  lap: number
  /** The same speeds for someone who has to stay in a lane: one list for each of `LANES`. */
  lanes: Float32Array[]
}

export const LANES = [-5.6, -2.8, 0, 2.8, 5.6]
const EDGE = HALF - 1.35
const G = 9.81

/** How hard a path bends at each point, from where it runs. */
function bends(t: Track, o: ArrayLike<number>, reach: number) {
  const { n, xs, zs, dx, dz } = t
  const out = new Float32Array(n)
  for (let i = 0; i < n; i++) {
    const p = [t.wrap(i - reach), i, t.wrap(i + reach)].map((j) => [xs[j] - dz[j] * o[j], zs[j] + dx[j] * o[j]])
    const [ux, uz, wx, wz] = [p[1][0] - p[0][0], p[1][1] - p[0][1], p[2][0] - p[1][0], p[2][1] - p[1][1]]
    const l = Math.hypot(ux, uz) * Math.hypot(wx, wz) * Math.hypot(ux + wx, uz + wz)
    out[i] = Math.abs(2 * (ux * wz - uz * wx)) / Math.max(l, 1e-6)
  }
  return out
}

/** The most speed a path allows: what the corners hold, then brakes, then engine. */
function speeds(t: Track, bend: Float32Array, full = 0.97) {
  const { n } = t
  const v = new Float32Array(n)
  for (let i = 0; i < n; i++) {
    // more speed is more downforce, so look for the speed where the two meet
    let s = 8
    while (s < TOP && s * s * bend[i] < grip(s, t.dip[i]) * full) s += 0.5
    v[i] = s
  }
  const spare = (i: number) => Math.sqrt(Math.max(0, grip(v[i], t.dip[i]) ** 2 - (v[i] * v[i] * bend[i]) ** 2))
  for (let q = n * 2; q > 0; q--) {
    const [i, j] = [(q - 1) % n, q % n]
    const slow = 0.88 * spare(j) + DRAG * v[j] ** 2 + G * t.rise[i]
    v[i] = Math.min(v[i], Math.sqrt(v[j] ** 2 + 2 * slow * STEP))
  }
  for (let q = 0; q < n * 2; q++) {
    const [i, j] = [q % n, (q + 1) % n]
    const push = Math.min(POWER / v[i], spare(i) * 0.6) - DRAG * v[i] ** 2 - G * t.rise[i] - 0.25
    v[j] = Math.min(v[j], Math.sqrt(Math.max(60, v[i] ** 2 + 2 * push * STEP)))
  }
  return v
}

export function quickest(t: Track): Line {
  const { n, xs, zs, dx, dz } = t
  const o = new Float32Array(n)
  // straighten the path as far as the road allows: every sixteenth point first, then the ones between
  for (const skip of [16, 8, 4, 2, 1]) {
    const m = Math.floor(n / skip)
    const at = Array.from({ length: m }, (_, k) => Math.round((k * n) / m))
    if (skip < 16)
      at.forEach((i, k) => {
        if (k % 2) o[i] = (o[at[k - 1]] + o[at[(k + 1) % m]]) / 2
      })
    const px = (k: number) => xs[at[k]] - dz[at[k]] * o[at[k]]
    const pz = (k: number) => zs[at[k]] + dx[at[k]] * o[at[k]]
    for (let go = 0; go < 160; go++)
      for (let k = 0; k < m; k++) {
        const [a, b, c, d] = [(k + m - 2) % m, (k + m - 1) % m, (k + 1) % m, (k + 2) % m]
        const i = at[k]
        const x = (4 * (px(b) + px(c)) - px(a) - px(d)) / 6 - xs[i]
        const z = (4 * (pz(b) + pz(c)) - pz(a) - pz(d)) / 6 - zs[i]
        o[i] += (clamp(-x * dz[i] + z * dx[i], -EDGE, EDGE) - o[i]) * 0.9
      }
  }
  const v = speeds(t, bends(t, o, 2))
  let lap = 0
  for (let i = 0; i < n; i++) lap += STEP / v[i]
  const lanes = LANES.map((l) => speeds(t, bends(t, new Float32Array(n).fill(l), 4), 0.9))
  return { o, v, lap, lanes }
}

/** The speed limit for staying `o` metres right of the middle at a point. */
export function lane(line: Line, i: number, o: number) {
  const u = clamp((o - LANES[0]) / (LANES[1] - LANES[0]), 0, LANES.length - 1.001)
  const k = Math.floor(u)
  return line.lanes[k][i] + (line.lanes[k + 1][i] - line.lanes[k][i]) * (u - k)
}

/** Steer for the spot `o` metres right of the middle, `ahead` points further on, at speed `v`. */
export function steer(c: Car, t: Track, ahead: number, o: number, v: number): [number, number] {
  const p = t.spot(c.i + ahead, o)
  const [x, z] = [p.x - c.x, p.z - c.z]
  const way = Math.atan2(z, x) - c.a
  const need = (2 * Math.max(c.v, 3) * Math.sin(way)) / Math.max(Math.hypot(x, z), 3)
  const gap = v - c.v
  return [clamp(need / Math.max(c.lock, 0.05), -1, 1), clamp(gap * (gap > 0 ? 0.6 : 0.35), -1, 1)]
}

/** Drives the quickest line the way a careful person would. `pace` of 1 is flat out. */
export function pilot(c: Car, t: Track, line: Line, pace = 1): [number, number] {
  const ahead = (7 + Math.abs(c.v) * 0.32) / STEP
  const i = Math.floor(c.i + ahead)
  const u = c.i + ahead - i
  const [a, b] = [t.wrap(i), t.wrap(i + 1)]
  const soon = t.wrap(c.i + 1 + Math.round((c.v * 0.12) / STEP))
  return steer(c, t, ahead, line.o[a] + (line.o[b] - line.o[a]) * u, Math.min(line.v[c.i], line.v[soon]) * pace)
}
