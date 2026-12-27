import * as THREE from 'three'
import { Blocks } from '../shared/kit'
import type * as C from './city'
import { airliner, RUNWAY } from './juhu'

/* Both airports at work. Every plane comes down from the north, rolls out, taxies to its gate, waits, is pushed
   back, taxies out again and takes off, and no two of them ever want the same bit of tarmac at once. */

export interface Airline {
  name: string
  flight: string
  to: string
  tail: string
  ink: string
}
const line = (name: string, flight: string, to: string, tail: string, ink = tail): Airline => ({ name, flight, to, tail, ink })

export interface Field {
  id: string
  name: string
  /** The middle of the runway, the taxiway and the gates, as places on the x axis. */
  run: number
  taxi: number
  gate: number
  /** How much further south it is than Mumbai's. */
  dz: number
  out: C.P
  fleet: Airline[]
}
const GATES = [-740, -700, -660, -620]
export const FIELDS: Field[] = [
  {
    id: 'mumbai', name: 'Mumbai airport', run: RUNWAY, taxi: RUNWAY + 20, gate: 104, dz: 0, out: { x: 173.4, z: -676 },
    fleet: [line('IndiGo', '6E 204', 'Delhi', '#27348b'), line('Air India', 'AI 131', 'London', '#c8102e'), line('Akasa Air', 'QP 1102', 'Bengaluru', '#f26a1b', '#4b1e78'), line('Emirates', 'EK 501', 'Dubai', '#c60c30', '#a8874a')],
  },
  {
    id: 'navi', name: 'Navi Mumbai airport', run: 1590, taxi: 1552, gate: 1508, dz: 350, out: { x: 1434, z: -326 },
    fleet: [line('IndiGo', '6E 812', 'Goa', '#27348b'), line('Akasa Air', 'QP 1318', 'Ahmedabad', '#f26a1b', '#4b1e78'), line('Air India Express', 'IX 1215', 'Kochi', '#ef6a2f', '#12777a'), line('SpiceJet', 'SG 815', 'Jaipur', '#e4202c')],
  },
]

export interface Air extends C.P {
  y: number
  /** Heading on the map, nose up, and wing down. */
  a: number
  nose: number
  roll: number
  speed: number
  /** What it is doing, for the board and for whoever is aboard. */
  doing: 'landing' | 'arriving' | 'gate' | 'leaving' | 'takeoff'
  left: number
}

/* ---------- moving about on the ground ---------- */

