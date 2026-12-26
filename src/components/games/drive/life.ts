import * as C from './city'
import { AUNTY, BATTER, COP, LAD, MAN, STUDENT, type Crowd, type Person } from './crowd'
import type { Act } from './acts'
import { find, LANES, type Spot } from './lanes'
import { clamp, rng } from '../shared/rand'
import { touch, type Body, type Traffic } from './traffic'

/* What else goes on in town: a match on the maidan, pigeons wherever there is grain, and cows wherever they like. */

const { atan2, cos, hypot, PI, sin } = Math
const wrap = (a: number) => atan2(sin(a), cos(a))

/* ---------- cricket ---------- */

const MID = 72.5
const [NORTH_END, SOUTH_END] = [61, 75]
/** Striker, the other batter, bowler, keeper, umpire, then the field. */
const PLACES: [number, number, number, Act, number][] = [
  [72.05, 62.1, 0.35, 'bat', BATTER],
  [74.5, 74.1, -PI / 2, 'stand', BATTER],
  [73.35, 84.2, -PI / 2, 'stand', LAD],
  [72.5, 58.1, PI / 2, 'crouch', LAD],
  [71.7, 78.2, -PI / 2, 'stand', COP],
  [64.2, 57.5, 0, 'crouch', STUDENT],
  [80.8, 56.8, 0, 'stand', MAN],
  [63.4, 73.5, 0, 'stand', LAD],
  [81.6, 71.5, 0, 'crouch', STUDENT],
  [67.2, 82.6, 0, 'stand', MAN],
  [79.2, 81.4, 0, 'stand', LAD],
]
type Phase = 'off' | 'set' | 'run' | 'bowl' | 'fly' | 'hit' | 'throw' | 'cheer'

export class Match {
  readonly ball = { x: 0, y: -9, z: 0, vx: 0, vy: 0, vz: 0 }
  private men: Person[]
  private phase: Phase = 'off'
  private t = 0
  private leg = 0
  private luck = 0
  private chaser: Person | null = null
  private to: Person | null = null
  private runs = 0
  private r = rng(77)

  constructor(private crowd: Crowd) {
    this.men = PLACES.map(([x, z, a, act, body], i) => crowd.keeper(x, z, i > 4 ? atan2(62 - z, MID - x) : a, act, body))
  }

  private turn(p: Phase) {
    this.phase = p
    this.t = 0
  }

