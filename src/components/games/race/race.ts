import { clamp, type Rand } from '../shared/rand'
import { Brain, box } from './brain'
import { Car, DT } from './car'
import { lane, pilot, steer, type Line } from './line'
import { settle, type Hit } from './solid'
import { HALF, KERB, STEP, type Track } from './track'

/** Someone on the grid. No weights means a person is driving. */
export interface Entry {
  name: string
  /** How many generations of practice it has had. */
  gen: number
  w: Float32Array | null
}

/** Middles of two cars side by side never get closer than this, if the bots can help it. */
const APART = 2.4
/** As far from the middle of the road as a bot will put its car on purpose. */
const EDGE = HALF - 1.2
/** Bumper to bumper, in metres between the middles. */
const LENGTH = 5.3

export type Phase = 'grid' | 'lights' | 'race'

export class Racer {
  readonly car: Car
  readonly brain: Brain | null
  /** 1 is the lead. */
  place = 0
  /** Laps completed, and how long each took. */
  done = 0
  laps: number[] = []
  best = 0
  lapAt = 0
  /** Three parts of the current lap: which one it is in, the times so far, and how good they were: 1 yellow, 2 green, 3 purple. */
  sector = 0
  sectorAt = 0
  splits = [0, 0, 0]
  tints = [0, 0, 0]
  bests = [0, 0, 0]
  /** Race time when it took the flag. 0 while it is still racing. */
  finish = 0
  penalty = 0
  warnings = 0
  /** Seconds behind the leader and behind the car in front. */
  gap = 0
  ahead = 0
  /** Allowed to open the wing in this stretch. */
  ready = false
  /** Where this driver likes to be on the road when it is alone, how fast it goes there, and its lap time. */
  habit: Float32Array
  pace: Float32Array
  solo = 0
  /** Seconds left of holding a lane because someone is close, and the strip of road it has to itself. */
  close = 0
  lo = -EDGE
  hi = EDGE
  /** Do not go faster than this. */
  cap = 200
  /** Which side it has decided to pass on, whom, and for how long it stands by that. */
  side = 0
  of: Racer | null = null
  until = 0
  /** Off the road or facing the wrong way, so plain rules bring it back. */
  lost = false
  still = 0
  back = 0
  /** Seconds since it last got further round the lap than ever before. */
  idle = 0
  most: number
  react = 0
  offroad = false
  /** When it was last hit. */
  hitAt = -9
  /** Where it was one step ago, so drawing can slide between the two. */
  px = 0
  pz = 0
  pa = 0
  /** Race time at every point it has passed. */
  marks: Float32Array

  constructor(readonly entry: Entry, readonly id: number, t: Track, line: Line, laps: number) {
    this.car = new Car(t)
    this.brain = entry.w && new Brain(entry.w)
    this.habit = line.o
    this.pace = line.v
    this.marks = new Float32Array(t.n * (laps + 1) + MARK * 2)
    this.most = -99
  }

  get you() {
    return !this.brain
  }
}
const MARK = 64

/** Straights long enough to open the wing on, as points of the lap: the two best ones. */
export function zones(t: Track, line: Line): [number, number][] {
  const { v } = line
  const fast = (i: number) => v[t.wrap(i)] > 52 && v[t.wrap(i + 2)] >= v[t.wrap(i)] - 0.1 && Math.abs(t.bend[t.wrap(i)]) < 0.13
  const out: [number, number][] = []
  let from = 0
  while (from < t.n && fast(from)) from++
  for (let i = from, begin = -1; i <= from + t.n; i++) {
    if (fast(i) && begin < 0) begin = i
    else if (!fast(i) && begin >= 0) {
      if (i - begin > 26) out.push([begin + 2, i])
      begin = -1
    }
  }
  return out.sort((a, b) => b[1] - b[0] - (a[1] - a[0])).slice(0, 2)
}