interface Dot extends C.P {
  s: number
  a: number
  /** Seconds from the start, and how fast by then. */
  t: number
  v: number
}
/** A line through these corners, rounded off, driven at `pace` but gently through the bends and up to `last` at the end. */
function track(p: [number, number, number?][], pace: number, first = 0, last = 0): Dot[] {
  const raw: C.P[] = [{ x: p[0][0], z: p[0][1] }]
  for (let i = 1; i + 1 < p.length; i++) {
    const [[ax, az], [bx, bz, r = 12], [cx, cz]] = [p[i - 1], p[i], p[i + 1]]
    const [u, v] = [Math.hypot(ax - bx, az - bz), Math.hypot(cx - bx, cz - bz)]
    const from = { x: bx + ((ax - bx) / u) * r, z: bz + ((az - bz) / u) * r }
    const to = { x: bx + ((cx - bx) / v) * r, z: bz + ((cz - bz) / v) * r }
    for (let k = 0; k <= 10; k++) {
      const t = k / 10
      const [e, f, g] = [(1 - t) ** 2, 2 * t * (1 - t), t * t]
      raw.push({ x: from.x * e + bx * f + to.x * g, z: from.z * e + bz * f + to.z * g })
    }
  }
  const end = p[p.length - 1]
  raw.push({ x: end[0], z: end[1] })
  const out: Dot[] = []
  const STEP = 1
  let [i, done, all] = [0, 0, 0]
  for (let k = 0; k + 1 < raw.length; k++) all += Math.hypot(raw[k + 1].x - raw[k].x, raw[k + 1].z - raw[k].z)
  const n = Math.ceil(all / STEP)
  for (let k = 0; k <= n; k++) {
    const s = (all * k) / n
    let d = Math.hypot(raw[i + 1].x - raw[i].x, raw[i + 1].z - raw[i].z)
    while (i < raw.length - 2 && done + d < s) {
      done += d
      i++
      d = Math.hypot(raw[i + 1].x - raw[i].x, raw[i + 1].z - raw[i].z)
    }
    const w = Math.min(1, (s - done) / (d || 1))
    out.push({ x: raw[i].x + (raw[i + 1].x - raw[i].x) * w, z: raw[i].z + (raw[i + 1].z - raw[i].z) * w, s, a: 0, t: 0, v: pace })
  }
  out.forEach((q, k) => {
    const [a, b] = [out[Math.max(0, k - 2)], out[Math.min(n, k + 2)]]
    q.a = Math.atan2(b.z - a.z, b.x - a.x)
  })
  out.forEach((q, k) => {
    const [a, b] = [out[Math.max(0, k - 2)], out[Math.min(n, k + 2)]]
    q.v = Math.min(pace, 0.42 / (Math.abs(wrap(b.a - a.a)) / (b.s - a.s) + 1e-4))
  })
  out[0].v = Math.max(first, 0.4)
  out[n].v = Math.max(last, 0.4)
  const gap = all / n
  for (let k = 1; k <= n; k++) out[k].v = Math.min(out[k].v, Math.sqrt(out[k - 1].v ** 2 + 2 * 1.1 * gap))
  for (let k = n - 1; k >= 0; k--) out[k].v = Math.min(out[k].v, Math.sqrt(out[k + 1].v ** 2 + 2 * 1.3 * gap))
  for (let k = 1; k <= n; k++) out[k].t = out[k - 1].t + (2 * gap) / (out[k].v + out[k - 1].v)
  return out
}
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a))
/** Where it has got to after so many seconds. */
function along(p: Dot[], t: number) {
  let [lo, hi] = [0, p.length - 1]
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1
    if (p[mid].t <= t) lo = mid
    else hi = mid
  }
  const [u, v] = [p[lo], p[hi]]
  const w = Math.min(1, Math.max(0, (t - u.t) / (v.t - u.t || 1)))
  return { x: u.x + (v.x - u.x) * w, z: u.z + (v.z - u.z) * w, a: u.a + wrap(v.a - u.a) * w, speed: u.v + (v.v - u.v) * w }
}
const ease = (t: number) => {
  const k = Math.min(1, Math.max(0, t))
  return k * k * (3 - 2 * k)
}
/** How high after so many metres of climbing, starting gently. */
const slope = (d: number, steep: number, soft: number) => (d <= 0 ? 0 : d < soft ? (steep * d * d) / (2 * soft) : steep * (d - soft / 2))
/** Leaving, everybody bends away to the west over the sea, clear of whoever is coming in. */
const AWAY: C.P[] = (() => {
  const out = [{ x: 0, z: 0 }]
  for (let d = 5; d <= 1500; d += 5) {
    const a = -Math.PI / 2 - bend(d)
    const p = out[out.length - 1]
    out.push({ x: p.x + Math.cos(a) * 5, z: p.z + Math.sin(a) * 5 })
  }
  return out
})()
function bend(d: number) {
  return 0.62 * ease((d - 170) / 420)
}

/* ---------- the day of one plane ---------- */

const [TOUCH, STOP] = [-770, -525]
const [IN, ROLL, LEAVE, HOLD, RUN, OUT] = [20, 7.2, 318, 3, 9.6, 19]
const TAXI = 11
/** The player's own plane joins the queue this far into the approach. */
const JOIN = 6
/** One comes in and one goes out in every slot. LEAVE is 62 past a slot, when the runway and the taxiway are both clear. */
const SLOT = 128
export const ROUND = SLOT * GATES.length

interface Gate {
  home: C.P
  face: number
  arrive: Dot[]
  push: Dot[]
  leave: Dot[]
}
const gates = (f: Field): Gate[] =>
  GATES.map((g) => {
    const z = g + f.dz
    const side = Math.sign(f.gate - f.taxi)
    const at = (v: number) => v + f.dz
    return {
      home: { x: f.gate, z },
      face: side > 0 ? 0 : Math.PI,
      arrive: track([[f.run, at(STOP)], [f.run, at(-506), 10], [f.taxi, at(-506), 10], [f.taxi, z, 16], [f.gate, z]], TAXI, 8),
      // backwards, tail first, until it faces south
      push: track([[f.gate, z], [f.taxi, z, 16], [f.taxi, z - 20]], 4.5),
      leave: track([[f.taxi, z - 20], [f.taxi, at(-484), 9], [f.run, at(-484), 9], [f.run, at(-505)]], TAXI),
    }
  })