  step(dt: number) {
    const { men, ball, crowd } = this
    const near = hypot(crowd.eye.x - MID, crowd.eye.z - 68) < 150
    if (this.phase === 'off') {
      ball.y = -9
      if (!near || men.some((p) => p.mode !== 'rest')) return
      for (const p of men) crowd.borrow(p)
      this.turn('set')
    }
    // a taxi on the pitch stops play
    if (!near || men.some((p) => p.mode !== 'cue')) {
      for (const p of men) if (p.mode === 'cue') crowd.resume(p)
      this.turn('off')
      return
    }
    this.t += dt
    const { t } = this
    const [striker, other, bowler, keeper] = men
    const run = (p: Person, x: number, z: number, v: number) => {
      const d = hypot(x - p.x, z - p.z)
      if (d < 0.2) {
        p.vx = p.vz = 0
        return true
      }
      crowd.go(p, x, z, Math.min(v, 0.35 + d * 3), dt, 9)
      crowd.face(p, atan2(p.vz, p.vx), dt, 11)
      p.act = 'walk'
      return false
    }
    const hold = (p: Person, a: number, act: Act) => {
      p.vx = p.vz = 0
      crowd.face(p, a, dt, 9)
      p.act = act
    }
    const home = (i: number, v: number) => {
      const [x, z, , act] = PLACES[i]
      if (!run(men[i], x, z, v)) return false
      hold(men[i], PLACES[i][2] || atan2(62 - z, MID - x), act)
      return true
    }
    // everybody watches the ball
    const watch = ball.y > 0 ? ball : bowler
    for (const p of men) {
      p.look = p === watch ? striker : watch
      p.stare = 0.5
    }
    const fly = () => {
      ball.vy -= 9.8 * dt
      ball.x += ball.vx * dt
      ball.y += ball.vy * dt
      ball.z += ball.vz * dt
    }
    /** Send the ball so that it lands somewhere in a given time. */
    const toss = (x: number, y: number, z: number, T: number) => {
      ball.vx = (x - ball.x) / T
      ball.vz = (z - ball.z) / T
      ball.vy = (y - ball.y) / T + 4.9 * T
      this.leg = T
    }

    switch (this.phase) {
      case 'set': {
        ball.y = -9
        let ready = true
        men.forEach((_, i) => void (ready = home(i, i === 2 ? 2.3 : i < 2 ? 1.5 : 1.8) && ready))
        if ((ready && t > 1.4) || t > 14) this.turn('run')
        break
      }
      case 'run':
        hold(striker, PLACES[0][2], 'bat')
        run(bowler, 73.35, 75.5, 6.4)
        if (bowler.z < 76.6 || t > 4) {
          this.luck = this.r()
          this.turn('bowl')
        }
        break
      case 'bowl':
        hold(bowler, -PI / 2, 'bowl')
        bowler.phase = t / 0.46
        if (t > 0.27) {
          Object.assign(ball, { x: 73.1, y: 2.05, z: bowler.z - 0.45 })
          toss(MID - 0.1 + (this.r() - 0.5) * 0.5, 0.17, 66.6, 0.5)
          this.runs = 0
          this.turn('fly')
        }
        break
      case 'fly': {
        fly()
        bowler.phase = Math.min(1, 0.6 + t)
        if (t > this.leg && this.runs === 0) {
          this.runs = 1
          ball.y = 0.17
          // on to the bat, the stumps or the keeper
          if (this.luck < 0.1) toss(MID, 0.45, NORTH_END, 0.32)
          else if (this.luck < 0.24) toss(MID, 0.85, 58.5, 0.46)
          else toss(72.2, 0.65, 62.25, 0.25)
          this.leg += t
        }
        if (t > 0.54) {
          striker.act = 'swing'
          striker.phase = (t - 0.54) / 0.34
        }
        if (this.runs !== 1 || t < this.leg) break
        if (this.luck < 0.1) {
          Object.assign(ball, { vx: 0, vz: -1.2, vy: 1 })
          this.turn('cheer')
        } else if (this.luck < 0.24) {
          this.chaser = keeper
          this.turn('throw')
        } else {
          const a = PI / 2 + (this.r() - 0.5) * (this.r() < 0.25 ? 4.6 : 2.4)
          const v = 7 + this.r() * 10
          Object.assign(ball, { vx: cos(a) * v, vz: sin(a) * v, vy: this.r() < 0.4 ? 5 + this.r() * 3 : 1 + this.r() * 2 })
          const [x, z] = [clamp(ball.x + ball.vx * 1.3, 61, 84), clamp(ball.z + ball.vz * 1.3, 51, 85)]
          this.chaser = men.filter((_, i) => i > 4 || i === 2 || i === 3).reduce((p, q) => (hypot(p.x - x, p.z - z) < hypot(q.x - x, q.z - z) ? p : q))
          this.runs = v > 9.5 ? 1 : 0
          this.turn('hit')
        }
        break
      }
      case 'hit': {
        fly()
        if (ball.y < 0.17) {
          ball.y = 0.17
          ball.vy = ball.vy < -1 ? -ball.vy * 0.42 : 0
          const k = ball.vy ? 0.8 : Math.exp(-0.75 * dt)
          ball.vx *= k
          ball.vz *= k
        }
        const [x, z] = [clamp(ball.x, 60.7, 84.3), clamp(ball.z, 50.7, 85.4)]
        if (x !== ball.x || z !== ball.z) Object.assign(ball, { x, z, vx: 0, vz: 0 })
        if (t < 0.4) striker.phase = 0.6 + t
        else if (this.runs) {
          const a = run(striker, 71.2, 74, 5.2)
          const b = run(other, 74.5, 62.1, 5.2)
          if (a) hold(striker, -PI / 2, 'stand')
          if (b) hold(other, PI / 2, 'stand')
        } else hold(striker, PLACES[0][2], 'bat')
        const c = this.chaser!
        run(c, ball.x + ball.vx * 0.22, ball.z + ball.vz * 0.22, 5.6)
        if (hypot(c.x - ball.x, c.z - ball.z) < 0.8 && ball.y < 1.5) this.turn('throw')
        else if (t > 7) this.turn('set')
        break
      }
      case 'throw': {
        const c = this.chaser!
        if (t < 0.45) {
          hold(c, c.a, 'crouch')
          Object.assign(ball, { x: c.x + cos(c.a) * 0.45, z: c.z + sin(c.a) * 0.45, y: 0.25 + t })
          this.to = c === bowler ? keeper : bowler
        } else if (t < 0.8 || !this.leg) {
          const q = this.to!
          hold(c, atan2(q.z - c.z, q.x - c.x), 'bowl')
          c.phase = (t - 0.45) / 0.42
          Object.assign(ball, { x: c.x, z: c.z, y: 1.9 })
          this.leg = 0
          if (t > 0.72) toss(q.x, 1.25, q.z, Math.max(0.4, hypot(q.x - c.x, q.z - c.z) / 15))
        } else {
          fly()
          hold(this.to!, atan2(c.z - this.to!.z, c.x - this.to!.x), 'photo')
          if (t < 0.72 + this.leg) break
          // an odd run brings the other one down to face
          if (this.runs) [men[0], men[1]] = [men[1], men[0]]
          this.runs = 0
          this.leg = 0
          this.turn('set')
        }
        break
      }
      case 'cheer':
        // bowled him
        fly()
        ball.y = Math.max(0.17, ball.y)
        men.forEach((p, i) => i > 1 && i !== 4 && hold(p, atan2(bowler.z - p.z, bowler.x - p.x + 0.01), 'hail'))
        hold(striker, PI, 'stand')
        if (t > 2.2) this.turn('set')
    }
  }
}

