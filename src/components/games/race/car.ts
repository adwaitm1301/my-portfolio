import { clamp } from '../shared/rand'
import { HALF, STEP, type Ground, type Track } from './track'

export const DT = 1 / 60
/** Metres a second at the end of a very long straight: about 320 km/h. */
export const TOP = 89
const G = 9.81

// everything below is per kilogram, for a car of about 800 kg with its driver
export const POWER = 930
export const DRAG = POWER / TOP ** 3
/** Downforce for each (metre a second) squared. At 200 km/h it already weighs more than the car. */
const WING = 0.0034
const TYRE = 1.75
/** How hard clean, dry tyres can push in any direction at a speed. `dip` is the shape of the hill, `air` what is left of the downforce. */
export const grip = (v: number, dip = 0, air = 1) => TYRE * Math.max(3, G + WING * air * v * v + clamp(dip * v * v, -5, 7))

/** Bots in training may put a wheel on the kerb, no more. */
const EDGE = HALF + 0.2

/** Top speed of each gear, for the dash, the sound and nothing else. */
const GEARS = [16, 25, 34, 44, 55, 66, 78, 95]

const HOLD: Record<Ground, number> = { road: 1, kerb: 0.94, tarmac: 0.86, grass: 0.42, gravel: 0.46 }
const SINK: Record<Ground, number> = { road: 0, kerb: 0, tarmac: 0.5, grass: 5, gravel: 13 }

/** The same car for bots and for visitors: tyres that only hold so much, and wings that press harder the faster it goes. */
export class Car {
  x = 0
  z = 0
  a = 0
  /** Speed the way the nose points, and sideways. Positive is to the right. */
  v = 0
  slip = 0
  /** How fast it is turning round, in radians a second. */
  spin = 0
  steer = 0
  /** How fast full lock would turn it right now. */
  lock = 0
  pedal = 0
  gear = 1
  /** From 0, idling, to 1, on the limiter. */
  revs = 0
  /** Nearest centre-line point, and metres to its right. */
  i = 0
  o = 0
  ground: Ground = 'road'
  /** Centre-line points passed since the start, so one lap is `track.n`. */
  gone = 0
  time = 0
  lap = 0
  out = false
  /** Seconds left of being shaken after a hit. */
  dazed = 0
  /** 0 in clean air, 1 tucked in right behind another car. */
  tow = 0
  /** Rear wing flap open. */
  drs = false
  /** Where on the line it started, as a point count. Grid slots are below zero. */
  start = 0
  private idx = 0
  private stuck = 0
  private stood = 0

  constructor(private track: Track) {
    this.put(0, 0)
  }

  /** Stand still at any fraction of a point along the lap, `o` metres right of the middle, facing the right way. */
  put(at: number, o: number) {
    const p = this.track.spot(at, o)
    this.x = p.x
    this.z = p.z
    this.a = p.a
    this.v = this.slip = this.spin = this.steer = this.pedal = this.dazed = 0
    this.gone = Math.round(at)
    this.start = at
    this.idx = this.track.wrap(this.gone)
    this.find()
  }

