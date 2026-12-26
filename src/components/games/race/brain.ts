import type { Rand } from '../shared/rand'
import { Car, DT, TOP } from './car'
import { HALF, STEP, type Track } from './track'

/* ---------- the network: 8 inputs, 8 hidden, 2 outputs ---------- */

export const EYES = [-1.3, -0.7, -0.25, 0, 0.25, 0.7, 1.3]
export const IN = EYES.length + 1
export const HID = 8
export const OUT = 2
export const GENES = (IN + 1) * HID + (HID + 1) * OUT
/** Metres it can see. */
export const SIGHT = 140

export class Brain {
  readonly seen = new Float32Array(IN)
  readonly mid = new Float32Array(HID)
  readonly act = new Float32Array(OUT)
  /** How well it has done so far, averaged over its runs. */
  score = 0
  runs = 0
  constructor(readonly w: Float32Array) {}

  /** Seven distances to the edge of the road and the current speed. Nothing else. `shift` moves where it thinks it is, in metres to the right. */
  look(c: Car, t: Track, shift = 0) {
    const [x, z] = [c.x - Math.sin(c.a) * shift, c.z + Math.cos(c.a) * shift]
    for (let k = 0; k < EYES.length; k++) {
      const dx = Math.cos(c.a + EYES[k])
      const dz = Math.sin(c.a + EYES[k])
      let far = 0
      while (far < SIGHT) {
        const gap = HALF - t.reach(x + dx * far, z + dz * far)
        if (gap <= 0.05) break
        far += Math.max(gap, 0.6)
      }
      this.seen[k] = Math.sqrt(Math.min(far, SIGHT) / SIGHT)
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

/** Grid boxes: eight metres apart, left and right in turn. Box 0 is at the front. */
export const box = (k: number): [number, number] => [-(6 + k * 8) / STEP, k % 2 ? 3 : -3]

const normal = (r: Rand) => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r())

/** Forty beginners. */
export const newborns = (r: Rand) => Array.from({ length: CROWD }, () => new Brain(Float32Array.from({ length: GENES }, () => normal(r) * 0.6)))

/** Getting further counts most. Being quick only settles ties, until you can finish a lap. */
export function worth(c: Car, t: Track) {
  const gone = Math.max(0, c.gone - c.start)
  if (c.lap) return 2 + (2 * t.length) / c.lap / TOP
  return gone / t.n + (0.03 * gone * STEP) / Math.max(c.time, 3) / TOP
}

/** The next class: the four best as they are, then copies with small mistakes. Some have two parents. `rank` runs from best to worst. */
export function offspring(rank: Brain[], r: Rand, bold = 1, fresh = 0) {
  const pick = () => rank[Math.floor(r() ** 2.2 * 14)].w
  const next = rank.slice(0, 4)
  while (next.length < 4 + fresh) next.push(new Brain(rank[0].w.map((v) => v * 0.5 + normal(r) * 0.8)))
  while (next.length < CROWD) {
    const a = pick()
    const b = pick()
    const mix = r() < 0.35
    const size = (r() < 0.2 ? 0.8 : 0.256) * bold
    next.push(new Brain(a.map((v, i) => (mix && r() < 0.5 ? b[i] : v) + (r() < 0.4 ? normal(r) * size : 0))))
  }
  return next
}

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
  /** The last class in order, best first. */
  ranking: Float32Array[] = []
  private tick = 0
  private record = 0
  private flat = 0
  /** When the first one got home. */
  private home = 0

  constructor(public track: Track, private r: Rand) {
    this.brains = newborns(r)
    this.line()
  }

  /** Everyone back to the grid, in a new order each time, so nobody can learn one start by heart. */
  private line() {
    const order = this.brains.map((_, i) => i)
    for (let i = order.length - 1; i > 0; i--) {
      const j = Math.floor(this.r() * (i + 1))
      ;[order[i], order[j]] = [order[j], order[i]]
    }
    this.cars = this.brains.map((_, i) => {
      const c = new Car(this.track)
      c.put(...box(order[i]))
      return c
    })
    this.tick = this.home = 0
  }

  /** New road, same brains. */
  move(track: Track) {
    this.track = track
    this.record = 0
    this.flat = 0
    for (const b of this.brains) b.score = b.runs = 0
    this.line()
  }

  /** One 60th of a second for everyone. Returns the score when a generation ends. */
  step(): Score | null {
    let alive = 0
    const see = this.tick++ % 3 === 0
    const time = this.tick * DT
    // no point waiting for someone who is crawling, or long after the winner is home
    const least = time > 9 ? (time - 5) * 15 : -99
    for (let i = 0; i < CROWD; i++) {
      const c = this.cars[i]
      if (c.out || c.lap) continue
      const b = this.brains[i]
      if (see) {
        b.look(c, this.track)
        b.think()
      }
      c.step(b.act[0], b.act[1], true)
      if (c.lap && !this.home) this.home = time
      if ((c.gone - c.start) * STEP < least) c.out = true
      alive++
    }
    return alive && !(this.home && time > this.home * 1.15) ? null : this.breed()
  }

  private breed(): Score {
    this.brains.forEach((b, i) => {
      const f = worth(this.cars[i], this.track)
      b.score = b.runs++ ? (b.score + f) / 2 : f
    })
    const rank = [...this.brains].sort((a, b) => b.score - a.score)
    const laps = this.cars.filter((c) => c.lap).map((c) => c.lap)
    const far = Math.max(...this.cars.map((c) => c.gone - c.start))
    const score = { gen: this.gen, best: Math.min(1, Math.max(0, far) / this.track.n), lap: laps.length ? Math.min(...laps) : 0, finished: laps.length }
    this.history.push(score)
    // someone who has done well more than once goes ahead of a lucky newcomer
    const sure = rank.find((b) => b.runs > 1 && b.score > rank[0].score * 0.9)
    this.ranking = [...(sure ? [sure] : []), ...rank.filter((b) => b !== sure)].slice(0, 8).map((b) => b.w.slice())
    // a class that stops improving gets bolder mistakes and a few new faces
    this.flat = rank[0].score > this.record * 1.01 ? 0 : this.flat + 1
    this.record = Math.max(this.record, rank[0].score)
    this.brains = offspring(rank, this.r, laps.length ? 1 : 1 + Math.min(this.flat, 6) * 0.35, !laps.length && this.flat > 2 ? 6 : 0)
    this.gen++
    this.line()
    return score
  }
}