/* ---------- pigeons ---------- */

export interface Bird {
  x: number
  y: number
  z: number
  a: number
  was: { x: number; y: number; z: number; a: number }
  vx: number
  vy: number
  vz: number
  up: boolean
  /** Seconds left of whatever it is doing. */
  t: number
  tx: number
  tz: number
  own: number
  nod: number
}
/** Where they feed, and the middle of the circle they fly when disturbed. */
const SITES = [
  { x: 169.6, z: 183.4, ox: 158, oz: 180, r: 11, h: 9 },
  { x: 178.5, z: -190.6, ox: 176, oz: -168, r: 13, h: 12 },
  { x: C.coast(22) + 2.7, z: 23.5, ox: C.coast(22) - 8, oz: 20, r: 12, h: 5 },
]

export class Flock {
  readonly birds: Bird[]
  /** Somebody should hear this take-off. */
  clatter = false
  private site = 0
  private away = 0
  private clock = 0
  private r = rng(9)

  constructor(private crowd: Crowd, private cab: Body, n = 34) {
    const { r } = this
    this.birds = Array.from({ length: n }, () => ({ x: 0, y: 0.11, z: 0, a: r() * 6, was: { x: 0, y: 0, z: 0, a: 0 }, vx: 0, vy: 0, vz: 0, up: false, t: r() * 3, tx: 0, tz: 0, own: r(), nod: 0 }))
    crowd.keeper(SITES[0].x + 2.9, SITES[0].z + 0.4, PI, 'feed', AUNTY)
    this.settle()
  }

  private spot(b: Bird) {
    const s = SITES[this.site]
    const [a, d] = [this.r() * 6.28, Math.sqrt(this.r()) * (this.site === 2 ? 1.5 : 2.3)]
    b.tx = s.x + cos(a) * d * (this.site === 2 ? 0.8 : 1)
    b.tz = s.z + sin(a) * d * (this.site === 2 ? 1.7 : 1)
  }
  private settle() {
    for (const b of this.birds) {
      this.spot(b)
      Object.assign(b, { x: b.tx, z: b.tz, y: 0.11, up: false, vx: 0, vy: 0, vz: 0 })
      Object.assign(b.was, { x: b.x, y: b.y, z: b.z, a: b.a })
    }
  }

  /** Everybody up. */
  scare(x: number, z: number, room: number) {
    const s = SITES[this.site]
    if (this.away > 0 || hypot(x - s.x, z - s.z) > room) return
    this.away = 8 + this.r() * 4
    this.clatter = true
    for (const b of this.birds) {
      b.up = true
      b.t = -this.r() * 0.3
    }
  }

