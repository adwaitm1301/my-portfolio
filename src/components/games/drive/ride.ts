import * as THREE from 'three'
import { Blocks, type Wheel } from '../shared/kit'
import { AUNTY, CALLER, GIRL, LAD, MAN, STUDENT, TIFFIN, UNCLE, WOMAN, type Crowd, type Person } from './crowd'
import type { Act } from './acts'
import { ABOARD, COACH, route, TIME, type Now, type Pose, type Service } from './network'
import { DOORS, skin } from './trains'

/* Being on a train. The coach the player is in is swapped for one with an inside, and everything in it is
   kept in its own coordinates: `u` metres towards the end of the line, `v` metres to the right of that. */

const HALF = 6.7
const DOOR = 0.575
const FLOOR = 0.92
const BAYS = [[-HALF, -3.05 - DOOR], [-3.05 + DOOR, -DOOR], [DOOR, 3.05 - DOOR], [3.05 + DOOR, HALF]]
/** Nothing outside is drawn in a tunnel, and this far down nobody from the street wanders through. */
const [UNDER, DEEP] = [1, -40]
const LAMPS = 12
/** How far out from the middle of the coach the camera hangs when the player is at a door, and how far behind them. */
const [AWAY, BEHIND] = [2, 2.7]
const atDoor = (u: number, v: number) => Math.abs(v) > 0.84 && DOORS.some((d) => Math.abs(d - u) < 0.5)