/** A whole Grand Prix without a picture: lights, laps, overtaking, contact, flags and the final order. */
export class Race {
  phase: Phase = 'grid'
  /** Red lamps lit, 0 to 5. */
  lamps = 0
  /** Seconds since the lights went out. */
  time = 0
  /** Every racer, in the order they are running. */
  order: Racer[]
  readonly racers: Racer[]
  readonly you: Racer | null
  readonly zones: [number, number][]
  /** Best time so far for each part of the lap, and for a whole lap. */
  readonly record = { sectors: [0, 0, 0], lap: 0, by: null as Racer | null }
  /** Contact since the last time someone looked. Whoever draws the race empties this. */
  hits: Hit[] = []
  /** The leader has finished: everyone else stops at the line too. */
  flag = false
  /** Seconds between the lights and your foot, and whether the wheels spun. */
  reaction = 0
  spun = 0
  private clock = 0
  private hold: number
  private tick = 0
  private was: { axis: number }[] = []
  private cars: Car[]

  constructor(readonly track: Track, readonly line: Line, entries: Entry[], readonly laps: number, private r: Rand, private fast = false) {
    this.racers = entries.map((e, i) => new Racer(e, i, track, line, laps))
    this.cars = this.racers.map((r) => r.car)
    this.order = [...this.racers]
    this.you = this.racers.find((r) => r.you) ?? null
    this.zones = zones(track, line)
    this.hold = 0.5 + r() * 1.9
    this.racers.forEach((q, i) => {
      q.car.put(...box(i))
      q.place = i + 1
      q.most = q.car.far
      q.react = 0.16 + r() * 0.2
      this.remember(q)
    })
    for (let i = 0; i < entries.length; i++) for (let j = i + 1; j < entries.length; j++) this.was.push({ axis: -1 })
    if (fast) this.phase = 'race'
  }

  private remember(q: Racer) {
    q.px = q.car.x
    q.pz = q.car.z
    q.pa = q.car.a
  }

  /** One 60th of a second. `turn` and `gas` are yours. */
  step(turn: number, gas: number) {
    for (const q of this.racers) this.remember(q)
    this.clock += DT
    if (this.phase !== 'race') {
      const lit = Math.floor((this.clock - 2.4) / 0.9)
      this.lamps = clamp(lit, 0, 5)
      if (lit >= 0) this.phase = 'lights'
      const you = this.you
      // the engine sings on the grid, but the clutch stays in
      if (you) you.car.revs += ((gas > 0 ? 0.86 : 0.16) - you.car.revs) * 0.12
      if (this.clock > 2.4 + 5 * 0.9 + this.hold) {
        this.phase = 'race'
        this.lamps = 0
        // foot down too early: the wheels spin
        if (gas > 0.5) this.spun = 0.8
      }
      return
    }
    this.time += DT
    const you = this.you
    if (you && !this.reaction && gas > 0.5) this.reaction = this.time
    this.spun = Math.max(0, this.spun - DT)
    this.air()
    for (const q of this.racers) {
      let [a, b] = q.you && !q.finish ? [turn, gas] : this.drive(q)
      if (q.you && this.spun) b = Math.min(b, 0.35)
      if (!this.fast && !q.you && this.time < q.react) [a, b] = [0, 0]
      q.car.step(a, b, false)
    }
    const from = this.hits.length
    settle(this.cars, this.track, this.was, this.hits)
    for (const h of this.hits.slice(from)) for (const q of this.racers) if (h.force > 2 && (q.car === h.a || q.car === h.b)) q.hitAt = this.time
    if (this.hits.length > 60) this.hits.splice(0, this.hits.length - 60)
    for (const q of this.racers) this.count(q)
    if (this.tick % 6 === 0) this.rank()
    this.tick++
  }

  /** Metres from one car to another along the road, by the short way round. Positive is ahead. */
  between(a: Racer, b: Racer) {
    const { length } = this.track
    let d = ((b.car.far - a.car.far) * STEP) % length
    if (d > length / 2) d -= length
    if (d < -length / 2) d += length
    return d
  }