  step(dt: number) {
    this.clock += dt
    const { r, crowd, cab, birds } = this
    let s = SITES[this.site]
    // follow the player round town, but only behind their back
    const near = (o: C.P) => hypot(o.x - crowd.eye.x, o.z - crowd.eye.z)
    if (near(s) > 130 && this.away <= 0) {
      const best = SITES.reduce((p, q, i) => (near(q) < near(SITES[p]) ? i : p), 0)
      if (best !== this.site && crowd.hidden(SITES[best].x, SITES[best].z)) {
        this.site = best
        s = SITES[best]
        this.settle()
      }
    }
    this.scare(cab.x, cab.z, 4.6 + Math.abs(cab.v) * 0.75)
    this.away -= dt
    if (this.away <= 0 && hypot(cab.x - s.x, cab.z - s.z) < 9) this.away = 2

    birds.forEach((b, i) => {
      Object.assign(b.was, { x: b.x, y: b.y, z: b.z, a: b.a })
      b.t += dt
      if (b.up) {
        if (b.t < 0) return
        let [x, y, z] = [b.tx, 0.11, b.tz]
        const down = this.away <= 0
        if (!down) {
          // round and round, each on a circle of its own
          const a = this.clock * (0.62 + (i % 3) * 0.05) + b.own * 1.6 + 2.6
          const w = s.r * (0.7 + b.own * 0.5)
          ;[x, y, z] = [s.ox + cos(a) * w, s.h + b.own * 4 + sin(this.clock * 1.3 + i) * 0.8, s.oz + sin(a) * w]
        }
        const d = hypot(x - b.x, y - b.y, z - b.z) || 1
        const v = down ? clamp(d * 1.5, 0.9, 9) : 9.5
        const k = Math.min(1, dt * (down ? 4 : 2.4))
        b.vx += (((x - b.x) / d) * v - b.vx) * k
        b.vy += (((y - b.y) / d) * v + (down && d > 6 ? 1.5 : 0) - b.vy) * k
        b.vz += (((z - b.z) / d) * v - b.vz) * k
        b.x += b.vx * dt
        b.y = Math.max(0.11, b.y + b.vy * dt)
        b.z += b.vz * dt
        b.a += clamp(wrap(atan2(b.vz, b.vx) - b.a), -8 * dt, 8 * dt)
        if (down && b.y < 0.16 && hypot(x - b.x, z - b.z) < 0.4) Object.assign(b, { up: false, y: 0.11, t: 0, nod: 0 })
        return
      }
      // a few quick steps, a few pecks, a few quick steps
      const d = hypot(b.tx - b.x, b.tz - b.z)
      const beat = (this.clock * 0.55 + b.own * 7) % 1
      if (beat < 0.35 && d > 0.05) {
        b.a += clamp(wrap(atan2(b.tz - b.z, b.tx - b.x) - b.a), -9 * dt, 9 * dt)
        b.x += cos(b.a) * 0.42 * dt
        b.z += sin(b.a) * 0.42 * dt
        b.nod = Math.max(0, sin(this.clock * 21 + i)) * 0.16
      } else b.nod = Math.max(0, sin(this.clock * 9 + b.own * 20)) * 0.75
      if (d < 0.1 || b.t > 6) {
        b.t = r() * 3
        this.spot(b)
      }
    })
    // and nobody walks through a pigeon
    const b = birds[Math.floor(this.clock * 60) % birds.length]
    if (!b.up && crowd.crowded(b.x, b.z, 0.55)) {
      Object.assign(b, { up: true, t: 0, vy: 3.5 })
      this.spot(b)
    }
  }
}

/* ---------- cows ---------- */

const here: Spot = { x: 0, z: 0, a: 0, k: 0, lane: LANES[0] }
/** Fares get in and out here, so no lying down on the job. */
const STOPS = C.FARES.flatMap(({ at, job }) => [at, ...(job.kind === 'collect' ? job.at : 'to' in job ? [job.to] : [])])
const free = (x: number, z: number, room: number) => STOPS.every((p) => hypot(p.x - x, p.z - z) > room)
export interface Cow {
  /** Drawn like everybody else. */
  who: Person
  body: Body
  left: number
  tx: number
  tz: number
}

export class Herd {
  readonly cows: Cow[] = []
  private r = rng(41)
  private tick = 0

  constructor(private crowd: Crowd, private traffic: Traffic, n = 4) {
    for (let i = 0; i < n; i++) {
      const who = crowd.beast(-1)
      const body = traffic.body(1.12, 0.36, 3)
      const cow = { who, body, left: 0, tx: 0, tz: 0 }
      this.cows.push(cow)
      for (let k = 0; k < 400 && !this.put(cow, () => true); k++);
    }
  }