/** Built like the outsides in trains.ts: along z, floor at FLOOR, and x to the left of the way it is going. */
function inside(metro: boolean) {
  const b = new Blocks()
  const wall = metro ? '#eef1f2' : '#e6dfd0'
  const trim = metro ? '#12897f' : '#56307f'
  b.finish(0.7).box(0, FLOOR - 0.1, 0, 2.94, 0.1, HALF * 2, metro ? '#6d747b' : '#5a4e4a')
  b.finish(0.95, 0, 0.42).box(0, 3.02, 0, 2.94, 0.08, HALF * 2, metro ? '#f2f3f2' : '#e6d9bf')
  // light along the ceiling, and fans in the older ones
  b.finish(0.4, 0, 2.2)
  for (const s of [-1, 1]) for (let z = -6; z <= 6; z += 2) b.box(s * 0.72, 2.98, z, 0.16, 0.04, 1.5, '#fff6e2')
  b.finish(0.4, 0.5)
  if (!metro)
    for (const z of [-4.8, -1.6, 1.6, 4.8]) {
      b.add(new THREE.TorusGeometry(0.2, 0.012, 5, 14), '#8f9496', new THREE.Matrix4().makeRotationX(Math.PI / 2).setPosition(0, 2.86, z))
      for (const a of [0, 2.1, 4.2]) b.box(Math.cos(a) * 0.09, 2.86, z + Math.sin(a) * 0.09, 0.17, 0.01, 0.07, '#a9adb0', a)
    }
  for (const s of [-1, 1]) {
    const x = s * 1.44
    for (const [a, c] of BAYS) {
      const [mid, long] = [(a + c) / 2, c - a]
      b.finish(0.8, 0, 0.3).box(x, FLOOR, mid, 0.07, 0.72, long, wall).box(x, 2.5, mid, 0.07, 0.54, long, wall).box(x - s * 0.04, FLOOR + 0.68, mid, 0.03, 0.05, long, trim)
      const n = long > 2.4 ? 2 : 1
      for (let i = 0; i <= n; i++) b.box(x, 1.6, a + 0.05 + (i * (long - 0.1)) / n, 0.07, 0.94, 0.1, wall)
      if (metro) {
        // a bench along the wall
        b.finish(0.4, 0.1).box(s * 1.16, FLOOR + 0.4, mid, 0.44, 0.07, long - 0.2, '#1f9c92').box(s * 1.38, FLOOR + 0.47, mid, 0.05, 0.42, long - 0.2, '#1f9c92').box(s * 1.16, FLOOR, mid, 0.36, 0.4, long - 0.5, '#aeb5ba')
      } else {
        // bars across the window, and slatted seats facing each other
        b.finish(0.35, 0.8)
        for (let k = 0; k < 3; k++) b.box(x, 1.76 + k * 0.24, mid, 0.03, 0.03, long, '#8e9296')
        for (const [z, back] of long > 2.4 ? [[a + 0.5, -1], [c - 0.5, 1]] : [[mid + 0.3, 1]]) {
          b.finish(0.5, 0, 0.05).box(s * 0.96, FLOOR + 0.4, z, 0.88, 0.06, 0.44, '#3f7f86').box(s * 0.96, FLOOR + 0.46, z + back * 0.21, 0.88, 0.5, 0.05, '#3f7f86').box(s * 0.96, FLOOR, z, 0.08, 0.4, 0.36, '#7a7f82')
          b.finish(0.3, 0.85).box(s * 0.53, FLOOR + 0.9, z + back * 0.21, 0.05, 0.12, 0.06, '#d8dadd')
        }
        b.finish(0.4, 0.8).box(s * 1.2, 2.36, mid, 0.42, 0.03, long - 0.3, '#9a9ea1')
      }
      // adverts above the windows
      for (let i = 0; i < n; i++) {
        const z = a + long * ((i + 0.5) / n)
        b.finish(0.7, 0, 0.15).box(x - s * 0.045, 2.58, z, 0.012, 0.3, long / n - 0.3, ['#e9b44c', '#d9583b', '#3f7fb5', '#5f9c5a'][(i + Math.round(mid) + 40) % 4])
        b.box(x - s * 0.053, 2.68, z - 0.1, 0.01, 0.08, long / n - 0.8, '#fff8e8')
      }
    }
    for (const z of DOORS) {
      b.finish(0.8, 0, 0.3).box(x, 2.74, z, 0.07, 0.3, DOOR * 2, wall)
      b.finish(0.4, 0.3).box(s * 1.3, FLOOR + 0.002, z, 0.3, 0.008, DOOR * 2, '#f1c933')
      b.finish(0.25, 0.85)
      for (const o of [-1, 1]) b.add(new THREE.CylinderGeometry(0.02, 0.02, 2.06, 6), metro ? '#e6b422' : '#d8dadd', new THREE.Matrix4().setPosition(s * 1.28, FLOOR + 1.03, z + o * (DOOR + 0.06)))
      if (!metro && z) b.add(new THREE.CylinderGeometry(0.025, 0.025, 2.06, 8), '#d8dadd', new THREE.Matrix4().setPosition(s * 0.62, FLOOR + 1.03, z))
    }
    // a rail to hold, with a row of handles
    b.finish(0.3, 0.8).box(s * 0.5, 2.94, 0, 0.03, 0.03, HALF * 2 - 0.6, '#d8dadd')
    for (let z = -6; z <= 6; z += 0.6) {
      b.finish(0.8).box(s * 0.5, 2.78, z, 0.018, 0.16, 0.025, '#3a3a40')
      b.finish(0.4).add(new THREE.TorusGeometry(0.06, 0.012, 5, 10), metro ? '#12897f' : '#f0ece2', new THREE.Matrix4().makeRotationY(Math.PI / 2).setPosition(s * 0.5, 2.72, z))
    }
  }
  for (const s of [-1, 1]) {
    b.finish(0.8, 0, 0.3).box(0, FLOOR, s * HALF, 2.94, 2.14, 0.08, wall)
    b.finish(0.4, 0.3).box(0, FLOOR, s * (HALF - 0.05), 0.9, 1.95, 0.03, metro ? '#c9d0d4' : '#8d7a60')
    b.finish(0.1, 0.4).box(0, FLOOR + 1.1, s * (HALF - 0.07), 0.5, 0.6, 0.02, '#1b2229')
  }
  return b.geometry()
}

/** The half of every sliding door on one side that goes one way. */
function leaves(side: number, way: number) {
  const b = new Blocks()
  for (const z of DOORS) {
    const at = z + (way * DOOR) / 2
    const x = side * 1.44
    b.finish(0.3, 0.5).box(x, FLOOR, at, 0.05, 0.75, DOOR, '#c3cad0').box(x, 2.45, at, 0.05, 0.3, DOOR, '#c3cad0')
    for (const o of [-1, 1]) b.box(x, 1.6, at + o * (DOOR / 2 - 0.04), 0.05, 0.9, 0.08, '#c3cad0')
  }
  return b.geometry()
}