  /** Slipstream, and who may open the wing. */
  private air() {
    const t = this.track
    for (const q of this.racers) {
      const c = q.car
      let tow = 0
      for (const p of this.racers) {
        if (p === q) continue
        const d = this.between(q, p)
        if (d > 2 && d < 46) tow = Math.max(tow, clamp(1.15 - d / 42, 0, 1) * clamp(1.5 - Math.abs(p.car.o - c.o) / 1.8, 0, 1) * clamp(p.car.v / 40, 0, 1))
      }
      c.tow += (tow - c.tow) * DT * 3
      const zone = this.zones.find(([a, b]) => t.wrap(c.i - a) < b - a)
      // within a second of the car in front as the straight begins, once the first lap is done
      if (!zone || q.finish) q.ready = false
      else if (t.wrap(c.i - zone[0]) < 4 && c.v > 20) q.ready = q.place > 1 && q.ahead > 0 && q.ahead < 1 && this.order[0].car.gone > t.n * (this.laps > 1 ? 1 : 0.4)
      c.drs = q.ready && c.pedal > 0.1 && Math.abs(c.steer) < 0.7
    }
  }

  /** What a bot does: its network drives. With another car close by it holds a lane instead, and leaves room. */
  private drive(q: Racer): [number, number] {
    const c = q.car
    const t = this.track
    const see = (this.tick + q.id) % 3 === 0
    if (see) this.plan(q)
    q.close -= DT
    let turn: number
    let gas: number
    if (q.lost) [turn, gas] = pilot(c, t, this.line, 0.6)
    else if (q.finish || !q.brain || q.close > 0) {
      const ahead = (6 + c.v * 0.3) / STEP
      const j = t.wrap(c.i + Math.round(ahead))
      const wish = q.finish ? 4.4 : q.habit[j]
      const free = clamp(wish, q.lo, q.hi)
      // changing lanes takes time
      const far = (1.6 + c.v * 0.05) * ((ahead * STEP) / Math.max(c.v, 6))
      const o = clamp(free, c.o - far, c.o + far)
      const soon = t.wrap(c.i + 1 + Math.round((c.v * 0.12) / STEP))
      const held = Math.abs(free - wish) > 0.4 || Math.abs(c.o - q.habit[c.i]) > 1.2
      const limit = Math.min(lane(this.line, soon, c.o), lane(this.line, soon, o)) * Math.min(1, (this.line.lap / (q.solo || this.line.lap)) * 1.06)
      ;[turn, gas] = steer(c, t, ahead, o, q.finish ? limit * 0.55 : held ? limit : Math.max(limit, Math.min(q.pace[c.i], q.pace[soon])))
    } else {
      if (see) {
        q.brain.look(c, t)
        q.brain.think()
      }
      turn = q.brain.act[0]
      gas = q.brain.act[1]
    }
    if (c.v > q.cap) gas = Math.min(gas, -clamp((c.v - q.cap) * 0.4, 0.05, 1))
    else if (c.v > q.cap - 1) gas = Math.min(gas, 0.25)

    // nose against a wall or another car: back up and turn round
    q.still = Math.abs(c.v) < 1.2 && gas > 0 && this.time > 2 ? q.still + DT : 0
    if (q.still > 1) {
      q.back = 1.5
      q.still = 0
      q.lost = true
    }
    if (q.back > 0) {
      q.back -= DT
      const way = Math.atan2(t.dz[c.i], t.dx[c.i]) - c.a
      return [Math.sin(way) > 0 ? -1 : 1, -1]
    }
    return [turn, gas]
  }