  /** Somewhere on the road, near the edge or right in the middle of things. */
  private put(cow: Cow, ok: (x: number, z: number) => boolean) {
    const { r } = this
    const l = LANES[Math.floor(r() * LANES.length)]
    if (l.kind !== 'road' || l.long < 24 || l.long > 200) return false
    find([l], 8 + r() * (l.long - 16), l.left - 0.85 - (r() < 0.6 ? 0 : r() * 3), here)
    if (!ok(here.x, here.z) || !free(here.x, here.z, 15)) return false
    const box = { x: here.x, z: here.z, a: here.a, long: 1.9, wide: 1.1 }
    if (this.traffic.rigs.some((g) => touch(box, g, 1.5)) || this.cows.some((c) => c !== cow && hypot(c.who.x - here.x, c.who.z - here.z) < 25)) return false
    const a = here.a + (r() < 0.5 ? 0 : PI) + (r() - 0.5) * 0.9
    Object.assign(cow, { left: 4 + r() * 14, tx: here.x, tz: here.z })
    Object.assign(cow.who, { x: here.x, z: here.z, a, y: 0.07, act: 'stand' })
    Object.assign(cow.who.was, { x: here.x, z: here.z, a, y: 0.07 })
    this.tell(cow)
    return true
  }
  private tell(c: Cow) {
    Object.assign(c.body, { x: c.who.x + cos(c.who.a) * 0.12, z: c.who.z + sin(c.who.a) * 0.12, a: c.who.a, v: 0 })
    this.traffic.foretell(c.body)
  }
  /** Wherever the player has just turned up. */
  gather() {
    for (const c of this.cows) this.move(c, false)
  }
  private move(c: Cow, unseen: boolean) {
    const { eye, hidden } = this.crowd
    if (hypot(c.who.x - eye.x, c.who.z - eye.z) < 165) return
    if (unseen && !hidden(c.who.x, c.who.z)) return
    for (let k = 0; k < (unseen ? 3 : 200); k++)
      if (
        this.put(c, (x, z) => {
          const d = hypot(x - eye.x, z - eye.z)
          return d > 32 && d < 145 && (!unseen || hidden(x, z))
        })
      )
        return
  }

  step(dt: number) {
    const { r, traffic, crowd } = this
    this.tick++
    for (const c of this.cows) {
      const p = c.who
      Object.assign(p.was, { x: p.x, z: p.z, a: p.a, y: p.y })
      p.t += dt
      c.left -= dt
      const [dx, dz] = [c.tx - p.x, c.tz - p.z]
      const d = hypot(dx, dz)
      let v = 0
      if (d > 0.3) {
        // in its own time
        p.a += clamp(wrap(atan2(dz, dx) - p.a), -0.5 * dt, 0.5 * dt)
        const next = { ...c.body, x: c.body.x + cos(p.a) * 0.5 * dt, z: c.body.z + sin(p.a) * 0.5 * dt, a: p.a }
        const clear = !traffic.rigs.some((g) => touch(next, g, 0.35)) && !traffic.others.some((o) => o !== c.body && touch(next, o, 0.35)) && !crowd.crowded(next.x + cos(p.a) * 1.2, next.z + sin(p.a) * 1.2, 0.8)
        if (clear) {
          v = 0.5
          p.x += cos(p.a) * v * dt
          p.z += sin(p.a) * v * dt
        }
        if (c.left < -14) Object.assign(c, { tx: p.x, tz: p.z, left: 6 })
      } else if (c.left < 0) {
        c.left = 7 + r() * 18
        // it likes the road, for reasons of its own
        for (let i = 0; i < 8; i++) {
          const k = 2 + r() * 3
          const a = p.a + (r() - 0.5) * (0.7 + i * 0.7)
          const [x, z] = [p.x + cos(a) * k, p.z + sin(a) * k]
          if (C.nearestRoad(x, z).d > 5.2 || !free(x, z, 11)) continue
          Object.assign(c, { tx: x, tz: z })
          break
        }
      }
      p.v += (v - p.v) * Math.min(1, dt * 4)
      p.phase += p.v * dt * 5.2
      p.act = v || p.v > 0.1 ? 'trot' : c.left % 9 < 4 ? 'graze' : 'stand'
      this.tell(c)
    }
    this.move(this.cows[this.tick % this.cows.length], true)
  }
}
