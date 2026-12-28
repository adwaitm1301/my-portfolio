import { busy, east, lift, west } from './land'
import * as C from './city'
import { NODES, PATH, ROAD, stand, taken, under, WALL, type Node, type Step } from './ground'
import { stride, type Act } from './acts'
import { bump, type Body, type Rig, type Traffic, type Walker } from './traffic'
import { PHONE as HANDHELD } from '../shared/phone'
import { clamp, rng } from '../shared/rand'

/* The people of the town. Nobody is scenery: each one is on the way somewhere, or has stopped for a reason. */

/** The bodies there are to choose from. See `cast.ts` for what they look like. */
export const [MAN, STUDENT, CLERK, UNCLE, AUNTY, WOMAN, CALLER, GIRL, BOSS, LAD, BATTER, BALLOONS, TIFFIN, COP, DOG, RIDER, COURIER] = Array.from({ length: 17 }, (_, i) => i)
/** How far ahead to look for room, and how far to turn when there is none. */
const STEPS = [0.4, 0.85, 1.3]
const TURNS = [0.35, 0.7, 1.05, 1.4, 1.8, 2.3]
const PHONE = new Set([CALLER, GIRL, BOSS])
const SHE = new Set([AUNTY, WOMAN, GIRL])
/** Who you meet on the street, and how often. */
const MIX = [MAN, MAN, MAN, STUDENT, STUDENT, CLERK, CLERK, UNCLE, AUNTY, AUNTY, AUNTY, WOMAN, WOMAN, CALLER, CALLER, GIRL, GIRL, BOSS, LAD, LAD, TIFFIN, DOG]

/** Somewhere to be for a while. */
export interface Seat extends C.P {
  a: number
  act: Act
  /** Height of the thing they sit on, or 0 to stand. */
  high: number
  circle: Seat[] | null
  who: Person | null
  /** Nobody else may take it. */
  own?: boolean
  /** How high the ground is here, or the platform. */
  base?: number
}
type Mode = 'walk' | 'wait' | 'cross' | 'seek' | 'rest' | 'chat' | 'flee' | 'shock' | 'hail' | 'board' | 'thank' | 'cue' | 'away'
export interface Person extends Walker {
  /** The player, on foot: nobody moves this one but them. */
  self?: boolean
  id: number
  a: number
  y: number
  /** Off the ground, and how fast it is changing. */
  lift: number
  rise: number
  was: { x: number; z: number; a: number; y: number }
  body: number
  size: number
  /** Picks the colours. */
  dye: number
  own: number
  t: number
  phase: number
  v: number
  pace: number
  mode: Mode
  act: Act
  /** What the hands do while the legs walk. */
  hands: Act | null
  flip: boolean
  at: Node
  next: Step
  ox: number
  oz: number
  tx: number
  tz: number
  /** Leaning away from people ahead. */
  sx: number
  sz: number
  bias: number
  left: number
  idle: number
  seat: Seat | null
  pal: Person | null
  look: C.P | null
  stare: number
  rig: Rig | null
  /** On the road on purpose. */
  road: boolean
  stuck: number
  /** Says something, once, over their head. */
  shout: string
  fast: number
}

const GRUMBLES = ['Arre bhai!', 'Dekh ke chalo!', 'Aaram se!', 'Kya kar raha hai?', 'Slow down, yaar!', 'Baap re!']
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a))
const BEAT = 0.28
/** Clear of the sea? */
const dry = (x: number, z: number) => (z < C.NORTH ? x > west(z) + 1 && x < east(z) - 1 : x > C.coast(z) + 0.1)

/** Nobody further off than this can be seen, so they wait until the player comes back. */
const AWAKE = 268
/** How far from the player people turn up. */
const NEAR = 125

export class Crowd {
  readonly people: Person[] = []
  /** Whoever is near enough to matter, looked up again a few times a second. */
  readonly awake: Person[] = []
  /** Everybody who does not have a place of their own to keep. */
  private movers: Person[] = []
  private close: Node[] = []
  private woke = { x: 1e9, z: 1e9 }
  /** How many people there is room for around the player, and how many are out. */
  private room = 200
  private out = 0
  readonly seats: Seat[] = []
  /** Is this spot out of the player's sight? */
  hidden: (x: number, z: number) => boolean = () => true
  eye = { x: 0, z: 0 }
  private r = rng(5)
  private tick = 0
  private clock = 0
  private cells = new Map<number, Person[]>()
  /** The ones with somebody in them. */
  private busy: Person[][] = []
  private onRoad: Walker[] = []
  /** Anyone with a script of their own gets their turn here. */
  readonly scripts: ((dt: number) => void)[] = []

  constructor(private traffic: Traffic, private cab: Body, many = 200) {
    this.furnish()
    for (let i = 0; i < many; i++) {
      const p = this.person(MIX[Math.floor(this.r() * MIX.length)])
      if (i % 5 === 1 && i > 5 && p.body !== DOG && this.people[p.id - 1].mode === 'walk' && this.people[p.id - 1].body !== DOG) this.pair(p, this.people[p.id - 1])
      else this.drop(p, () => true, i % 3 > 0)
    }
  }

  private wake() {
    const { eye, awake, movers, close } = this
    Object.assign(this.woke, { x: eye.x, z: eye.z })
    awake.length = movers.length = close.length = this.out = 0
    this.cells.clear()
    this.busy.length = 0
    for (const p of this.people) {
      if (!p.seat?.own) {
        movers.push(p)
        if (p.mode !== 'away' && Math.abs(p.x - eye.x) < AWAKE && Math.abs(p.z - eye.z) < AWAKE) this.out++
      }
      if (Math.abs(p.x - eye.x) < AWAKE && Math.abs(p.z - eye.z) < AWAKE) awake.push(p)
    }
    let room = 0
    for (const n of NODES) {
      if (Math.abs(n.x - eye.x) > NEAR || Math.abs(n.z - eye.z) > NEAR) continue
      close.push(n)
      room += busy(n.x, n.z) * 1.25
    }
    // up north there are plenty who live and work where they are
    this.room = Math.round(clamp(room, 0, eye.z < C.NORTH ? 120 : 200) * (HANDHELD ? 0.4 : 1))
  }
  /** Somebody has just turned up from far away. */
  private rouse(p: Person) {
    this.out++
    if (!this.awake.includes(p)) this.awake.push(p)
  }
  /** There are enough people about: this one goes home. */
  private leave(p: Person) {
    if (p.mode === 'away') return
    this.rise(p)
    Object.assign(p, { seat: null, pal: null, rig: null, look: null, mode: 'away' })
  }
  /** Is somebody already standing here? */
  private full(x: number, z: number, room: number, p: Person, q?: Person) {
    return this.movers.some((o) => o !== p && o !== q && o.mode !== 'away' && Math.abs(o.x - x) < room && Math.abs(o.z - z) < room)
  }

  /* ---------- places to be ---------- */

  private seat(x: number, z: number, a: number, act: Act, high = 0, circle: Seat[] | null = null) {
    const s: Seat = { x, z, a, act, high, circle, who: null }
    circle?.push(s)
    this.seats.push(s)
    return s
  }