  /** Look at the cars around, pick a side, and work out how fast is safe. */
  private plan(q: Racer) {
    const c = q.car
    const t = this.track
    const lean = (e: Car) => e.a - Math.atan2(t.dz[e.i], t.dx[e.i])
    const way = Math.cos(lean(c))
    if (Math.abs(c.o) > HALF + 0.8 || way < 0.6) q.lost = true
    else if (q.lost && Math.abs(c.o) < HALF - 0.8 && way > 0.94 && c.v > 8) q.lost = false
    let [lo, hi] = [-EDGE, EDGE]
    const wish = q.finish ? 4.4 : q.habit[t.wrap(c.i + Math.round((c.v * 0.5) / STEP) + 1)]
    const drift = c.v * Math.sin(lean(c)) + c.slip * way
    q.cap = 200
    if (this.time > q.until) q.of = null
    for (const p of this.racers) {
      if (p === q) continue
      const d = this.between(q, p)
      if (d < -11 || d > 80) continue
      const e = p.car
      const turned = lean(e)
      const theirs = e.v * Math.cos(turned)
      const off = e.o - c.o
      const closing = c.v - theirs
      // where it will be in a moment, and a car that is sideways takes up more of the road
      const drifts = e.v * Math.sin(turned) + e.slip * Math.cos(turned)
      const near = off > 0 ? Math.min(e.o, e.o + drifts * 0.4) : Math.max(e.o, e.o + drifts * 0.4)
      const wide = APART + 1.7 * Math.abs(Math.sin(turned))
      if (Math.abs(d) < 10) q.close = 0.5
      const beside = Math.abs(off) > 1.75
      if (Math.abs(d) < LENGTH + 1.6 && beside) {
        if (off > 0) hi = Math.min(hi, near - wide)
        else lo = Math.max(lo, near + wide)
        // about to touch, and its nose is in front: lift
        const room = Math.abs(off) - 2.05 - Math.max(0, off > 0 ? drift - drifts : drifts - drift) * 0.45
        if (d > 0.5 && room < 0) q.cap = Math.min(q.cap, Math.max(5, theirs - 2))
        continue
      }
      if (d <= 0) continue
      if (d < 9 + Math.max(0, closing) * 1.7 && (closing > 0.4 || q.of === p)) {
        // in the way: go round on the side with more road, or the inside of the next corner
        if (q.of !== p) {
          const bend = t.bend[t.wrap(e.i + Math.round((c.v * 1.1) / STEP))]
          const right = EDGE - e.o
          const left = e.o + EDGE
          q.of = p
          q.side = right + bend * 14 + clamp(-off, -1.5, 1.5) > left - bend * 14 + clamp(off, -1.5, 1.5) ? 1 : -1
          if (right < wide) q.side = -1
          if (left < wide) q.side = 1
        }
        q.until = this.time + 0.9
        q.close = 0.5
        if (q.side > 0) lo = Math.max(lo, e.o + wide)
        else hi = Math.min(hi, e.o - wide)
      }
      // until there is daylight beside it, never arrive faster than the brakes can undo
      if (Math.abs(off) < 2.2 || Math.abs(clamp(wish, lo, hi) - e.o) < 2.1) {
        const free = d - LENGTH - 0.7 - c.v * 0.035
        q.cap = Math.min(q.cap, free > 0 ? Math.sqrt(Math.max(0, theirs) ** 2 + 2 * 13 * free) : Math.max(0, theirs - 1.5 + free * 0.5))
      }
    }
    if (lo > hi) {
      // boxed in: stay between them and give way
      lo = hi = clamp((lo + hi) / 2, -EDGE, EDGE)
      q.cap = Math.min(q.cap, Math.max(4, c.v - 2))
    }
    q.lo = clamp(lo, -EDGE, EDGE)
    q.hi = clamp(hi, -EDGE, EDGE)
  }

  /** Put a car that is stuck back on the road, where nobody else is. */
  rescue(q: Racer) {
    const c = q.car
    const { time, lap, start } = c
    let at = Math.round(q.most)
    const o = q.habit[this.track.wrap(at)] * 0.5
    const free = () => this.racers.every((p) => p === q || Math.hypot(p.car.x - spot.x, p.car.z - spot.z) > 7.5)
    let spot = this.track.spot(at, o)
    for (let k = 0; k < 60 && !free(); k++) spot = this.track.spot(--at, o)
    c.put(at, o)
    Object.assign(c, { time, lap, start })
    q.lost = false
    q.still = q.back = q.idle = 0
    q.hitAt = this.time
    this.remember(q)
  }

