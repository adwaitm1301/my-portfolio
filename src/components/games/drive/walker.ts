import type { Wheel } from '../shared/kit'
import * as C from './city'
import * as L from './land'
import { LAD, type Crowd, type Person } from './crowd'
import { under, WALL } from './ground'

/* The driver out of the cab: one more body in the crowd, steered by the player. */

const [WALK, RUN, BACK, TURN] = [3.2, 6.4, 1.8, 2.8]

export class OnFoot {
  private p: Person
  out = false
  /** Being carried by something else, so walking does nothing here. */
  held = false

  constructor(
    private crowd: Crowd,
    private wheel: Wheel,
    /** Would stepping from the first spot to the second walk into something that moves? */
    private blocked: (x: number, z: number, nx: number, nz: number) => boolean,
  ) {
    this.p = crowd.keeper(0, 0, 0, 'stand', LAD)
    crowd.borrow(this.p)
    this.p.mode = 'away'
    this.p.self = true
    crowd.scripts.push((dt) => this.step(dt))
  }

  get body() {
    return this.p
  }
  get x() {
    return this.p.x
  }
  get z() {
    return this.p.z
  }
  get a() {
    return this.p.a
  }
  get y() {
    return this.p.y
  }
  /** Where to draw, part way between the last two steps. */
  at(mix: number) {
    const { p } = this
    return { x: p.was.x + (p.x - p.was.x) * mix, z: p.was.z + (p.z - p.was.z) * mix, a: p.was.a + Math.atan2(Math.sin(p.a - p.was.a), Math.cos(p.a - p.was.a)) * mix }
  }

  /** Climb down beside the cab, driver's side first. False if there is no room on any side. */
  leave(cab: { x: number; z: number; a: number }) {
    const [c, s] = [Math.cos(cab.a), Math.sin(cab.a)]
    for (const [on, side] of [[0, 1.7], [0, -1.7], [-3, 0], [3, 0], [1.4, 2.1], [-1.4, -2.1]]) {
      const [x, z] = [cab.x + c * on - s * side, cab.z + s * on + c * side]
      if (!this.clear(x, z)) continue
      Object.assign(this.p, { x, z, a: cab.a, y: 0.1, mode: 'cue', act: 'stand', v: 0 })
      Object.assign(this.p.was, { x, z, a: cab.a, y: 0.1 })
      this.out = true
      return true
    }
    return false
  }

  /** Stand at the clear spot nearest to here. */
  put(x: number, z: number, a: number) {
    let at = { x, z }
    for (let r = 0; r < 14; r += 0.5) {
      const n = r ? 12 : 1
      const i = Array.from({ length: n }, (_, k) => (k / n) * Math.PI * 2).findIndex((t) => this.clear(x + Math.cos(t) * r, z + Math.sin(t) * r))
      if (i < 0) continue
      at = { x: x + Math.cos((i / n) * Math.PI * 2) * r, z: z + Math.sin((i / n) * Math.PI * 2) * r }
      break
    }
    Object.assign(this.p, { ...at, a, y: 0.1, mode: 'cue', act: 'stand', v: 0 })
    Object.assign(this.p.was, { ...at, a, y: 0.1 })
    this.out = true
    this.held = false
  }

  enter() {
    this.p.mode = 'away'
    this.out = false
  }

  private clear(x: number, z: number) {
    // nobody strolls across the lines
    if (z < C.NORTH + 0.8) return L.walkable(x, z)
    const { FENCE, TRACKS, HEAD, FOOT } = C.STATION_YARD
    if (x > FENCE && (x > TRACKS[0] - 2.2 || z < HEAD + 0.6 || z > FOOT)) return false
    return under(x, z) !== WALL
  }

  private step(dt: number) {
    if (!this.out || this.held) return
    const { p } = this
    const { turn, gas, hand } = this.wheel
    p.a += turn * TURN * dt
    const speed = gas > 0 ? (hand ? RUN : WALK) : gas < 0 ? -BACK : 0
    p.act = !speed ? 'stand' : speed > WALK ? 'trot' : 'walk'
    if (!speed) return
    const [dx, dz] = [Math.cos(p.a) * speed * dt, Math.sin(p.a) * speed * dt]
    // one way at a time, so that a wall is slid along and not stuck to
    this.go(p.x + dx, p.z)
    this.go(p.x, p.z + dz)
  }

  private go(x: number, z: number) {
    const { p } = this
    if (this.clear(x, z) && !this.blocked(p.x, p.z, x, z)) Object.assign(p, { x, z })
  }
}