  /** Friends standing around talking. */
  private ring(x: number, z: number, n: number, wide = 0.62) {
    const circle: Seat[] = []
    const turn = this.r() * 6
    for (let i = 0; i < n; i++) {
      const a = turn + (i / n) * Math.PI * 2
      const d = wide + (n > 3 ? 0.16 : 0)
      if (under(x + Math.cos(a) * d, z + Math.sin(a) * d) !== PATH) continue
      this.seat(x + Math.cos(a) * d, z + Math.sin(a) * d, a + Math.PI, 'talk', 0, circle)
    }
  }

  private furnish() {
    const { r } = this
    // the sea wall: couples and friends, some watching the sunset, some watching the road
    for (let z = -226; z < 200; z += 3.4 + r() * 5.5) {
      if (C.atMouth(z, 2.4)) continue
      const n = 1 + Math.floor(r() * 3)
      const out = r() < 0.45
      const circle: Seat[] = []
      for (let i = 0; i < n; i++) {
        const y = z + (i - (n - 1) / 2) * 0.68
        const tilt = C.lie(y)
        const o = out ? 0.12 : 0.5
        this.seat(C.coast(y) + o, y, tilt + (out ? Math.PI : 0), 'sit', 0.72, n > 1 ? circle : null)
      }
      z += n * 0.6
    }
    for (const b of C.BENCHES)
      for (const o of [-0.45, 0.45]) this.seat(b.x - Math.sin(b.a) * o - Math.cos(b.a) * 0.04, b.z + Math.cos(b.a) * o - Math.sin(b.a) * 0.04, b.a + Math.PI, 'sit', 0.57)
    // round the stalls
    for (const s of C.STALLS) {
      const at = (f: number, l: number): [number, number] => [s.x + Math.cos(s.a) * f - Math.sin(s.a) * l, s.z + Math.sin(s.a) * f + Math.cos(s.a) * l]
      for (const [f, l, turn] of [[0.98, -0.62, 0], [1.02, 0.12, 0.2], [0.98, 0.85, -0.3]]) {
        const [x, z] = at(f, l)
        if (under(x, z) === PATH) this.seat(x, z, s.a + Math.PI + turn, s.kind === 'fruit' ? 'stand' : 'sip')
      }
      const [x, z] = Math.abs(s.x - C.seaKerb(s.z)) < 2.4 ? at(-0.76, 0) : at(0.05, -1.32)
      this.keeper(x, z, s.x === x ? s.a : Math.atan2(s.z - z, s.x - x) + (Math.abs(s.x - C.seaKerb(s.z)) < 2.4 ? 0 : -0.6), 'serve', this.r() < 0.5 ? MAN : UNCLE)
    }
    // knots of people along the pavements and the seafront
    for (let z = -200; z < 195; z += 21 + r() * 12) if (!C.atMouth(z, 6)) this.ring(C.coast(z) + 2.5, z, 2 + Math.floor(r() * 3), 0.55)
    C.AVENUES.forEach((x, i) =>
      C.STREETS.slice(0, -1).forEach((s, k) => {
        if (i === 1 && k === 2) return
        if (r() < 0.75) this.ring(x + (r() < 0.5 ? 9.4 : -9.4), s + 11 + r() * 6, 2 + Math.floor(r() * 2), 0.5)
        if (r() < 0.6) this.ring(x + (r() < 0.5 ? 9.4 : -9.4), s + 33 + r() * 9, 2 + Math.floor(r() * 2), 0.5)
      }),
    )
    // the gateway: families, posers, and whoever is holding the camera
    const G = C.GATE
    for (const [x, z] of [[164.5, 171], [165.5, 186], [170, 163.5], [186.5, 163], [189, 171.5], [190, 185], [187, 193], [170, 193]]) this.ring(x, z, 3 + Math.floor(r() * 2), 0.66)
    for (const [x, z, a] of [[167.4, 177.6, 0], [168.6, 168.4, 0.5], [168.2, 189.6, -0.6], [188.6, 178.4, Math.PI]]) {
      const circle: Seat[] = []
      const join = (p: Person) => {
        p.seat!.circle = circle
        circle.push(p.seat!)
      }
      join(this.keeper(x, z, a + Math.PI, 'pose', r() < 0.5 ? STUDENT : WOMAN))
      if (r() < 0.7) join(this.keeper(x - Math.sin(a) * 0.62, z + Math.cos(a) * 0.62, a + Math.PI, 'pose', r() < 0.5 ? AUNTY : MAN))
      join(this.keeper(x - Math.cos(a) * 2.9, z - Math.sin(a) * 2.9, a, 'photo', r() < 0.5 ? CALLER : GIRL))
    }
    this.keeper(171.5, 173.4, Math.PI, 'sell', BALLOONS)
    // the station steps
    for (const x of [167, 173, 184, 189]) this.ring(x, -193, 2 + Math.floor(r() * 3), 0.6)
    // police at three junctions, and the watchman nobody has told about the back wall
    for (const [x, z, a] of [[150 - 8.4, 40 - 7.4, 0.6], [95 + 8.4, -70 + 7.4, 3.6], [205 - 8.4, 150 + 7.4, -0.8]]) this.keeper(x, z, a, 'direct', COP)
    this.keeper(C.YARD.x1 - 1.6, -92, -Math.PI / 2, 'stand', COP)
  }

  /** Somebody whose job is to stay put. */
  keeper(x: number, z: number, a: number, act: Act, body: number, high = 0, base = 0) {
    const s: Seat = { x, z, a, act, high, circle: null, who: null, own: true, base }
    const p = this.person(body)
    p.y = p.was.y = base + 0.11
    this.sit(p, s)
    p.left = 1e9
    return p
  }

  /** Four legs, and not one of the crowd. */
  beast(body: number) {
    const p = this.person(body)
    this.people.pop()
    return Object.assign(p, { size: 0.96 + this.r() * 0.1, id: -1 })
  }

  private person(body: number): Person {
    const { r } = this
    const small = body === LAD || body === STUDENT ? r() < 0.3 : false
    const p: Person = {
      id: this.people.length, x: 0, z: 0, vx: 0, vz: 0, fat: body === DOG ? 0.3 : small ? 0.22 : 0.26, a: r() * 6, y: 0.1, lift: 0, rise: 0, was: { x: 0, z: 0, a: 0, y: 0 },
      body, size: body === DOG ? 1 : small ? 0.64 + r() * 0.14 : (SHE.has(body) ? 0.89 : 0.95) + r() * 0.08, dye: Math.floor(r() * 1e6), own: r(), t: r() * 50, phase: r() * 6, v: 0,
      pace: body === DOG ? 1.7 : 1.05 + r() * 0.55, mode: 'walk', act: 'stand', hands: null, flip: false, at: NODES[0], next: NODES[0].out[0], ox: r() * 2 - 1, oz: r() * 2 - 1, tx: 0, tz: 0, sx: 0, sz: 0, bias: r() < 0.5 ? -1 : 1,
      left: 0, idle: 6 + r() * 25, seat: null, pal: null, look: null, stare: 0, rig: null, road: false, stuck: 0, shout: '', fast: 0,
    }
    this.people.push(p)
    return p
  }

  private sit(p: Person, s: Seat) {
    s.who = p
    stand(s.x, s.z, true)
    Object.assign(p, { seat: s, x: s.x, z: s.z, a: s.a, mode: 'rest', act: s.act, vx: 0, vz: 0, v: 0, road: false, pal: null, left: 15 + this.r() * 60 })
    Object.assign(p.was, { x: p.x, z: p.z, a: p.a, y: p.y })
  }