const lasts = (p: Dot[]) => p[p.length - 1].t

export class Airport {
  private gates: Gate[]
  constructor(readonly field: Field) {
    this.gates = gates(field)
  }

  phase(clock: number, plane: number) {
    return (((clock - plane * SLOT + LEAVE) % ROUND) + ROUND) % ROUND
  }

  /** Where a plane is, or nothing if it is off somewhere else. */
  at(clock: number, plane: number): Air | null {
    const { field: f } = this
    const g = this.gates[plane]
    let t = this.phase(clock, plane)
    const south = Math.PI / 2
    if (t < IN) {
      const left = (IN - t) * 60
      return { x: f.run, z: TOUCH + f.dz - left, y: slope(left, 0.2, 120), a: south, nose: 0.05 + 0.06 * (1 - ease(left / 160)), roll: 0, speed: 60, doing: 'landing', left: IN - t }
    }
    t -= IN
    if (t < ROLL) return { x: f.run, z: Math.min(STOP, TOUCH + 60 * t - 3.61 * t * t) + f.dz, y: 0, a: south, nose: 0.11 * (1 - ease(t / 1.6)), roll: 0, speed: 60 - 7.2 * t, doing: 'landing', left: ROLL - t }
    t -= ROLL
    if (t < lasts(g.arrive)) return { ...along(g.arrive, t), y: 0, nose: 0, roll: 0, doing: 'arriving', left: lasts(g.arrive) - t }
    t = this.phase(clock, plane) - LEAVE
    if (t < 0) return { ...g.home, y: 0, a: g.face, nose: 0, roll: 0, speed: 0, doing: 'gate', left: -t }
    if (t < lasts(g.push)) {
      const p = along(g.push, t)
      return { ...p, a: p.a + Math.PI, y: 0, nose: 0, roll: 0, doing: 'leaving', left: 0 }
    }
    // a moment to unhook the tug
    t -= lasts(g.push) + HOLD
    if (t < lasts(g.leave)) return { ...along(g.leave, Math.max(0, t)), y: 0, nose: 0, roll: 0, doing: 'leaving', left: 0 }
    t -= lasts(g.leave)
    const start = -505 + f.dz
    if (t < RUN) return { x: f.run, z: start - 3 * t * t, y: 0, a: -south, nose: 0.17 * ease((t - RUN + 1.3) / 1.3), roll: 0, speed: 6 * t, doing: 'takeoff', left: 0 }
    t -= RUN
    if (t < OUT) return this.climb(t)
    return null
  }
  private climb(t: number): Air {
    const { field: f } = this
    const d = 57.6 * t + 0.7 * t * t
    const k = Math.min(AWAY.length - 2, Math.floor(d / 5))
    const [p, q] = [AWAY[k], AWAY[k + 1]]
    const w = d / 5 - k
    return { x: f.run + p.x + (q.x - p.x) * w, z: -505 + f.dz - 3 * RUN * RUN + p.z + (q.z - p.z) * w, y: slope(d, 0.24, 60), a: -Math.PI / 2 - bend(d), nose: 0.17, roll: 0.42 * Math.sin(Math.PI * Math.min(1, Math.max(0, (d - 170) / 420))), speed: 57.6 + 1.4 * t, doing: 'takeoff', left: 0 }
  }
  /** Seconds until this plane is `into` seconds into its round. */
  until(clock: number, plane: number, into: number) {
    return (into - this.phase(clock, plane) + ROUND) % ROUND
  }
}

export const PORTS = FIELDS.map((f) => new Airport(f))
const PLANES = PORTS.flatMap((port, p) => port.field.fleet.map((_, i) => ({ port, p, i })))
/** The airport within reach of here. */
export const atAirport = (x: number, z: number) => FIELDS.find((f) => Math.hypot(f.out.x - x, f.out.z - z) < 46)?.id ?? ''