function tube() {
  const b = new Blocks()
  const long = 170
  b.finish(0.95)
  for (const s of [-1, 1]) {
    b.box(s * 2.75, -0.2, 0, 0.3, 4.6, long, '#3a3532')
    b.finish(0.8, 0.2).box(s * 2.56, 1.2, 0, 0.06, 0.08, long, '#1c1b1d').box(s * 2.56, 1.45, 0, 0.06, 0.05, long, '#8a3b2c').finish(0.95)
    b.box(0, -0.2, (s * long) / 2, 6, 4.8, 0.3, '#050506')
  }
  b.box(0, 4.3, 0, 5.8, 0.3, long, '#2c2826').box(0, -0.3, 0, 5.8, 0.3, long, '#26221f')
  for (let z = -long / 2 + LAMPS / 2; z < long / 2; z += LAMPS) {
    b.finish(0.4, 0, 4).box(2.54, 2.7, z, 0.08, 0.22, 0.9, '#ffd9a0')
    b.finish(0.95).box(-2.58, 0, z, 0.1, 4.3, 0.5, '#4a4440').box(2.58, 0, z + LAMPS / 2, 0.1, 4.3, 0.5, '#4a4440')
  }
  return b.geometry()
}

/** Where everybody else is. */
const SPOTS: [u: number, v: number, a: number, act: Act][] = [
  [5.9, 0.95, -Math.PI, 'sit'], [5.9, -0.85, -Math.PI, 'sit'], [-1.05, 1, 0, 'sit'], [1.05, -1, Math.PI, 'sit'], [-4.6, 0.9, 0, 'sit'],
  [3.05, 0.55, -1.2, 'stand'], [3.3, -0.5, 1.4, 'text'], [-3.1, -0.6, 0.6, 'call'], [-2.7, 0.35, -2.4, 'talk'], [-5.2, -0.2, 0.3, 'text'], [4.5, 0.05, -0.4, 'listen'], [-3.4, 0.8, 1.9, 'stand'],
]
/** The metro's seats are along the walls. */
const METRO: typeof SPOTS = [
  [2.1, 1.02, -1.57, 'sit'], [1.2, -1.02, 1.57, 'sit'], [-1.4, 1.02, -1.57, 'sit'], [5.3, 1.02, -1.57, 'sit'], [4.6, -1.02, 1.57, 'sit'],
  [3.05, 0.5, -0.8, 'stand'], [3.3, -0.45, 1.4, 'text'], [-3.1, -0.6, 0.6, 'call'], [-2.7, 0.35, -2.4, 'talk'], [-5.2, -0.1, 0.3, 'text'], [4.5, 0.05, -0.4, 'listen'], [-5.4, -1.02, 1.57, 'sit'],
]

export interface Trip {
  line: Service
  train: number
  from: number
  to: number
}
interface Say {
  /** Just pulled in, or just moved off. */
  halt(trip: Trip, stop: number): void
  leave(trip: Trip, next: number): void
  /** Standing where the player wanted to go. */
  done(): void
  /** Gone from one end of a tunnel to the other. */
  jump(): void
}

export class Ride {
  trip: Trip | null = null
  /** Anywhere from bright day to the inside of a hill. */
  dark = false
  /** Close to a tunnel mouth. */
  gloom = false
  private coaches: Record<'local' | 'metro', THREE.Group>
  private doors: THREE.Mesh[] = []
  private tunnel: THREE.Mesh
  private folk: Person[]
  private sign: { cv: HTMLCanvasElement; map: THREE.CanvasTexture; said: string }
  private u = 0
  private v = 0
  private la = 0
  private open = 1
  private stood = 0
  private last = -1
  private now!: Now
  private pose!: Pose
  /** 0 in the coach, 1 at the door with the camera outside. */
  private lean = 1
  private was = { u: 0, v: 0, la: 0, lean: 1 }