  /** `strict` is how bots train: leave the road and your run is over. */
  step(turn: number, gas: number, strict: boolean) {
    if (this.out) return
    const t = this.track
    this.time += DT
    this.steer += clamp(clamp(turn, -1, 1) - this.steer, -DT * 6, DT * 6)
    this.pedal += clamp(clamp(gas, -1, 1) - this.pedal, -DT * 9, DT * 9)
    const { steer, pedal } = this
    let v = this.v

    // how hard the tyres can push in any direction, with the wings and the shape of the hill
    const air = 1 - 0.12 * this.tow - (this.drs ? 0.1 : 0)
    const hold = HOLD[this.ground] * grip(v, t.dip[this.i], air)
    const soft = 1 - 0.36 * Math.abs(steer)
    let push: number
    if (pedal >= 0) push = Math.min((pedal * POWER) / Math.max(v, 9), hold * 0.62 * soft)
    else push = pedal * hold * 0.96 * soft
    // what the pedals use up is not there for turning
    const left = Math.sqrt(hold * hold - push * push)

    const uphill = G * t.rise[this.i] * Math.cos(this.a - Math.atan2(t.dz[this.i], t.dx[this.i]))
    const thin = (1 - 0.3 * this.tow) * (this.drs ? 0.8 : 1)
    v += (push - DRAG * thin * v * Math.abs(v) - (v > 0.5 ? 0.25 + SINK[this.ground] * Math.min(1, v / 12) : 0) - 0.05 * Math.abs(v * this.spin) - (Math.abs(v) > 0.3 || pedal > 0 ? uphill : 0)) * DT
    // brakes stop the car; held on, they find reverse
    if (pedal < 0 && this.v >= 0 && v < 0) v = 0
    this.stood = !strict && pedal < -0.5 && v <= 0.01 ? this.stood + DT : 0
    if (this.stood > 0.35 || (this.v < 0 && pedal < 0)) v = Math.max(-7, Math.min(this.v, 0) - 5 * DT)
    v = Math.min(v, 100)

    // full lock asks for a touch more than there is, so going in too fast runs wide
    this.lock = Math.min(Math.abs(v) / 6.2, (1.05 * left) / Math.max(Math.abs(v), 1))
    const want = steer * this.lock * Math.sign(v || 1)
    this.dazed = Math.max(0, this.dazed - DT)
    this.spin += (want - this.spin) * Math.min(1, DT * (this.dazed ? 2.4 : 11))
    const da = this.spin * DT
    this.a += da
    // the car wants to carry on straight; the tyres bring it round, as far as they can
    const [c, s] = [Math.cos(da), Math.sin(da)]
    const ahead = v * c + this.slip * s
    let side = this.slip * c - v * s
    side -= clamp(side, -left * DT, left * DT)
    this.v = ahead
    this.slip = side
    const [ca, sa] = [Math.cos(this.a), Math.sin(this.a)]
    this.x += (ca * ahead - sa * side) * DT
    this.z += (sa * ahead + ca * side) * DT

    this.find()
    this.shift()
    if (!this.lap && this.gone - this.start >= t.n) this.lap = this.time
    if (strict) {
      this.stuck = this.v < 3 ? this.stuck + DT : 0
      if (Math.abs(this.o) > EDGE || this.stuck > 1.5 || this.gone < this.start - 6) this.out = true
    }
  }

  /** Where on the lap it is, and what is under it. */
  find() {
    const t = this.track
    const i = t.at(this.x, this.z)
    this.i = i
    this.o = (this.x - t.xs[i]) * -t.dz[i] + (this.z - t.zs[i]) * t.dx[i]
    let d = i - this.idx
    if (d > t.n / 2) d -= t.n
    if (d < -t.n / 2) d += t.n
    // cutting across the infield does not count as progress
    if (Math.abs(d) < 12) {
      this.gone += d
      this.idx = i
    }
    this.ground = t.under(i, this.o)
  }

  /** Points round the lap with the bit in between, so gaps can be measured in metres. */
  get far() {
    const t = this.track
    const i = this.idx
    return this.gone + clamp(((this.x - t.xs[i]) * t.dx[i] + (this.z - t.zs[i]) * t.dz[i]) / STEP, -0.5, 0.5)
  }

  private shift() {
    const v = Math.abs(this.v)
    while (this.gear < 8 && v > GEARS[this.gear - 1]) this.gear++
    while (this.gear > 1 && v < GEARS[this.gear - 2] * 0.86) this.gear--
    const r = v / GEARS[this.gear - 1]
    this.revs += (clamp(r, this.pedal > 0 ? 0.32 : 0.16, 1) - this.revs) * 0.35
  }

  /** Back on the road where it left, facing the right way. */
  rescue() {
    const { time, lap, gone, start } = this
    this.put(gone, 0)
    Object.assign(this, { time, lap, gone, start })
  }
}