  /** Get up. */
  private rise(p: Person) {
    if (p.mode === 'rest' && p.seat) stand(p.seat.x, p.seat.z, false)
    if (p.seat && !p.seat.own) {
      p.seat.who = null
      p.seat = null
    }
  }

  /** Put somebody down somewhere that passes `ok`, or leave them exactly as they are. */
  private drop(p: Person, ok: (x: number, z: number) => boolean, rest: boolean) {
    const { r } = this
    const leave = () => {
      this.rise(p)
      Object.assign(p, { seat: null, pal: null, rig: null, hands: null, road: false, lift: 0, rise: 0, stuck: 0, look: null, v: 0, vx: 0, vz: 0, act: 'stand' })
    }
    if (rest && p.body !== DOG) {
      for (let k = 0; k < 40; k++) {
        const s = this.seats[Math.floor(r() * this.seats.length)]
        if (s.who || s.own || !this.suits(p, s) || !ok(s.x, s.z) || r() > busy(s.x, s.z)) continue
        leave()
        this.sit(p, s)
        this.rouse(p)
        return true
      }
    }
    const nodes = this.close.length ? this.close : NODES
    for (let k = 0; k < 40; k++) {
      const n = nodes[Math.floor(r() * nodes.length)]
      const step = n.out[Math.floor(r() * n.out.length)]
      if (step.kerb) continue
      const t = r()
      const x = n.x + (step.to.x - n.x) * t + p.ox * 0.4, z = n.z + (step.to.z - n.z) * t + p.oz * 0.4
      if (under(x, z) !== PATH || taken(x, z) || !ok(x, z) || r() > busy(x, z) || this.full(x, z, 0.7, p)) continue
      leave()
      this.rouse(p)
      Object.assign(p, { x, z, mode: 'walk', at: n, a: Math.atan2(step.to.z - n.z, step.to.x - n.x), y: lift(x, z) + 0.11 })
      Object.assign(p.was, { x, z, a: p.a, y: p.y })
      this.head(p, step)
      return true
    }
    return false
  }

  private pair(p: Person, q: Person) {
    const side = this.r() < 0.5 ? -1 : 1
    const x = q.x - Math.sin(q.a) * 0.62 * side, z = q.z + Math.cos(q.a) * 0.62 * side
    if (under(x, z) !== PATH || taken(x, z) || this.full(x, z, 0.7, p, q)) return this.drop(p, () => true, false)
    Object.assign(p, { x, z, a: q.a, mode: 'walk', at: q.at, pal: q, bias: side, y: 0.1 })
    Object.assign(p.was, { x, z, a: p.a, y: p.y })
    this.head(p, q.next)
    return true
  }

  private suits(p: Person, s: Seat) {
    if (p.body === DOG || p.size < 0.8) return s.act === 'talk'
    if (s.act === 'photo') return PHONE.has(p.body)
    return p.body !== TIFFIN || s.act !== 'sit'
  }

  /* ---------- making up their minds ---------- */

  /** Set off along a path. */
  private head(p: Person, step: Step) {
    p.next = step
    const { to } = step
    const l = Math.hypot(to.x - p.at.x, to.z - p.at.z) || 1
    if (step.kerb) {
      // first to the kerb, a little to one side of whoever else is waiting
      const t = step.kerb / l
      p.mode = 'wait'
      p.left = 0
      p.tx = p.at.x + (to.x - p.at.x) * t - ((to.z - p.at.z) / l) * p.ox * 1.05
      p.tz = p.at.z + (to.z - p.at.z) * t + ((to.x - p.at.x) / l) * p.ox * 1.05
      return
    }
    p.mode = 'walk'
    p.road = false
    p.tx = to.x + p.ox * to.room
    p.tz = to.z + p.oz * to.room
    if (under(p.tx, p.tz) !== PATH) {
      p.tx = to.x
      p.tz = to.z
    }
  }

  private choose(p: Person) {
    const { r } = this
    const from = p.at
    p.at = p.next.to
    const dx = p.at.x - from.x, dz = p.at.z - from.z
    let best = p.at.out[0]
    let top = -9
    for (const s of p.at.out) {
      const x = s.to.x - p.at.x, z = s.to.z - p.at.z
      const on = (x * dx + z * dz) / ((Math.hypot(x, z) || 1) * (Math.hypot(dx, dz) || 1))
      const score = r() * 1.7 + on * 0.75 - (s.to === from ? 2.5 : 0) - (s.kerb ? (p.body === DOG ? 3 : 0.35) : 0)
      if (score > top) [best, top] = [s, score]
    }
    this.head(p, best)
  }

  /** Take somebody away from what they were doing. Whoever does this moves them from now on. */
  borrow(p: Person) {
    this.rise(p)
    p.mode = 'cue'
  }
  /** Come over to the player's cab and get in. Once `away`, they are in the back seat. */
  enter(p: Person) {
    this.rise(p)
    const { cab } = this
    const side = (p.x - cab.x) * Math.sin(cab.a) - (p.z - cab.z) * Math.cos(cab.a)
    Object.assign(p, { mode: 'board', rig: null, left: 3.2, bias: side < 0 ? -1 : 1 })
  }
  /** Back to the kerb they were waiting on. */
  home(p: Person) {
    if (p.seat) this.sit(p, p.seat)
    p.left = 1e9
  }
  /** One less person waiting: off they go like everybody else. */
  free(p: Person) {
    if (p.seat) p.seat.who = null
    if (p.mode === 'rest' && p.seat) stand(p.seat.x, p.seat.z, false)
    p.seat = null
    if (p.mode !== 'away') this.resume(p)
  }
  /** Out of the cab, on whichever side has a pavement, with a wave. */
  exit(p: Person) {
    const { cab } = this
    const c = Math.cos(cab.a), s = Math.sin(cab.a)
    const at = (side: number, on: number, out: number) => ({ x: cab.x + s * side * (cab.wide + out) - c * on, z: cab.z - c * side * (cab.wide + out) - s * on })
    const spots = [1, -1].flatMap((o) => [0.35, 1.2, -0.6].flatMap((on) => [0.42, 0.9].map((out) => ({ ...at(o, on, out), o }))))
    const clear = (q: C.P) => under(q.x, q.z) !== WALL && !this.crowded(q.x, q.z, 0.5) && !this.traffic.rigs.some((g) => bump(g, q, 0.34))
    const kerb = (o: number) => (under(at(o, 0.35, 3).x, at(o, 0.35, 3).z) === PATH ? 0 : 1)
    spots.sort((a, b) => kerb(a.o) - kerb(b.o))
    const { x, z } = spots.find(clear) ?? spots[0]
    if (p.seat) p.seat.who = null
    Object.assign(p, { x, z, seat: null, pal: null, rig: null, look: cab, stare: 3, mode: 'thank', act: 'stand', left: 2.6, a: Math.atan2(cab.z - z, cab.x - x), y: 0.08, v: 0, vx: 0, vz: 0, lift: 0, rise: 0, road: true })
    Object.assign(p.was, { x, z, a: p.a, y: p.y })
  }
  /** Is anybody within `room` of here? */
  crowded(x: number, z: number, room: number) {
    let hit = false
    this.near({ x, z }, (q) => void (hit ||= q.mode !== 'away' && Math.hypot(q.x - x, q.z - z) < room))
    return hit
  }