/** Lettering along both sides, and on the tail. */
function letters(font: string) {
  const all = [...new Map(PORTS.flatMap((p) => p.field.fleet).map((l) => [l.name, l])).values()]
  const cv = document.createElement('canvas')
  ;[cv.width, cv.height] = [1024, all.length * 128]
  const c = cv.getContext('2d')!
  c.textBaseline = 'middle'
  c.textAlign = 'center'
  all.forEach((l, i) => {
    c.fillStyle = '#eef0f2'
    c.fillRect(0, i * 128, 1024, 128)
    c.fillStyle = l.ink
    c.font = `800 104px ${font}, sans-serif`
    c.fillText(l.name, 512, i * 128 + 68, 1000)
  })
  const map = new THREE.CanvasTexture(cv)
  map.colorSpace = THREE.SRGBColorSpace
  map.anisotropy = 4
  const material = new THREE.MeshStandardMaterial({ map, roughness: 0.4, metalness: 0.2 })
  const shapes = new Map(
    all.map((l, i) => {
      const g = new THREE.BufferGeometry()
      const [pos, uv, nor, idx]: number[][] = [[], [], [], []]
      const [v1, v2] = [1 - (i + 1) / all.length, 1 - i / all.length]
      for (const s of [1, -1]) {
        const n = pos.length / 3
        // wrapped a little way round the body, so nothing pokes through
        for (const y of [5.75, 6.6]) {
          const x = s * (Math.sqrt(2.1 ** 2 - (y - 4.6) ** 2) + 0.03)
          pos.push(x, y, s * 10.6, x, y, s * 3.8)
          nor.push(s, 0, 0, s, 0, 0)
        }
        uv.push(0, v1, 1, v1, 0, v2, 1, v2)
        idx.push(n, n + 1, n + 3, n, n + 3, n + 2)
      }
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
      g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
      g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3))
      g.setIndex(idx)
      return [l.name, g]
    }),
  )
  return { material, shapes }
}

/** One clock for both airports. */
export const SKY = { now: 0 }

export class Flights {
  private mesh: THREE.InstancedMesh
  private names: THREE.Mesh[]
  private shapes: Map<string, THREE.BufferGeometry>
  private boards: { cv: HTMLCanvasElement; map: THREE.CanvasTexture; said: string }[] = []
  private airlines = PLANES.map(({ port, i }) => port.field.fleet[i])
  private near = 1e9
  /** The flight the player is on. */
  trip: { from: number; to: number; plane: number; stage: 'out' | 'cruise' | 'in'; t: number } | null = null
  private way: THREE.CatmullRomCurve3 | null = null
  private span = 1

  constructor(private scene: THREE.Scene, paint: THREE.Material, private font: string) {
    const b = new Blocks()
    airliner(b, '#ffffff', undefined, true)
    this.mesh = new THREE.InstancedMesh(b.geometry(), paint, PLANES.length)
    this.mesh.frustumCulled = false
    this.mesh.castShadow = false
    this.mesh.receiveShadow = true
    PLANES.forEach((_, n) => this.mesh.setColorAt(n, new THREE.Color(this.airlines[n].tail)))
    scene.add(this.mesh)
    const { material, shapes } = letters(font)
    this.shapes = shapes
    this.names = PLANES.map((_, n) => {
      const m = new THREE.Mesh(shapes.get(this.airlines[n].name)!, material)
      m.matrixAutoUpdate = false
      scene.add(m)
      return m
    })
    for (const [x, y, z, yaw] of [[167.75, 7.2, -680, Math.PI / 2], [1445.6, 7.4, -330, -Math.PI / 2]]) {
      const cv = document.createElement('canvas')
      ;[cv.width, cv.height] = [1024, 340]
      const map = new THREE.CanvasTexture(cv)
      map.colorSpace = THREE.SRGBColorSpace
      const m = new THREE.Mesh(new THREE.PlaneGeometry(15, 5), new THREE.MeshBasicMaterial({ map, toneMapped: false }))
      m.position.set(x, y, z)
      m.rotation.y = yaw
      scene.add(m)
      this.boards.push({ cv, map, said: '' })
    }
  }

  private pose(n: number): Air | null {
    const { port, p, i } = PLANES[n]
    const { trip } = this
    if (trip && trip.stage === 'cruise' && p === trip.from && i === trip.plane) return this.cruise()
    return port.at(SKY.now, i)
  }