  /** Laps, thirds of a lap, track limits and the flag. */
  private count(q: Racer) {
    const c = q.car
    const t = this.track
    const far = c.far
    if (far > q.most) {
      // the exact moment it passed each point, between this step and the last
      const pace = Math.max(1e-3, far - q.most)
      for (let k = Math.floor(q.most) + 1; k <= far; k++) if (k + MARK >= 0 && k + MARK < q.marks.length) q.marks[k + MARK] = this.time - (DT * (far - k)) / pace
      const next = q.done * t.n + Math.round((t.n * (q.sector + 1)) / 3)
      if (far >= next && !q.finish) this.pass(q, this.time - (DT * (far - next)) / pace)
      if (far - q.most > 0.02) q.idle = 0
      q.most = far
    }
    q.idle += DT
    if (!q.you && q.idle > 9) this.rescue(q)

    // all four wheels over the line, at speed, and nobody pushed you: that is a warning
    const off = Math.abs(c.o) > HALF + KERB + 0.9
    if (off && !q.offroad && !q.finish && c.v > 24 && this.time - q.hitAt > 2.5) {
      q.warnings++
      if (q.warnings > 3) q.penalty += 5
    }
    if (off) q.offroad = true
    else if (Math.abs(c.o) < HALF) q.offroad = false
  }

  private pass(q: Racer, at: number) {
    const k = q.sector
    const took = at - q.sectorAt
    const all = this.record.sectors
    if (!k) q.splits = [0, 0, 0]
    if (!k) q.tints = [0, 0, 0]
    q.splits[k] = took
    q.tints[k] = !all[k] || took < all[k] ? 3 : !q.bests[k] || took < q.bests[k] ? 2 : 1
    if (!all[k] || took < all[k]) all[k] = took
    if (!q.bests[k] || took < q.bests[k]) q.bests[k] = took
    q.sectorAt = at
    q.sector = (k + 1) % 3
    if (k < 2) return
    const lap = at - q.lapAt
    q.laps.push(lap)
    q.lapAt = at
    q.done++
    if (!q.best || lap < q.best) q.best = lap
    if (!this.record.lap || lap < this.record.lap) {
      this.record.lap = lap
      this.record.by = q
    }
    if (q.done >= this.laps || this.flag) {
      q.finish = at
      this.flag = true
    }
  }

  private rank() {
    const { order } = this
    const end = (q: Racer) => q.finish + q.penalty
    order.sort((a, b) => {
      if (a.finish && b.finish) return b.done - a.done || end(a) - end(b)
      if (a.finish || b.finish) return a.finish ? -1 : 1
      return b.car.far - a.car.far
    })
    order.forEach((q, i) => {
      q.place = i + 1
      q.gap = i ? this.behind(q, order[0]) : 0
      q.ahead = i ? this.behind(q, order[i - 1]) : 0
    })
  }

  /** Seconds since `p` was where `q` is now. */
  behind(q: Racer, p: Racer) {
    if (q.finish && p.finish) return q.finish + q.penalty - p.finish - p.penalty
    const k = clamp(Math.floor(q.car.gone) + MARK, 0, q.marks.length - 1)
    const at = p.marks[k]
    return at ? Math.max(0, (q.finish || this.time) - at) : Math.max(0, ((p.car.far - q.car.far) * STEP) / Math.max(20, q.car.v))
  }

  /** Everybody has taken the flag. */
  get over() {
    return this.racers.every((q) => q.finish)
  }
}

/** What a driver is like when nobody is in the way. */
export interface Form {
  entry: Entry
  habit: Float32Array
  pace: Float32Array
  lap: number
}

/** One driver does two laps alone. The second is its qualifying lap, and shows where on the road it likes to be. Pauses now and then, so a page can draw in between. */
export function* rehearse(track: Track, line: Line, entry: Entry, r: Rand): Generator<void, Form> {
  const race = new Race(track, line, [entry], 2, r, true)
  const q = race.racers[0]
  const habit = Float32Array.from(line.o)
  const pace = Float32Array.from(line.v)
  const cap = 60 * (line.lap * 4 + 40)
  for (let k = 0; k < cap && !q.finish; k++) {
    race.step(0, 0)
    if (q.done === 1 && !q.lost) {
      habit[q.car.i] = clamp(q.car.o, -EDGE, EDGE)
      pace[q.car.i] = q.car.v
    }
    if (k % 120 === 119) yield
  }
  return { entry, habit, pace, lap: q.laps[1] ?? line.lap * 3 }
}

export function practice(track: Track, line: Line, entry: Entry, r: Rand) {
  const go = rehearse(track, line, entry, r)
  for (;;) {
    const n = go.next()
    if (n.done) return n.value
  }
}