  /** Get back to walking from wherever this is. */
  resume(p: Person) {
    this.rise(p)
    if (p.seat) {
      p.mode = 'seek'
      return
    }
    p.act = 'stand'
    p.rig = null
    p.idle = 8 + this.r() * 25
    let best = NODES[0]
    let d = 1e9
    for (const n of NODES) {
      const e = (n.x - p.x) ** 2 + (n.z - p.z) ** 2
      if (e < d) [best, d] = [n, e]
    }
    p.at = best
    p.next = { to: best, kerb: 0 }
    p.mode = 'walk'
    p.tx = best.x
    p.tz = best.z
    p.road = under(p.x, p.z) === ROAD
  }

  /* ---------- moving about ---------- */

  private open(x: number, z: number, road: boolean, squeeze = false, scared = false) {
    const g = under(x, z)
    // with a taxi coming, the top of the sea wall is a pavement too
    if (scared && g === WALL && this.ledge(x, z)) return true
    return (g === PATH || (road && g === ROAD)) && (squeeze || !taken(x, z))
  }
  private ledge(x: number, z: number) {
    const o = x - C.coast(z)
    return o > 0.12 && o < 1.05 && !C.atMouth(z, 0.4) && z > C.NORTH + 1 && z < C.SOUTH - 1
  }
  private inWay(p: Person, x: number, z: number) {
    for (const g of this.traffic.rigs) if (Math.abs(g.x - x) < 6 && Math.abs(g.z - z) < 6 && bump(g, { x, z }, p.fat + 0.04) && !bump(g, p, p.fat + 0.04)) return true
    for (const g of this.traffic.others) if (Math.abs(g.x - x) < 4 && Math.abs(g.z - z) < 4 && bump(g, { x, z }, p.fat + 0.04) && !bump(g, p, p.fat + 0.04)) return true
    return false
  }

  /** One step towards a place, around whatever is in the way. */
  go(p: Person, tx: number, tz: number, want: number, dt: number, brisk = 5) {
    let dx = tx - p.x
    let dz = tz - p.z
    const d = Math.hypot(dx, dz) || 1
    dx = dx / d + p.sx
    dz = dz / d + p.sz
    const l = Math.hypot(dx, dz) || 1
    dx /= l
    dz /= l
    const here = under(p.x, p.z)
    const road = p.road || here === ROAD
    const squeeze = taken(p.x, p.z)
    const loose = here === WALL || d < 0.9
    if (!loose && want > 0.1) {
      const free = (a: number) => {
        const c = Math.cos(a), s = Math.sin(a)
        const x = dx * c - dz * s, z = dx * s + dz * c
        for (const k of STEPS) if (!this.open(p.x + x * k, p.z + z * k, road, squeeze)) return false
        return true
      }
      if (!free(0))
        for (const a of TURNS) {
          const side = free(a * p.bias) ? p.bias : free(-a * p.bias) ? -p.bias : 0
          if (!side) continue
          p.bias = side
          const c = Math.cos(a * side), s = Math.sin(a * side)
          ;[dx, dz] = [dx * c - dz * s, dx * s + dz * c]
          break
        }
    }
    const k = Math.min(1, dt * brisk)
    p.vx += (dx * want - p.vx) * k
    p.vz += (dz * want - p.vz) * k
    this.shift(p, p.vx * dt, p.vz * dt, loose)
    return d
  }

  private shift(p: Person, mx: number, mz: number, loose = false) {
    const here = under(p.x, p.z)
    const flee = p.mode === 'flee'
    const can = (x: number, z: number) => (((loose || here === WALL) && dry(x, z)) || this.open(x, z, p.road || here === ROAD, flee || taken(p.x, p.z), flee)) && !this.inWay(p, x, z)
    if (can(p.x + mx, p.z + mz)) {
      p.x += mx
      p.z += mz
    } else if (can(p.x + mx, p.z)) {
      p.x += mx
      p.vz *= 0.5
    } else if (can(p.x, p.z + mz)) {
      p.z += mz
      p.vx *= 0.5
    } else {
      p.vx *= 0.3
      p.vz *= 0.3
    }
  }

  face(p: Person, a: number, dt: number, quick = 7) {
    p.a += clamp(wrap(a - p.a), -quick * dt, quick * dt)
  }