  private last = 0
  step(dt: number, eye: C.P) {
    SKY.now += dt
    if (this.trip) this.fly(dt)
    this.near = 1e9
    const m = new THREE.Matrix4()
    const turn = new THREE.Euler(0, 0, 0, 'YXZ')
    PLANES.forEach((_, n) => {
      const a = this.pose(n)
      const d = a ? Math.hypot(a.x - eye.x, a.z - eye.z) : 1e9
      const seen = !!a && d < 1500
      this.names[n].visible = seen && d < 420
      if (!seen) return this.mesh.setMatrixAt(n, m.makeScale(0, 0, 0))
      if (a!.speed > 1) this.near = Math.min(this.near, Math.hypot(d, a!.y))
      m.makeRotationFromEuler(turn.set(-a!.nose, Math.PI / 2 - a!.a, a!.roll)).setPosition(a!.x, a!.y + 0.17, a!.z)
      this.mesh.setMatrixAt(n, m)
      this.names[n].matrix.copy(m)
      this.names[n].matrixWorldNeedsUpdate = true
    })
    this.mesh.instanceMatrix.needsUpdate = true
    if ((this.last -= dt) > 0) return
    this.last = 1
    PORTS.forEach(({ field: f }, i) => Math.hypot(f.out.x - eye.x, f.out.z - eye.z) < 400 && this.write(i))
  }
  /** Metres to the closest plane with its engines on. */
  get noise() {
    return this.near
  }

  /** The big screen over the doors. */
  private write(i: number) {
    const { cv, map } = this.boards[i]
    const port = PORTS[i]
    const rows = port.field.fleet.map((_, k) => {
      const a = port.at(SKY.now, k)
      const l = this.airlines[i * 4 + k]
      const says = !a ? 'DEPARTED' : a.doing === 'landing' ? 'LANDING' : a.doing === 'arriving' ? 'ARRIVED' : a.doing === 'takeoff' ? 'TAKING OFF' : a.doing === 'leaving' ? 'GATE CLOSED' : a.left < 25 ? 'LAST CALL' : a.left < 95 ? 'BOARDING' : 'ON TIME'
      return [l.flight, l.name, l.to, says]
    })
    const said = JSON.stringify(rows)
    if (said === this.boards[i].said) return
    this.boards[i].said = said
    const c = cv.getContext('2d')!
    c.fillStyle = '#0c1016'
    c.fillRect(0, 0, 1024, 340)
    c.textBaseline = 'middle'
    c.fillStyle = '#ffc21f'
    c.font = `800 44px ${this.font}, sans-serif`
    c.fillText('DEPARTURES', 26, 40)
    rows.forEach((r, k) => {
      const y = 104 + k * 62
      c.font = `700 38px ${this.font}, sans-serif`
      ;[26, 200, 520, 770].forEach((x, j) => {
        c.fillStyle = j < 3 ? '#f2efe6' : r[3] === 'BOARDING' ? '#59e08a' : r[3] === 'LAST CALL' ? '#ff7a5c' : '#ffc21f'
        c.fillText(r[j], x, y, [160, 306, 236, 240][j])
      })
    })
    map.needsUpdate = true
  }

  /* ---------- with the player on board ---------- */