  constructor(private scene: THREE.Scene, m: THREE.Material, private crowd: Crowd, private me: Person, private font: string, private calm: boolean, private say: Say) {
    const shell = (metro: boolean) => {
      const g = new THREE.Group()
      g.add(new THREE.Mesh(inside(metro), m), new THREE.Mesh(skin(metro), m))
      g.visible = false
      scene.add(g)
      return g
    }
    this.coaches = { local: shell(false), metro: shell(true) }
    for (const side of [-1, 1]) for (const way of [-1, 1]) {
      const leaf = new THREE.Mesh(leaves(side, way), m)
      leaf.userData = { side, way }
      this.doors.push(leaf)
      this.coaches.metro.add(leaf)
    }
    this.tunnel = new THREE.Mesh(tube(), m)
    this.tunnel.visible = false
    scene.add(this.tunnel)

    const cv = document.createElement('canvas')
    ;[cv.width, cv.height] = [768, 128]
    const map = new THREE.CanvasTexture(cv)
    map.colorSpace = THREE.SRGBColorSpace
    this.sign = { cv, map, said: '' }
    const face = new THREE.PlaneGeometry(1.8, 0.3)
    const lit = new THREE.MeshBasicMaterial({ map, toneMapped: false })
    for (const g of Object.values(this.coaches)) {
      for (const s of [-1, 1]) {
        const p = new THREE.Mesh(face, lit)
        p.position.set(0, 2.72, s * (HALF - 0.12))
        if (s > 0) p.rotation.y = Math.PI
        g.add(p)
      }
    }
    for (const g of [...Object.values(this.coaches), this.tunnel]) g.traverse((o) => o.layers.enable(UNDER))
    scene.traverse((o) => (o as THREE.Light).isLight && o.layers.enable(UNDER))

    const bodies = [AUNTY, UNCLE, STUDENT, MAN, WOMAN, MAN, STUDENT, CALLER, LAD, GIRL, UNCLE, TIFFIN]
    this.folk = bodies.map((body) => {
      const p = crowd.keeper(0, 0, 0, 'stand', body)
      p.mode = 'away'
      return p
    })
  }

  /** The way there, as far as the first change. */
  static plan(from: string, to: string) {
    return route(from, to)?.map((l) => ({ line: l.line, train: 0, from: l.from, to: l.to })) ?? null
  }

  /** Get on. The clock is moved on to when the next train comes in. */
  board(trip: Trip) {
    const { line, from, to } = trip
    const { train, wait } = line.coming(TIME.now, from, line.way(from, to))
    TIME.now += wait
    this.trip = { ...trip, train }
    const coach = line.kind === 'local' ? 3 : 1
    Object.assign(ABOARD, { line, train, coach })
    for (const [kind, g] of Object.entries(this.coaches)) g.visible = kind === line.kind
    const side = line.halts[line.halts.length - 1].id === 'Bhayandar' ? 1 : -1
    // on the step of the middle door, looking the way it is going
    const ahead = line.way(from, to)
    ;[this.u, this.v, this.la] = [0, side * (line.kind === 'local' ? 1.3 : 1.12), ahead > 0 ? side * 0.3 : Math.PI - side * 0.3]
    this.lean = 1
    this.was = { u: this.u, v: this.v, la: this.la, lean: 1 }
    this.open = 1
    this.stood = 0
    this.last = from
    const spots = line.kind === 'local' ? SPOTS : METRO
    this.folk.forEach((p, i) => {
      const [, , , act] = spots[i]
      p.mode = 'rest'
      p.act = act
      p.seat!.act = act
      p.seat!.high = act === 'sit' ? 0.47 : 0
    })
    this.carry(0)
    for (const p of [...this.folk, this.me]) Object.assign(p.was, { x: p.x, z: p.z, y: p.y, a: p.a })
  }

  leave() {
    this.trip = ABOARD.line = null
    for (const g of Object.values(this.coaches)) g.visible = false
    this.tunnel.visible = false
    for (const p of this.folk) p.mode = 'away'
    this.dark = this.gloom = false
  }

  /** Straight to where the player asked to go. */
  skip() {
    const { trip } = this
    if (!trip) return
    TIME.now += trip.line.until(TIME.now, trip.train, trip.to)
    this.carry(0)
    for (const p of [...this.folk, this.me]) Object.assign(p.was, { x: p.x, z: p.z, y: p.y, a: p.a })
  }

  /** The stop it is standing at, if it is standing at one. */
  get stop() {
    return this.trip && this.now.at >= 0 ? this.now.at : -1
  }
  get next() {
    return this.trip ? this.trip.line.halts[this.now.at >= 0 ? this.now.at : this.now.next].name : ''
  }
  get speed() {
    return this.now.speed
  }

