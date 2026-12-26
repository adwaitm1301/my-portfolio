import { clamp, type Rand } from '../shared/rand'
import { HALF, Track } from './track'

/* ---------- the car, the same one for bots and for visitors ---------- */

export const DT = 1 / 60
export const TOP = 38

export class Car {
  x = 0
  z = 0
  a = 0
  v = 0
  steer = 0
  /** Centre-line points passed since the start, so a lap is `track.n`. */
  gone = 0
  time = 0
  lap = 0
  out = false
  grass = false
  private idx = 0
  private stuck = 0

  constructor(private track: Track) {
    this.x = track.xs[0]
    this.z = track.zs[0]
    this.a = Math.atan2(track.dz[0], track.dx[0])
  }

  /** `strict` is how bots train: touch the grass and your run is over. */
  step(turn: number, gas: number, strict: boolean) {
    if (this.out) return
    const t = this.track
    this.time += DT
    this.steer += clamp(clamp(turn, -1, 1) - this.steer, -DT * 7, DT * 7)
    const push = gas > 0 ? gas * 17 * (1 - this.v / TOP) : gas * 30
    this.v += (push - this.v * (this.grass ? 1.5 : 0.04)) * DT
    this.v = clamp(this.v, 0, TOP)
    // tyres only hold so much: the faster you go, the wider you turn
    const yaw = this.steer * Math.min(2.3, 30 / Math.max(this.v, 1)) * Math.min(1, this.v / 5)
    this.a += yaw * DT
    this.x += Math.cos(this.a) * this.v * DT
    this.z += Math.sin(this.a) * this.v * DT

    const i = t.at(this.x, this.z)
    let d = i - this.idx
    if (d > t.n / 2) d -= t.n
    if (d < -t.n / 2) d += t.n
    // cutting across the infield does not count as progress
    if (Math.abs(d) < 12) {
      this.gone += d
      this.idx = i
    }
    this.grass = Math.abs((this.x - t.xs[i]) * -t.dz[i] + (this.z - t.zs[i]) * t.dx[i]) > HALF
    if (!this.lap && this.gone >= t.n) this.lap = this.time
    if (strict) {
      this.stuck = this.v < 3 ? this.stuck + DT : 0
      if (this.grass || this.stuck > 1.5 || this.gone < -6) this.out = true
    }
  }

  /** Back on the road, facing the right way. */
  rescue() {
    const t = this.track
    const i = this.idx
    this.x = t.xs[i]
    this.z = t.zs[i]
    this.a = Math.atan2(t.dz[i], t.dx[i])
    this.v = 0
  }
}

/* ---------- the network: 8 inputs, 8 hidden, 2 outputs ---------- */

export const EYES = [-1.35, -0.8, -0.38, 0, 0.38, 0.8, 1.35]
export const IN = EYES.length + 1
export const HID = 8
export const OUT = 2
export const GENES = (IN + 1) * HID + (HID + 1) * OUT
const SIGHT = 60

export class Brain {
  readonly seen = new Float32Array(IN)
  readonly mid = new Float32Array(HID)
  readonly act = new Float32Array(OUT)
  constructor(readonly w: Float32Array) {}

  /** Seven distances to the edge of the road and the current speed. Nothing else. */
  look(c: Car, t: Track) {
    for (let k = 0; k < EYES.length; k++) {
      const dx = Math.cos(c.a + EYES[k])
      const dz = Math.sin(c.a + EYES[k])
      let far = 0
      while (far < SIGHT) {
        const gap = HALF - t.reach(c.x + dx * far, c.z + dz * far)
        if (gap <= 0.05) break
        far += Math.max(gap, 0.5)
      }
      this.seen[k] = Math.min(far, SIGHT) / SIGHT
    }
    this.seen[IN - 1] = c.v / TOP
  }