  /** Take the next one out. Only the clock at the airports moves on. */
  board(id: string) {
    const from = FIELDS.findIndex((f) => f.id === id)
    if (from < 0) return null
    const port = PORTS[from]
    let best = { plane: 0, wait: 1e9 }
    port.field.fleet.forEach((_, i) => {
      const wait = port.until(SKY.now, i, LEAVE - 5)
      if (wait < best.wait) best = { plane: i, wait }
    })
    SKY.now += best.wait
    this.trip = { from, to: 1 - from, plane: best.plane, stage: 'out', t: 0 }
    return this.airlines[from * 4 + best.plane]
  }
  private fly(dt: number) {
    const trip = this.trip!
    trip.t += dt
    const port = PORTS[trip.from]
    if (trip.stage === 'out') {
      const a = port.at(SKY.now, trip.plane)
      if (a && !(a.doing === 'takeoff' && a.y > 150)) return void (this.here = a)
      if (a) this.here = a
      // over the top of the city, and round to line up with the other runway
      const p = this.here
      const q = this.start(trip.to)
      const v = (x: number, z: number, y: number) => new THREE.Vector3(x, y, z)
      const east = q.x > p.x
      this.way = new THREE.CatmullRomCurve3(
        [v(p.x, p.z, p.y), v(p.x + Math.cos(p.a) * 130, p.z + Math.sin(p.a) * 130, p.y + 14), ...(east ? [v(-330, -1560, 196), v(-180, -1740, 212), v(200, -1720, 212), v(700, -1580, 212), v(1150, -1490, 206), v(1480, -1500, 192)] : [v(1150, -1260, 194), v(760, -1560, 212), v(420, -1790, 212), v(160, -1850, 194)]), v(q.x, q.z - 130, q.y + 18), v(q.x, q.z, q.y)],
        false,
        'centripetal',
      )
      this.span = this.way.getLength() / 74
      trip.stage = 'cruise'
      trip.t = 0
    }
    if (trip.stage === 'cruise') {
      this.here = this.cruise()
      if (trip.t < this.span) return
      // take over the slot of the next one due in over there, and paint it to match
      const mine = this.airlines[trip.from * 4 + trip.plane]
      const other = PORTS[trip.to]
      let best = { plane: 0, wait: 1e9 }
      other.field.fleet.forEach((_, i) => {
        const wait = other.until(SKY.now, i, JOIN)
        if (wait < best.wait) best = { plane: i, wait }
      })
      SKY.now += best.wait + 0.001
      Object.assign(trip, { stage: 'in', plane: best.plane, t: 0 })
      this.dress(trip.to * 4 + best.plane, mine)
    }
    this.here = PORTS[trip.to].at(SKY.now, trip.plane) ?? this.here
  }
  private dress(n: number, l: Airline) {
    this.airlines[n] = l
    this.mesh.setColorAt(n, new THREE.Color(l.tail))
    this.mesh.instanceColor!.needsUpdate = true
    this.names[n].geometry = this.shapes.get(l.name)!
  }
  private start(i: number) {
    const f = FIELDS[i]
    return { x: f.run, z: TOUCH + f.dz - (IN - JOIN) * 60, y: slope((IN - JOIN) * 60, 0.2, 120) }
  }
  private cruise(): Air {
    const u = Math.min(1, this.trip!.t / this.span)
    // slows down to landing speed by the end
    const [p, q, r] = [u, Math.min(1, u + 0.004), Math.min(1, u + 0.05)].map((k) => this.way!.getPointAt(k))
    const last = this.way!.getTangentAt(1)
    const a = u > 0.996 ? Math.atan2(last.z, last.x) : Math.atan2(q.z - p.z, q.x - p.x)
    const next = u > 0.94 ? a : Math.atan2(r.z - p.z, r.x - p.x)
    return { x: p.x, y: p.y, z: p.z, a, nose: 0.04, roll: Math.max(-0.5, Math.min(0.5, -wrap(next - a) * 1.6)), speed: 74, doing: 'takeoff', left: 0 }
  }
  here: Air = { x: 0, y: 0, z: 0, a: 0, nose: 0, roll: 0, speed: 0, doing: 'gate', left: 0 }

  /** Standing at the gate on the other side. */
  get there() {
    return this.trip?.stage === 'in' && this.here.doing === 'gate'
  }
  /** To the last minute of the flight. */
  skip() {
    const { trip } = this
    if (!trip) return
    if (trip.stage === 'in') SKY.now += Math.max(0, PORTS[trip.to].until(SKY.now, trip.plane, LEAVE - 190) % ROUND)
    else {
      if (trip.stage === 'out') {
        // as if it had already gone
        while ((PORTS[trip.from].at(SKY.now, trip.plane)?.y ?? 999) < 151) SKY.now += 0.5
        this.fly(0.02)
      }
      trip.t = Math.max(trip.t, this.span - 9)
    }
    this.fly(0.02)
  }
  get says() {
    const { trip, here } = this
    if (!trip) return ''
    if (trip.stage === 'cruise') return `Over ${here.x < 0 ? 'the Arabian Sea' : here.x < 420 ? 'Mira Road' : here.x < 1000 ? 'Thane' : 'Navi Mumbai'}, ${Math.round(here.y * 12) * 10} ft`
    const k = { landing: here.y > 1 ? 'Coming in to land' : 'Landed', arriving: 'Taxiing to the gate', gate: 'At the gate', leaving: here.speed > 4.6 ? 'Taxiing to the runway' : 'Leaving the gate', takeoff: here.y > 1 ? 'Climbing over the coast' : 'Taking off' }
    return k[here.doing]
  }
  get to() {
    return this.trip ? FIELDS[this.trip.to] : null
  }
  leave() {
    this.trip = null
  }
}