  private about(x: number, z: number) {
    return this.cells.get(Math.floor(x / 3) * 1000 + Math.floor(z / 3))
  }
  /** Everyone within a couple of metres. */
  private near(p: C.P, f: (q: Person) => void) {
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) this.about(p.x + i * 3, p.z + j * 3)?.forEach(f)
  }

  /** Seconds until a car would reach somebody moving like this, or 9 if none does. */
  private danger(p: Person, vx: number, vz: number, beats = 8, room = 0.55) {
    let first = 9
    const test = (g: Body) => {
      if (Math.abs(g.x - p.x) > 38 || Math.abs(g.z - p.z) > 38) return
      for (let k = -1; k < beats; k++) {
        const t = BEAT * (k + 1)
        const x = p.x + vx * t, z = p.z + vz * t
        const [gx, gz, c, s] = k < 0 ? [g.x, g.z, Math.cos(g.a), Math.sin(g.a)] : [g.plan[k * 4], g.plan[k * 4 + 1], g.plan[k * 4 + 2], g.plan[k * 4 + 3]]
        const f = Math.max(0, Math.abs((x - gx) * c + (z - gz) * s) - g.long)
        const l = Math.max(0, Math.abs((z - gz) * c - (x - gx) * s) - g.wide)
        if (f * f + l * l < (p.fat + room) ** 2) {
          first = Math.min(first, t)
          return
        }
      }
    }
    for (const g of this.traffic.rigs) test(g)
    for (const g of this.traffic.others) test(g)
    return first
  }

  private think(p: Person) {
    const { r } = this
    // give way to people ahead, by passing on the left
    p.sx = p.sz = 0
    if (p.v > 0.2 && p.mode !== 'flee')
      this.near(p, (q) => {
        if (q === p || q === p.pal || q.pal === p) return
        const rx = q.x - p.x, rz = q.z - p.z
        const d = Math.hypot(rx, rz)
        if (d > 2.8 || d < 0.01 || rx * p.vx + rz * p.vz < 0) return
        const wx = p.vx - q.vx, wz = p.vz - q.vz
        const w = wx * wx + wz * wz
        const t = w > 0.01 ? clamp((rx * wx + rz * wz) / w, 0, 2.4) : 0
        const cx = rx - wx * t, cz = rz - wz * t
        const miss = Math.hypot(cx, cz)
        const room = p.fat + q.fat + 0.2
        if (miss > room) return
        const ux = rx / d, uz = rz / d
        // which side is he on, seen from me
        const side = cx * -uz + cz * ux
        const s = Math.abs(side) < 0.06 ? 1 : side > 0 ? 1 : -1
        const push = (1 - miss / room) * (1.5 - t / 2.4)
        p.sx += uz * s * push
        p.sz -= ux * s * push
      })

    if (p.stare > 0) p.stare -= 0.1
    else p.look = p.pal && r() < 0.6 ? p.pal : null

    if (p.mode === 'walk' && !p.pal) {
      p.idle -= 0.1
      if (p.idle < 0) this.whim(p)
      // two people who know each other, going opposite ways
      else if (p.idle > 1 && p.body !== DOG && r() < 0.05)
        this.near(p, (q) => {
          if (q.id <= p.id || q.mode !== 'walk' || q.pal || p.mode !== 'walk' || q.body === DOG || p.vx * q.vx + p.vz * q.vz > 0 || Math.hypot(q.x - p.x, q.z - p.z) > 1.9 || r() > 0.14) return
          for (const [a, b] of [[p, q], [q, p]]) Object.assign(a, { mode: 'chat', left: 6 + r() * 9, look: b, stare: 20, act: 'talk' })
          q.left = p.left
          p.rig = q.rig = null
          p.pal = q
          q.pal = p
        })
    }
    if (p.mode === 'cross') {
      // on, faster, stop or back: whatever gets across without being hit
      const dx = p.tx - p.x, dz = p.tz - p.z
      const l = Math.hypot(dx, dz) || 1
      const ux = dx / l, uz = dz / l
      let best = -9
      const options = under(p.x, p.z) === ROAD ? [p.pace * 1.15, 3, 0, -1.3, 4.2] : [p.pace * 1.15, 3]
      options.forEach((v, i) => {
        const t = this.danger(p, ux * v, uz * v, 6, 0.4)
        const score = Math.min(t, 1.7) * 2.2 - [0, 0.35, 0.55, 1.1, 0.9][i]
        if (score > best) [best, p.fast] = [score, v]
      })
      // the palm goes up at whoever is nearest
      let close = 15
      p.act = 'walk'
      for (const g of this.traffic.rigs) {
        const gx = p.x - g.x, gz = p.z - g.z
        const d = Math.hypot(gx, gz)
        if (d > close || g.v < 1 || gx * Math.cos(g.a) + gz * Math.sin(g.a) < d * 0.75) continue
        close = d
        p.act = 'halt'
        p.flip = -gx * -Math.sin(p.a) + -gz * Math.cos(p.a) < 0
        p.look = g
        p.stare = 0.5
      }
      if (p.body === DOG) p.act = 'trot'
    }
  }

  /** Something to do, for somebody with a minute to spare. */
  private whim(p: Person) {
    const { r } = this
    p.idle = 9 + r() * 22
    p.hands = null
    if (p.body === DOG) {
      Object.assign(p, { mode: 'chat', act: 'graze', left: 2 + r() * 4 })
      return
    }
    const k = r()
    if (PHONE.has(p.body) && k < 0.36) {
      if (k < 0.2) p.hands = 'call'
      else Object.assign(p, { mode: 'chat', act: k < 0.34 ? 'text' : 'photo', left: 3 + r() * 6 })
      return
    }
    // hail something: only from beside an avenue or the town side of the front
    if (k > 0.55 && under(p.x, p.z) === PATH) {
      const road = C.nearestRoad(p.x, p.z)
      const d = Math.hypot(road.x - p.x, road.z - p.z)
      if (d < 11 && C.STREETS.every((s) => Math.abs(s - p.z) > 13) && !C.atMouth(p.z, 10)) {
        const ux = (road.x - p.x) / d, uz = (road.z - p.z) / d
        let e = 0
        while (e < d && under(p.x + ux * (e + 0.45), p.z + uz * (e + 0.45)) === PATH) e += 0.2
        const x = p.x + ux * e, z = p.z + uz * e
        if (under(x, z) === PATH && under(x + ux * 0.7, z + uz * 0.7) === ROAD) {
          Object.assign(p, { mode: 'hail', tx: x, tz: z, left: 30, rig: null })
          return
        }
      }
    }
    // somewhere to sit, or something to eat
    let best: Seat | null = null
    let near = 13
    for (const s of this.seats) {
      if (s.who || s.own) continue
      const d = Math.hypot(s.x - p.x, s.z - p.z)
      if (d > near || !this.suits(p, s)) continue
      // stay on this side of the road
      let ok = true
      for (let t = 1.2; t < d - 1.2 && ok; t += 0.8) ok = under(p.x + ((s.x - p.x) * t) / d, p.z + ((s.z - p.z) * t) / d) !== ROAD
      if (ok) [best, near] = [s, d]
    }
    if (best) {
      best.who = p
      Object.assign(p, { seat: best, mode: 'seek', left: 25 })
    }
  }

  /* ---------- the cab ---------- */

  /** Everybody in front of the player's cab gets out of the way, and says so afterwards. */
  private wary(p: Person, dt: number) {
    if (p.self) return false
    const { cab } = this
    const dx = p.x - cab.x, dz = p.z - cab.z
    const speed = Math.abs(cab.v)
    const reach = 5 + speed * 1.25
    if (Math.abs(dx) > reach || Math.abs(dz) > reach || p.mode === 'board' || p.mode === 'thank' || p.mode === 'away') return false
    const way = Math.sign(cab.v || 1)
    const c = Math.cos(cab.a) * way, s = Math.sin(cab.a) * way
    const f = dx * c + dz * s
    const l = dz * c - dx * s
    // legs dangling from the sea wall are out of reach unless the car means it
    const room = cab.wide + p.fat + (p.seat?.high && p.mode === 'rest' ? 0.12 : 0.55)
    const soon = speed > 1 ? (f - cab.long - p.fat) / speed : f < cab.long + p.fat + 0.25 ? 0 : 9
    const hit = f > -cab.long - 0.3 && Math.abs(l) < room && soon < 1.15
    if (!hit) {
      if (speed > 13 && p.stare <= 0 && Math.hypot(dx, dz) < 11 && this.r() < 0.05) {
        p.look = cab
        p.stare = 1.6
      }
      return false
    }
    // away from the bonnet, whichever side has room
    let side = l === 0 ? p.bias : Math.sign(l)
    const need = room - Math.abs(l) + 0.35
    const can = (o: number) => this.open(p.x - s * o * need, p.z + c * o * need, true, true, true)
    if (!can(side) && can(-side) && Math.abs(l) < room * 0.6) side = -side
    const want = clamp(need / Math.max(0.09, soon - 0.05), 2.6, 9)
    if (p.mode !== 'flee') {
      this.rise(p)
      if (p.pal) p.pal = p.pal.pal = null
      p.mode = 'flee'
      p.act = 'walk'
      p.hands = null
      p.left = 0.45
    }
    p.left = Math.max(p.left, 0.35)
    if (soon < 0.6 && p.lift <= 0) {
      p.rise = 2.1
      p.act = p.body === DOG ? 'trot' : 'jump'
    }
    p.road = true
    p.sx = p.sz = 0
    p.vx += (-s * side * want - p.vx) * Math.min(1, dt * 16)
    p.vz += (c * side * want - p.vz) * Math.min(1, dt * 16)
    return true
  }

  /** The last word: whoever is still touching the cab is moved out of it, or stops it dead. */
  press(stop: (nx: number, nz: number, deep: number) => void) {
    const { cab } = this
    const c = Math.cos(cab.a), s = Math.sin(cab.a)
    this.near(cab, (p) => {
      if (p.self || p.mode === 'away' || p.mode === 'board' || (p.mode === 'thank' && p.left > 1.8)) return
      const dx = p.x - cab.x, dz = p.z - cab.z
      const f = dx * c + dz * s, l = dz * c - dx * s
      const of = cab.long + p.fat - Math.abs(f), ol = cab.wide + p.fat - Math.abs(l)
      if (of <= 0 || ol <= 0) return
      const side = Math.sign(l) || p.bias
      const x = p.x - s * side * ol, z = p.z + c * side * ol
      if (p.mode !== 'rest' && (this.open(x, z, true, true, true) || under(p.x, p.z) === WALL) && dry(x, z) && !this.inWay(p, x, z)) {
        // a quick hop, not a jump cut
        const k = Math.min(1, 0.14 / ol)
        p.x += (x - p.x) * k
        p.z += (z - p.z) * k
        if (k === 1) return
      }
      const px = clamp(f, -cab.long, cab.long), pz = clamp(l, -cab.wide, cab.wide)
      const d = Math.hypot(f - px, l - pz)
      if (of < ol) stop(-c * Math.sign(f), -s * Math.sign(f), d > 0 ? Math.min(of, p.fat - d + 0.01) : of)
      else stop(s * side, -c * side, d > 0 ? Math.min(ol, p.fat - d + 0.01) : ol)
    })
  }

  /** The player leans on the horn. */
  honk(x: number, z: number, a: number) {
    for (const p of this.awake) {
      const dx = p.x - x, dz = p.z - z
      const d = Math.hypot(dx, dz)
      if (d > 17) continue
      p.look = this.cab
      p.stare = 1.4 + this.r()
      const ahead = dx * Math.cos(a) + dz * Math.sin(a)
      const off = Math.abs(dz * Math.cos(a) - dx * Math.sin(a))
      // standing in the road in front of it
      if (ahead > 0 && off < 2.2 && under(p.x, p.z) === ROAD && p.mode === 'cross') p.fast = 3.4
    }
  }

  /* ---------- every 60th of a second ---------- */

  step(dt: number) {
    this.tick++
    this.clock += dt
    // wherever the player is now, those around them wake up
    if (this.tick % 20 === 1 || Math.abs(this.eye.x - this.woke.x) + Math.abs(this.eye.z - this.woke.z) > 14) this.wake()
    const { awake: people, movers } = this
    for (const c of this.busy) c.length = 0
    this.busy.length = 0
    for (let np = 0; np < people.length; np++) {
      const p = people[np]
      p.was.x = p.x
      p.was.z = p.z
      p.was.a = p.a
      p.was.y = p.y
      if (p.mode === 'away') continue
      const k = Math.floor(p.x / 3) * 1000 + Math.floor(p.z / 3)
      const c = this.cells.get(k)
      if (!c) {
        const own = [p]
        this.cells.set(k, own)
        this.busy.push(own)
      } else if (c.push(p) === 1) this.busy.push(c)
    }
    this.onRoad.length = 0
    for (let i = 0; i < people.length; i++) {
      const p = people[i]
      if (p.mode === 'away') continue
      // far away nobody can tell, so do it by halves
      const far = Math.abs(p.x - this.eye.x) > 78 || Math.abs(p.z - this.eye.z) > 78
      if (far && !p.road && (this.tick + i) % 4) continue
      const h = far && !p.road ? dt * 4 : dt
      p.t += h
      if ((this.tick + i) % 6 === 0 || (far && (this.tick + i) % 24 === 0)) this.think(p)
      this.live(p, h)
      if (under(p.x, p.z) === ROAD || p.mode === 'cross') this.onRoad.push(p)
    }
    for (const f of this.scripts) f(dt)
    this.alight()
    this.untangle()
    for (let np = 0; np < people.length; np++) {
      const p = people[np]
      if (p.mode === 'away') continue
      // somebody who keeps still stays as they are
      if (p.mode === 'rest' && p.v < 0.01 && p.lift <= 0 && p.rise <= 0 && (this.tick + p.id) % 24) continue
      const mx = p.x - p.was.x, mz = p.z - p.was.z
      const v = Math.hypot(mx, mz) / dt
      p.v += (Math.min(9, v) - p.v) * Math.min(1, dt * 9)
      p.phase += (Math.PI * 2 * p.v * dt) / (Math.max(0.35, stride(p.v)) * p.size)
      if (p.lift > 0 || p.rise > 0) {
        p.lift = Math.max(0, p.lift + p.rise * dt)
        p.rise = p.lift > 0 ? p.rise - 9.8 * dt : 0
      }
      const floor = p.z < C.NORTH ? (p.mode === 'rest' && p.seat ? (p.seat.base ?? 0) + 0.11 : lift(p.x, p.z) + (under(p.x, p.z) === ROAD ? 0.07 : 0.11)) : p.mode === 'rest' && p.seat?.high ? 0.1 : p.x < C.coast(p.z) + 0.8 && this.ledge(p.x, p.z) ? 0.72 : under(p.x, p.z) === ROAD ? 0.07 : 0.11
      p.y += (floor - p.y) * Math.min(1, dt * 12)
    }
    this.traffic.walkers = this.onRoad
    this.recycle(movers[this.tick % movers.length])
    this.recycle(movers[(this.tick * 7 + 3) % movers.length])
  }

  private live(p: Person, dt: number) {
    const { r } = this
    if (this.wary(p, dt)) {
      this.shift(p, p.vx * dt, p.vz * dt)
      this.face(p, Math.atan2(p.vz, p.vx), dt, 14)
      return
    }
    const brisk = p.body === DOG ? 'trot' : 'walk'
    switch (p.mode) {
      case 'walk': {
        const q = p.pal
        if (q && q.pal !== p) {
          // keeping step with a friend
          if (q.mode === 'away' || q.mode === 'flee' || q.mode === 'seek' || q.mode === 'hail' || Math.hypot(q.x - p.x, q.z - p.z) > 9) {
            p.pal = null
            this.resume(p)
            break
          }
          p.road = q.road
          const tx = q.x - Math.sin(q.a) * 0.62 * p.bias + q.vx * 0.5
          const tz = q.z + Math.cos(q.a) * 0.62 * p.bias + q.vz * 0.5
          const d = Math.hypot(tx - p.x, tz - p.z)
          const keep = p.bias
          this.go(p, tx, tz, d < 0.12 ? 0 : clamp(d * 2.2, 0, Math.max(1.4, q.v * 1.7 + 0.4)), dt)
          p.bias = keep
        } else {
          p.pal = null
          const d = this.go(p, p.tx, p.tz, p.pace, dt)
          const past = (p.tx - p.x) * (p.tx - p.at.x) + (p.tz - p.z) * (p.tz - p.at.z) < 0
          if (d < 0.8 || (past && d < 2.4)) this.choose(p)
          p.stuck = p.v < p.pace * 0.3 ? p.stuck + dt : 0
          if (p.stuck > 2.5) {
            // try going round the other way, and if that fails go back
            p.bias *= -1
            p.stuck = 0
            if (r() < 0.5) {
              const back = p.at
              p.at = p.next.to
              this.head(p, { to: back, kerb: 0 })
            }
          }
        }
        p.act = p.v > 0.12 ? brisk : 'stand'
        if (p.v > 0.12) this.face(p, Math.atan2(p.vz, p.vx), dt)
        break
      }
      case 'wait': {
        const d = this.go(p, p.tx, p.tz, d2(p) > 0.3 ? p.pace : 0, dt)
        p.act = p.v > 0.15 ? brisk : 'stand'
        const { to } = p.next
        const across = Math.atan2(to.z - p.at.z, to.x - p.at.x)
        this.face(p, p.v > 0.3 ? Math.atan2(p.vz, p.vx) : across, dt)
        if (d > 0.6) {
          p.stuck += dt
          if (p.stuck < 4) break
        }
        p.stuck = 0
        p.left += dt
        // look right, look left, then go anyway
        if (p.stare <= 0) p.look = { x: p.x + Math.cos(across + (Math.floor(p.t / 1.1) % 2 ? 1.2 : -1.2)) * 9, z: p.z + Math.sin(across + (Math.floor(p.t / 1.1) % 2 ? 1.2 : -1.2)) * 9 }
        if (p.left > 0.7 && (this.tick + p.id) % 8 === 0) {
          const bold = p.left > 7 ? 4 : p.left > 3 ? 6 : 8
          if (this.danger(p, Math.cos(across) * p.pace * 1.15, Math.sin(across) * p.pace * 1.15, bold, 0.6) > 8) {
            const l = Math.hypot(to.x - p.at.x, to.z - p.at.z)
            const t = 1 - p.next.kerb / l
            p.mode = 'cross'
            p.road = true
            p.fast = p.pace * 1.15
            p.tx = p.at.x + (to.x - p.at.x) * t - Math.sin(across) * p.ox * 0.9
            p.tz = p.at.z + (to.z - p.at.z) * t + Math.cos(across) * p.ox * 0.9
          }
        }
        break
      }
      case 'cross': {
        const back = p.fast < 0
        const d = this.go(p, back ? p.x * 2 - p.tx : p.tx, back ? p.z * 2 - p.tz : p.tz, Math.abs(p.fast), dt, 7)
        if (p.act === 'walk' && p.v < 0.12) p.act = 'stand'
        if (p.v > 0.2 && !back) this.face(p, Math.atan2(p.vz, p.vx), dt)
        if (d < 0.6 && !back) this.choose(p)
        break
      }
      case 'seek': {
        const s = p.seat!
        const d = Math.hypot(s.x - p.x, s.z - p.z)
        p.left -= dt
        p.road = under(p.x, p.z) === ROAD
        if (d > 0.14) {
          this.go(p, s.x, s.z, Math.min(p.pace, 0.25 + d * 1.6), dt)
          p.act = p.v > 0.1 ? 'walk' : 'stand'
          if (p.v > 0.1) this.face(p, Math.atan2(p.vz, p.vx), dt)
          if (p.left < 0 && !s.own) this.resume(p)
          if (p.left < 0 && s.own && this.hidden(p.x, p.z)) this.sit(p, s)
          break
        }
        p.vx = p.vz = 0
        this.face(p, s.a, dt, 5)
        p.act = 'stand'
        if (Math.abs(wrap(s.a - p.a)) < 0.1) {
          const left = s.own ? 1e9 : 14 + r() * 45
          this.sit(p, s)
          p.left = left
        }
        break
      }
      case 'rest': {
        const s = p.seat!
        p.left -= dt
        p.vx = p.vz = 0
        p.act = s.act
        if (s.circle) {
          // one talks, the others look at whoever that is
          const here = s.circle.filter((o) => o.who?.mode === 'rest')
          const turn = here[Math.floor((this.clock + Math.abs(s.circle[0].z) * 7) / 3.3) % Math.max(1, here.length)]
          if (here.length > 1) {
            if (s.act === 'talk') p.act = turn === s ? 'talk' : 'listen'
            const to = turn === s ? here[(here.indexOf(s) + 1) % here.length] : turn
            if (p.stare <= 0) p.look = s.act === 'photo' ? null : to.who
          } else if (s.act === 'talk') p.act = PHONE.has(p.body) ? 'text' : 'stand'
          if (s.act === 'pose' && here.every((o) => o.act !== 'photo')) p.act = 'stand'
        } else if (s.act === 'sit' && PHONE.has(p.body) && (p.own + p.t * 0.02) % 1 < 0.5) p.hands = 'text'
        if (!(s.act === 'sit' && !s.circle)) p.hands = null
        if (p.left < 0) this.resume(p)
        break
      }
      case 'chat': {
        p.left -= dt
        const q = p.pal
        p.vx *= 0.8
        p.vz *= 0.8
        if (q) {
          const d = Math.hypot(q.x - p.x, q.z - p.z)
          if (d > 1.05 || d < 0.7) this.go(p, q.x + ((p.x - q.x) / d) * 0.85, q.z + ((p.z - q.z) / d) * 0.85, 0.7, dt)
          this.face(p, Math.atan2(q.z - p.z, q.x - p.x), dt, 5)
          p.act = p.v > 0.25 ? 'walk' : Math.floor(this.clock / 2.7 + Math.min(p.id, q.id)) % 2 === (p.id < q.id ? 0 : 1) ? 'talk' : 'listen'
        }
        if (p.left < 0 || (q && q.mode !== 'chat')) {
          p.pal = null
          const { at, next } = p
          p.act = 'stand'
          p.idle = 12 + r() * 20
          p.at = at
          this.head(p, next)
        }
        break
      }
      case 'flee': {
        p.left -= dt
        p.vx *= 0.93
        p.vz *= 0.93
        this.shift(p, p.vx * dt, p.vz * dt)
        if (p.lift <= 0) p.act = p.v > 0.3 ? brisk : 'stand'
        if (p.left > 0) break
        p.mode = 'shock'
        p.left = 0.5 + r() * 0.5
        if (p.body !== DOG && r() < 0.62) {
          p.left = 1.6 + r()
          p.shout = GRUMBLES[Math.floor(r() * GRUMBLES.length)]
        }
        break
      }
      case 'shock': {
        // and now a few words for the driver
        p.left -= dt
        p.vx = p.vz = 0
        const dx = this.cab.x - p.x, dz = this.cab.z - p.z
        this.face(p, Math.atan2(dz, dx), dt, 8)
        p.act = p.left > 1 && p.body !== DOG ? 'scold' : 'stand'
        if (p.left < 0) this.resume(p)
        break
      }
      case 'hail':
        this.hail(p, dt)
        break
      case 'board': {
        const g = p.rig
        const own = p.seat?.own
        const cab = g ?? this.cab
        p.left -= dt
        if (!own && (!g || Math.abs(g.v) > 0.6 || p.left < 0)) {
          this.resume(p)
          break
        }
        // the back door, on the left unless it is the player who stopped on the wrong side
        const c = Math.cos(cab.a), s = Math.sin(cab.a)
        const side = own ? p.bias : 1
        const x = cab.x + s * side * (cab.wide + 0.36) - c * 0.35, z = cab.z - c * side * (cab.wide + 0.36) - s * 0.35
        p.road = true
        const d = this.go(p, x, z, own ? 3.4 : 1.7, dt, own ? 9 : 5)
        p.act = p.v > 0.2 ? 'walk' : 'stand'
        this.face(p, d < 0.6 ? Math.atan2(-c * -side, s * -side) : Math.atan2(z - p.z, x - p.x), dt, 10)
        if (d < 0.32 || p.left < 0) {
          p.mode = 'away'
          p.rig = null
          if (g?.ride === 'auto') g.ride = 'share'
          if (g?.stop) g.stop.wait = 0.7
        }
        break
      }
      case 'thank': {
        // clear of the car, a wave, and off
        const { cab } = this
        p.left -= dt
        const c = Math.cos(cab.a), s = Math.sin(cab.a)
        const l = (p.z - cab.z) * c - (p.x - cab.x) * s
        const side = Math.sign(l) || 1, more = cab.wide + 1.3 - Math.abs(l)
        if (more > 0.08 && p.left > 1.4) {
          this.go(p, p.x - s * side * more, p.z + c * side * more, 1.7, dt, 9)
          p.act = 'walk'
        } else {
          p.vx = p.vz = 0
          p.act = p.left > 0.5 ? 'hail' : 'stand'
        }
        this.face(p, Math.atan2(cab.z - p.z, cab.x - p.x), dt)
        if (p.left < 0 || Math.abs(cab.v) > 0.5) this.resume(p)
      }
    }
  }

  private hail(p: Person, dt: number) {
    const d = Math.hypot(p.tx - p.x, p.tz - p.z)
    p.left -= dt
    if (d > 0.25) {
      this.go(p, p.tx, p.tz, Math.min(p.pace, d * 2 + 0.2), dt)
      p.act = 'walk'
      if (p.v > 0.1) this.face(p, Math.atan2(p.vz, p.vx), dt)
    } else {
      p.vx = p.vz = 0
      // face whatever comes
      const road = C.nearestRoad(p.x, p.z)
      const out = Math.atan2(road.z - p.z, road.x - p.x)
      const from = out + 0.75
      this.face(p, from, dt, 5)
      p.act = p.rig ? 'stand' : 'hail'
      if (!p.rig && (this.tick + p.id) % 12 === 0)
        for (const g of this.traffic.rigs) {
          if ((g.ride !== 'auto' && g.ride !== 'taxi') || g.stop || g.way[0].kind !== 'road' || g.ghost) continue
          const dx = p.x - g.x, dz = p.z - g.z
          const f = dx * Math.cos(g.a) + dz * Math.sin(g.a)
          const l = dx * Math.sin(g.a) - dz * Math.cos(g.a)
          if (f < 7 + g.v || f > 32 || l < 1 || l > 7 || g.s + f > g.way[0].long - 6) continue
          g.stop = { s: g.s + f + 0.35, wait: 7 }
          p.rig = g
          p.left = Math.max(p.left, 9)
          break
        }
      const g = p.rig
      if (g) {
        p.look = g
        p.stare = 0.5
        if (!g.stop) p.rig = null
        else if (g.v < 0.1 && Math.hypot(g.x - p.x, g.z - p.z) < 5) {
          p.mode = 'board'
          p.left = 5
        }
      }
    }
    if (p.left < 0 && p.mode === 'hail') {
      if (p.rig?.stop) p.rig.stop.wait = 0
      this.resume(p)
    }
  }

  /** Passengers get out where they asked to. */
  private alight() {
    for (const g of this.traffic.rigs) {
      if (!g.stop || g.v !== 0 || g.stop.out || (g.ride !== 'share' && g.ride !== 'bus' && g.ride !== 'taxi')) continue
      if (Math.abs(g.stop.s - g.s) > 0.9 || this.movers.some((p) => p.rig === g)) continue
      const p = this.movers.find((q) => q.mode === 'away' && !q.seat) ?? this.movers.find((q) => !q.seat && q.body !== DOG && q.mode === 'walk' && Math.hypot(q.x - this.eye.x, q.z - this.eye.z) > 110 && this.hidden(q.x, q.z))
      g.stop.out = true
      if (!p) continue
      const c = Math.cos(g.a), s = Math.sin(g.a)
      const back = g.ride === 'bus' ? 3.4 : 0.4
      const x = g.x + s * (g.wide + 0.4) - c * back, z = g.z - c * (g.wide + 0.4) - s * back
      if (under(x, z) === WALL || this.full(x, z, 0.6, p)) continue
      this.rise(p)
      this.rouse(p)
      Object.assign(p, { x, z, a: g.a - Math.PI / 2, y: 0.07, v: 0, vx: 0, vz: 0, pal: null, look: null })
      Object.assign(p.was, { x, z, a: p.a, y: p.y })
      this.resume(p)
      if (g.ride === 'share') g.ride = 'auto'
    }
  }

  /** Nobody ever stands inside anybody else. */
  private untangle() {
    const set = (p: Person) => p.mode === 'rest' || p.mode === 'away'
    const part = (p: Person, q: Person) => {
      const dx = p.x - q.x, dz = p.z - q.z
      const room = p.fat + q.fat - 0.02
      const d2 = dx * dx + dz * dz
      const d = Math.sqrt(d2)
      const [ux, uz] = d > 0.001 ? [dx / d, dz / d] : [Math.cos(p.id), Math.sin(p.id)]
      // whoever is on the way to their own place on the wall may brush past
      if (p.mode === 'seek' && set(q) && p.seat && Math.hypot(p.seat.x - p.x, p.seat.z - p.z) < 0.8) return
      const deep = room - d
      const nudge = (o: Person, k: number) => {
        const x = o.x + ux * k, z = o.z + uz * k
        if ((this.open(x, z, o.road || under(o.x, o.z) === ROAD, true) || under(o.x, o.z) === WALL) && !this.inWay(o, x, z)) {
          o.x = x
          o.z = z
          return true
        }
        return false
      }
      if (set(q)) nudge(p, deep)
      else {
        const a = nudge(p, deep / 2)
        const b = nudge(q, a ? -deep / 2 : -deep)
        if (a && !b) nudge(p, deep / 2)
      }
    }
    for (let pass = 0; pass < 2; pass++)
      for (let np = 0; np < this.awake.length; np++) {
        const p = this.awake[np]
        if (set(p)) continue
        for (let i = -1; i <= 1; i++)
          for (let j = -1; j <= 1; j++) {
            const some = this.about(p.x + i * 3, p.z + j * 3)
            if (!some) continue
            for (let nq = 0; nq < some.length; nq++) {
              const q = some[nq]
              if (q === p || q.mode === 'away' || (!set(q) && q.id < p.id)) continue
              // hardly anybody is this close, so look before going into it
              const room = p.fat + q.fat - 0.02
              if (Math.abs(p.x - q.x) < room && Math.abs(p.z - q.z) < room && (p.x - q.x) ** 2 + (p.z - q.z) ** 2 <= room * room) part(p, q)
            }
          }
      }
  }

  /** The player has turned up somewhere new. */
  gather() {
    this.wake()
    for (const p of this.movers) {
      if (p.seat?.own || p.mode === 'cue' || p.mode === 'board') continue
      const d = Math.hypot(p.x - this.eye.x, p.z - this.eye.z)
      const near = p.mode !== 'away' && d < 115
      if (near && this.out <= this.room && Math.hypot(p.x - this.cab.x, p.z - this.cab.z) > 5) continue
      if (this.out >= this.room) {
        this.leave(p)
        if (near) this.out--
        continue
      }
      if (near) this.out--
      this.drop(
        p,
        (x, z) => {
          const e = Math.hypot(x - this.eye.x, z - this.eye.z)
          return e < 108 && Math.hypot(x - this.cab.x, z - this.cab.z) > 6
        },
        this.r() < 0.6,
      )
    }
  }

  /** Keep the town busy around the player: people who are far off and out of sight turn up somewhere nearer. */
  private recycle(p: Person) {
    if (p.seat?.own || p.mode === 'cue' || p.mode === 'board') return
    const d = Math.hypot(p.x - this.eye.x, p.z - this.eye.z)
    if (p.mode !== 'away' && (d < 122 || !this.hidden(p.x, p.z))) return
    if (this.out >= this.room + (p.mode === 'away' ? 0 : 1)) return this.leave(p)
    if (p.mode !== 'away' && d < AWAKE) this.out--
    this.drop(
      p,
      (x, z) => {
        const e = Math.hypot(x - this.eye.x, z - this.eye.z)
        return e > 24 && e < 110 && this.hidden(x, z)
      },
      this.r() < 0.6,
    )
  }
}
const d2 = (p: Person) => Math.hypot(p.tx - p.x, p.tz - p.z)