  think() {
    const { w, seen, mid, act } = this
    let p = 0
    for (let h = 0; h < HID; h++) {
      let s = w[p++]
      for (let i = 0; i < IN; i++) s += w[p++] * seen[i]
      mid[h] = Math.tanh(s)
    }
    for (let o = 0; o < OUT; o++) {
      let s = w[p++]
      for (let h = 0; h < HID; h++) s += w[p++] * mid[h]
      act[o] = Math.tanh(s)
    }
  }
}

/* ---------- learning: keep the best drivers, copy them with small mistakes ---------- */

export const CROWD = 40
/** Seconds before a run is called off: enough to crawl round at 18 metres a second. */
const limit = (t: Track) => Math.max(45, (t.n * 2) / 18)

const normal = (r: Rand) => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r())

export interface Score {
  gen: number
  /** Share of a lap the best driver managed, up to 1. */
  best: number
  lap: number
  finished: number
}

export class School {
  gen = 1
  cars: Car[] = []
  brains: Brain[]
  history: Score[] = []
  champion: Float32Array | null = null
  private tick = 0
  private record = 0
  private flat = 0

  constructor(public track: Track, private r: Rand) {
    this.brains = Array.from({ length: CROWD }, () => new Brain(Float32Array.from({ length: GENES }, () => normal(r) * 0.9)))
    this.line()
  }

  private line() {
    this.cars = this.brains.map(() => new Car(this.track))
    this.tick = 0
  }

  /** New road, same brains. */
  move(track: Track) {
    this.track = track
    this.record = 0
    this.flat = 0
    this.line()
  }

  /** One 60th of a second for everyone. Returns the score when a generation ends. */
  step(): Score | null {
    let alive = 0
    const see = this.tick++ % 3 === 0
    for (let i = 0; i < CROWD; i++) {
      const c = this.cars[i]
      if (c.out || c.lap) continue
      const b = this.brains[i]
      if (see) {
        b.look(c, this.track)
        b.think()
      }
      c.step(b.act[0], b.act[1], true)
      alive++
    }
    return alive && this.tick < limit(this.track) / DT ? null : this.breed()
  }

  private worth(c: Car) {
    const part = Math.max(0, c.gone) / this.track.n
    if (c.lap) return 2 + 40 / c.lap
    return part + (Math.max(0, c.gone) * 2) / Math.max(c.time, 3) / 400
  }

  private breed(): Score {
    const { r } = this
    const rank = this.cars.map((c, i) => ({ c, w: this.brains[i].w, f: this.worth(c) })).sort((a, b) => b.f - a.f)
    const top = rank[0].c
    const score = {
      gen: this.gen,
      best: Math.min(1, Math.max(0, top.gone) / this.track.n),
      lap: top.lap,
      finished: rank.filter((k) => k.c.lap).length,
    }
    this.history.push(score)
    this.champion = rank[0].w.slice()
    const pick = () => rank[Math.floor(r() ** 2.2 * 14)].w
    // a class that stops improving gets bolder mistakes and a few new faces
    const improved = rank[0].f > this.record * 1.01
    this.flat = improved ? 0 : this.flat + 1
    this.record = Math.max(this.record, rank[0].f)
    const bold = top.lap ? 1 : 1 + Math.min(this.flat, 6) * 0.35
    const fresh = !top.lap && this.flat > 2 ? 6 : 0
    const next = rank.slice(0, 4).map((k) => k.w.slice())
    while (next.length < 4 + fresh) next.push(rank[0].w.map((v) => v * 0.5 + normal(r) * 0.8))
    while (next.length < CROWD) {
      const a = pick()
      const b = pick()
      const mix = r() < 0.35
      const rate = r() < 0.2 ? 0.5 : 0.16
      next.push(a.map((v, i) => (mix && r() < 0.5 ? b[i] : v) + (r() < 0.25 ? normal(r) * rate * bold * 1.6 : 0)))
    }
    this.brains = next.map((w) => new Brain(w))
    this.gen++
    this.line()
    return score
  }
}