  private middle(clock: number) {
    const { line, train } = this.trip!
    const now = line.now(clock, train)
    const s = now.s + (line.kind === 'local' ? 0.5 : -0.5) * COACH
    return { now, s, pose: line.place(s) }
  }

  /** Move everybody along with the train. This goes after the crowd has had its turn. */
  private carry(dt: number) {
    const { now, pose } = this.middle(TIME.now)
    const before = this.pose
    this.now = now
    this.pose = pose
    const down = pose.dark ? DEEP : 0
    const [c, s] = [Math.cos(pose.a), Math.sin(pose.a)]
    const y = pose.y + FLOOR + down
    const set = (p: Person, u: number, v: number, a: number) => {
      Object.assign(p.was, { x: p.x, z: p.z, y: p.y, a: p.a })
      p.x = pose.x + c * u - s * v
      p.z = pose.z + s * u + c * v
      p.a = pose.a + a
      p.y = y
      if (p.seat) Object.assign(p.seat, { x: p.x, z: p.z, a: p.a, base: y - 0.11 })
    }
    const spots = this.trip!.line.kind === 'local' ? SPOTS : METRO
    this.folk.forEach((p, i) => set(p, spots[i][0], spots[i][1], spots[i][2]))
    // out over the step, not tucked in behind the door post
    const over = this.me.act === 'hang' ? this.lean * 0.26 : 0
    set(this.me, this.u, this.v + Math.sign(this.v) * over, this.la)
    if (!dt || !before) return
    // from one end of a tunnel to the other, or into it: nothing was in between
    if (Math.hypot(before.x - pose.x, before.z - pose.z) > 5 || before.dark !== pose.dark) {
      for (const p of [...this.folk, this.me]) Object.assign(p.was, { x: p.x, z: p.z, y: p.y, a: p.a })
      if (before.dark && pose.dark) this.say.jump()
    }
  }

  step(dt: number, wheel: Wheel) {
    const { trip, me } = this
    if (!trip) return
    const { turn, gas, hand } = wheel
    this.was = { u: this.u, v: this.v, la: this.la, lean: this.lean }
    this.la += turn * 2 * dt
    const v = gas > 0 ? (hand ? 2.6 : 1.5) : gas < 0 ? -1.2 : 0
    const metro = trip.line.kind === 'metro'
    const fits = (x: number, y: number) => Math.abs(x) < 6.15 && Math.abs(y) < (DOORS.some((d) => Math.abs(d - x) < 0.42) ? (metro ? 1.12 : 1.3) : metro ? 0.72 : 0.36)
    const [nu, nv] = [this.u + Math.cos(this.la) * v * dt, this.v + Math.sin(this.la) * v * dt]
    if (fits(nu, this.v)) this.u = nu
    if (fits(this.u, nv)) this.v = nv
    const door = atDoor(this.u, this.v)
    // out at the door unless they have turned to face the coach
    const hang = door && Math.sin(this.la) * Math.sign(this.v) > -0.25
    this.lean += ((hang ? 1 : 0) - this.lean) * Math.min(1, dt * 7)
    me.act = v ? 'walk' : door && !metro ? 'hang' : 'stand'
    this.carry(dt)
    me.v = Math.abs(v)
    me.phase += me.v * dt * 4.2

    const { now } = this
    const { line } = trip
    this.stood = now.at >= 0 ? this.stood + dt : 0
    if (now.at >= 0 && this.last !== now.at) {
      this.last = now.at
      this.say.halt(trip, now.at)
    } else if (now.at < 0 && this.last >= 0) {
      this.last = -1
      this.say.leave(trip, now.next)
    }
    if (now.at === trip.to && this.stood > 2.6) this.say.done()
    // the lights dip where the tunnel starts
    const ahead = line.place(this.middle(TIME.now).s + 14 * now.dir).dark
    const behind = line.place(this.middle(TIME.now).s - 10 * now.dir).dark
    this.gloom = line.kind === 'local' && (ahead !== this.pose.dark || behind !== this.pose.dark)
    this.open += ((now.at >= 0 && now.left > 1.6 ? 1 : 0) - this.open) * Math.min(1, dt * 4)
    const stop = line.halts[now.at >= 0 ? now.at : now.next]
    this.write(now.at >= 0 ? `${stop.local}  ${stop.name}` : `NEXT  ${stop.local}  ${stop.name}`)
  }

  private write(text: string) {
    const { cv, map } = this.sign
    if (text === this.sign.said) return
    this.sign.said = text
    const c = cv.getContext('2d')!
    c.fillStyle = '#0b0d10'
    c.fillRect(0, 0, 768, 128)
    c.fillStyle = '#ffb53f'
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.font = `800 64px ${this.font}, "Nirmala UI", sans-serif`
    c.fillText(text.toUpperCase(), 384, 68, 736)
    map.needsUpdate = true
  }

  /** Put the coach and the camera where they belong at this very moment. Returns how the player is turned. */
  draw(mix: number, camera: THREE.PerspectiveCamera) {
    const { trip, was } = this
    if (!trip) return 0
    const clock = TIME.was + (TIME.now - TIME.was) * mix
    const { pose, s, now } = this.middle(clock)
    this.dark = pose.dark
    const y = pose.y + (pose.dark ? DEEP : 0)
    const yaw = Math.PI / 2 - pose.a
    const coach = this.coaches[trip.line.kind]
    coach.position.set(pose.x, y, pose.z)
    coach.rotation.y = yaw
    for (const d of this.doors) d.position.z = d.userData.side > 0 ? d.userData.way * 0.54 * this.open : 0
    this.tunnel.visible = pose.dark
    if (pose.dark) {
      const slip = -(((s % LAMPS) + LAMPS) % LAMPS)
      this.tunnel.position.set(pose.x + Math.cos(pose.a) * slip, y, pose.z + Math.sin(pose.a) * slip)
      this.tunnel.rotation.y = yaw
    }
    camera.layers.set(pose.dark ? UNDER : 0)

    const [u, v, la] = [was.u + (this.u - was.u) * mix, was.v + (this.v - was.v) * mix, was.la + (this.la - was.la) * mix]
    const [cu, sv] = [Math.cos(la), Math.sin(la)]
    // inside, as far back as the coach allows
    let back = 2.5
    if (cu) back = Math.min(back, (6.45 + Math.sign(cu) * u) / Math.abs(cu))
    if (sv) back = Math.min(back, (1.27 + Math.sign(sv) * v) / Math.abs(sv))
    const close = back < 1
    if (close) back = 0
    const beside = close ? 0 : 0.28
    // at the door it is outside, level with them and a little behind, so that nothing is in the way
    const out = was.lean + (this.lean - was.lean) * mix
    const k = out * out * (3 - 2 * out)
    const side = Math.sign(v) || 1
    // a narrow screen has to look back towards the train to keep them in the picture
    const narrow = camera.aspect < 1
    const mixed = (a: number, b: number) => a + (b - a) * k
    this.me.mode = close && k < 0.5 ? 'away' : 'cue'
    const eu = mixed(u - cu * back - sv * beside * 0.5, u - cu * (narrow ? 3.6 : BEHIND))
    const ev = mixed(Math.max(-1.3, Math.min(1.3, v - sv * back + cu * beside)), side * (narrow ? 2.2 : AWAY))
    const look = la - Math.sign(cu) * side * k * (narrow ? 0.23 : 0.14)
    const at = (a: number, b: number): [number, number] => [pose.x + Math.cos(pose.a) * a - Math.sin(pose.a) * b, pose.z + Math.sin(pose.a) * a + Math.cos(pose.a) * b]
    // nobody's head right up against the lens
    const spots = trip.line.kind === 'local' ? SPOTS : METRO
    this.folk.forEach((p, i) => (p.mode = Math.hypot(spots[i][0] - eu, spots[i][1] - ev) < 1.65 ? 'away' : 'rest'))
    const [ex, ez] = at(eu, ev)
    const [tx, tz] = at(eu + Math.cos(look) * 6, ev + Math.sin(look) * 6)
    const rock = this.calm ? 0 : (Math.sin(clock * 9.1) + Math.sin(clock * 5.3)) * 0.006 * Math.min(1, now.speed / 12)
    camera.position.set(ex, y + FLOOR + 1.58 + 0.12 * k + rock, ez)
    camera.lookAt(tx, y + FLOOR + 1.2 + 0.2 * k + rock, tz)
    return pose.a + la
  }
}
