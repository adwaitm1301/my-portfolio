import * as THREE from 'three'
import { stops } from '../shared/stops'
import { Sound } from '../shared/sound'
import { Blocks, Stage, Wheel } from '../shared/kit'
import { Grove } from '../shared/grove'
import { house } from '../shared/house'
import { DUSK, sea, spot, type Look } from '../shared/look'
import { carShape, palmShape, path, place, slab, treeShape, wheelShape } from '../shared/models'
import { PHONE } from '../shared/phone'
import { clamp, rng } from '../shared/rand'
import * as C from './city'
import { collide, inertia, room, solids, touching, type Mass } from './crash'
import { slope } from './puppets'
import { Ambience } from './ambience'
import { buildDecor } from './decor'
import { buildPandal, Festival } from './festival'
import { atAirport, FIELDS, Flights } from './flights'
import { atStation, TIME, type Halt } from './network'
import { Ride, type Trip } from './ride'
import { approach, Guide, type Leg } from './route'
import { BOUND, buildStation, Station } from './station'
import { localCoach } from './trains'
import { Lines } from './lines'
import * as L from './land'
import { North } from './north'
import { OnFoot } from './walker'
import { Cast } from './cast'
import { buildLandmarks } from './landmarks'
import { AUNTY, CLERK, Crowd, GIRL, LAD, STUDENT, TIFFIN, UNCLE, type Person } from './crowd'
import { PATH, pave, taken, under } from './ground'
import { Flock, Herd, Match } from './life'
import { chair, stalls } from './stalls'
import { facing, LANES } from './lanes'
import type { Stock } from './site'
import { clash, Traffic, type Body, type Rig } from './traffic'

type Plan = Pick<Stock, 'floors' | 'water'>
export type Phase = 'intro' | 'drive' | 'card'
export interface View {
  phase: Phase
  done: number[]
  /** The fare in the back seat. */
  fare: number | null
  card: number | null
  task: string
}
interface Events {
  view(v: View): void
  say(text: string): void
  music(what: 'toggle' | 'next'): void
  map(): void
  /** Black the picture out, or bring it back. */
  dark(on: boolean): void
  /** Somebody wants to know where the trains go from here. */
  trains(from: string): void
  /** How much of the town is up, from 0 to 1. */
  growing(share: number): void
  /** The whole town is up, so the map can be drawn. */
  built(plan: Plan): void
  frame(f: { seen: ReadonlySet<string>; step: string; station: string; angle: number | null; far: number; target: string; turn: string; way: Leg[] | null; speed: number; clock: string; x: number; z: number; a: number }): void
}
const DT = 1 / 60
const STILL = { turn: 0, gas: 0, hand: false }
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a))
/** How bright the street lamps are. */
const LAMPS = 0.7
const HAZE = PHONE ? 0.0027 : 0.00165
/** The cab with its driver, in kilos. */
const KG = 1150
/** How far off things are still drawn: whole buildings, what hangs on them, and what stands on the pavement. */
const [FAR, MID, CLOSE] = PHONE ? [480, 150, 80] : [1100, 270, 140]
const palms = (seed: number) => [{ shape: palmShape(seed), reach: 75 }, { shape: palmShape(seed, 9, 2), reach: 520 }]
const trees = (seed: number) => [{ shape: treeShape(seed), reach: 60 }, { shape: treeShape(seed, 11, 1.45), reach: 210 }, { shape: treeShape(seed, 5, 2), reach: 650 }]
/** Who is waiting at which stop. */
const WAITING: Record<number, number> = { 1: GIRL, 5: LAD, 2: STUDENT, 6: CLERK, 3: UNCLE, 4: AUNTY, 8: TIFFIN, 9: LAD }

export class DriveScene extends Stage {
  readonly wheel = new Wheel()
  readonly sound = new Sound()
  private around: Ambience | null = null
  private festival: Festival
  private neon: (night: number) => void = () => {}
  private muted = false
  private seen = new Set<string>()
  private foot!: OnFoot
  private north!: North
  private ride: Ride
  private guide: Guide
  /** Which one of several to go for. It stays the same until it is picked up. */
  private pick: C.P | null = null
  /** Somebody asked for by name, out of turn. */
  private asked = 0
  private flights: Flights
  private wing = { x: 0, y: 0, z: 0, a: 0 }
  /** What is still to come after a change of trains. */
  private rest: Trip[] = []
  /** The picture is black for a moment while something is moved. */
  private cut: { t: number; act: (() => void) | null } | null = null
  /** The station within reach, looked up now and then. */
  private near2 = ''
  private look2 = 0
  private station: Station
  private coaches!: THREE.BufferGeometry[][]
  private pools!: THREE.InstancedMesh
  /** There is still some of the suburbs to put up. */
  private busy = true
  /** The player is waiting for the rest of it. */
  private keen = false
  private grown = 0
  /** The rest of the city moves in every other step, twice as far, on machines that are short of time. */
  private beat = 0
  private halved = false
  view: View = { phase: 'intro', done: [], fare: null, card: null, task: '' }

  private cab = new THREE.Group()
  // a few metres short of the first passenger, and already facing the right way
  x = C.marine(112) - 3
  z = 112
  a = -Math.PI / 2
  private vx = 0
  private vz = 0
  private y = 0
  private wet = 0
  private was = { x: 0, z: 0, a: 0, y: 0 }
  private yaw = -Math.PI / 2
  private shake = 0
  private lean = 0
  private smoke: { m: THREE.Sprite; t: number }[] = []
  private puff = 0

  private traffic = new Traffic()
  /** The taxi as everybody else sees it coming. */
  private body: Body
  private crowd: Crowd
  private cast: Cast
  private friend: Rig
  private life: { match: Match; flock: Flock; herd: Herd }
  private fares = new Map<number, Person>()
  /** Pulled over while somebody gets in or out. */
  private door: { id: number; out: boolean; t: number; open: boolean } | null = null
  private lines: Lines
  private halos!: THREE.Points
  private sea: THREE.ShaderMaterial
  private wheels: THREE.Mesh[] = []
  private roll = 0
  private beamLight: THREE.Mesh
  private rings = new Map<number, THREE.Group>()
  private goal: THREE.Group
  private pages: THREE.Mesh[] = []
  /** What there is to pick up. */
  private finds!: Record<Extract<C.Job, { kind: 'collect' }>['what'], THREE.BufferGeometry>
  private left: C.P[] = []
  private timer = 0
  private near = 0
  private hush = 0
  private moo = 0

  constructor(canvas: HTMLCanvasElement, look: Look, private font: string, private on: Events, private calm: boolean) {
    super(canvas, look, DUSK, HAZE)
    this.sea = sea(look.tex('water_n'), this.heaven.view, HAZE, DUSK)
    this.sea.uniforms.dim.value = DUSK.night
    this.ground()
    this.houses()
    this.landmarks()
    this.shade(165, -12, 325)

    const shell = new THREE.Mesh(carShape('taxi', '', false).geometry(), look.m.paint)
    const tyre = wheelShape().geometry()
    shell.receiveShadow = true
    this.cab.add(shell)
    for (const [x, z] of [[1.28, -0.76], [1.28, 0.76], [-1.24, -0.76], [-1.24, 0.76]]) {
      const w = new THREE.Mesh(tyre, look.m.paint)
      w.rotation.order = 'YXZ'
      w.position.set(x, 0.33, z)
      this.cab.add(w)
      this.wheels.push(w)
    }
    const label = (text: string, ink: string, paper: string, w: number, h: number) => {
      const cv = document.createElement('canvas')
      cv.width = 256
      cv.height = Math.round((256 * h) / w)
      const c = cv.getContext('2d')!
      c.fillStyle = paper
      c.fillRect(0, 0, 256, cv.height)
      c.fillStyle = ink
      c.font = `700 ${cv.height * 0.78}px ${font}, sans-serif`
      c.textAlign = 'center'
      c.textBaseline = 'middle'
      c.fillText(text, 128, cv.height * 0.54, 236)
      const map = new THREE.CanvasTexture(cv)
      map.colorSpace = THREE.SRGBColorSpace
      return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map, polygonOffset: true, polygonOffsetFactor: -1 }))
    }
    for (const s of [-1, 1]) {
      const sign = label('TAXI', '#1a1206', '#ffc93f', 0.6, 0.14)
      sign.position.set(-0.25 + s * 0.084, 1.565, 0)
      sign.rotation.y = (s * Math.PI) / 2
      this.cab.add(sign)
    }
    const plate = label('MH 01 AM 2029', '#15130f', '#d9a51c', 0.5, 0.11)
    plate.position.set(-2.105, 0.585, 0)
    plate.rotation.y = -Math.PI / 2
    this.cab.add(plate)
    this.scene.add(this.cab)
    // headlights on the road
    const pool = spot('rgba(255,214,150,0.75)', 'rgba(255,190,110,0.3)')
    this.beamLight = new THREE.Mesh(new THREE.PlaneGeometry(13, 6.4).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: pool, transparent: true, opacity: 0.5, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -6 }))
    this.beamLight.position.set(8.2, 0.12, 0)
    this.beamLight.renderOrder = 2
    this.cab.add(this.beamLight)
    const dust = spot('rgba(235,220,208,0.55)', 'rgba(225,208,196,0.3)')
    for (let i = 0; i < 22; i++) {
      const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: dust, transparent: true, depthWrite: false }))
      m.visible = false
      this.scene.add(m)
      this.smoke.push({ m, t: 0 })
    }

    this.locals()
    this.body = this.traffic.body(2.1, 0.88, 0.82)
    this.friend = this.traffic.add('car')
    this.friend.calm = true
    this.friend.top = 10.5
    this.crowd = new Crowd(this.traffic, this.body)
    for (const f of C.FARES) this.fares.set(f.id, this.waits(f))
    const flock = new Flock(this.crowd, this.body)
    this.life = { match: new Match(this.crowd), flock, herd: new Herd(this.crowd, this.traffic) }
    this.crowd.scripts.push((dt) => this.life.match.step(dt))
    this.lines = new Lines(this.scene, look.m.paint)
    this.station = new Station(this.scene, this.crowd, this.coaches, look.m.paint, this.font)
    this.festival = new Festival(this.scene, this.crowd)
    this.north = new North({ scene: this.scene, mesh: (b, far, side) => this.mesh(b, far, side), plant: (...g) => this.plant(...g) }, look, font, this.sea, this.crowd)
    this.foot = new OnFoot(this.crowd, this.wheel, (x, z, nx, nz) => this.inTheWay(x, z, nx, nz))
    this.guide = new Guide(this.scene)
    this.lamps()
    this.flights = new Flights(this.scene, look.m.paint, font)
    this.ride = new Ride(this.scene, look.m.paint, this.crowd, this.foot.body, font, calm, {
      halt: (trip, i) => {
        const h = trip.line.halts[i]
        this.sound.tone(784, 784, 0.35, 0.07)
        setTimeout(() => this.sound.tone(622, 622, 0.5, 0.07), 300)
        this.on.say(i === trip.to ? `This is ${h.name}. You get off here.` : `This is ${h.name}. F to get off.`)
      },
      leave: (trip, i) => {
        const last = i === trip.to
        const line = `Next station, ${trip.line.halts[i].name}${last ? '. This is your stop' : ''}.`
        this.on.say(line)
        if (!this.muted) this.around?.announce(line)
      },
      done: () => this.arrived(),
      jump: () => this.gather(),
    })
    this.station.arriving = (i) => {
      // only worth saying to somebody who is there to hear it
      if (this.ride.trip || this.view.phase !== 'drive' || Math.hypot(this.me.x - C.STATION_YARD.FENCE, this.me.z - 40) > 70) return
      this.sound.tone(660, 660, 0.3, 0.09)
      setTimeout(() => this.sound.tone(520, 520, 0.45, 0.09), 320)
      const line = `Platform ${i + 1}: the ${BOUND[i]} local is arriving.`
      this.on.say(line)
      if (!this.muted) this.around?.announce(line.replace(':', '.'))
    }
    this.traffic.hidden = this.crowd.hidden = this.hidden
    this.cast = new Cast(this.scene, this.crowd, this.traffic, this.life, DUSK.sun, HAZE, font)
    for (const f of C.FARES) {
      const g = this.beam(f.color, stops[f.id].name)
      g.position.set(f.at.x, 0, f.at.z)
      this.rings.set(f.id, g)
    }
    this.goal = this.beam('#fff5e2', '')
    this.goal.visible = false
    const page = new Blocks().finish(0.7, 0, 0.35).box(0, 0, 0, 1.3, 1.8, 0.04, '#fff4dc').finish(0.7)
    for (let k = 0; k < 6; k++) page.box(k % 3 === 2 ? -0.2 : 0, 0.3 + k * 0.2, 0, k % 3 === 2 ? 0.6 : 1, 0.05, 0.06, '#5b5148')
    page.box(0, 1.55, 0, 0.8, 0.12, 0.06, '#c4532c')
    const petal = new Blocks().finish(0.6, 0, 0.35).add(new THREE.SphereGeometry(1, 20, 14), (v) => (v.y < 0.3 ? '#ffcc26' : '#e63e84'), new THREE.Matrix4().makeScale(0.85, 0.95, 0.13).setPosition(0, 0.95, 0), (v) => {
      // narrow where it joined the flower, with a nick at the tip
      v.x *= 0.22 + 0.78 * Math.min(1, (v.y + 1) / 1.45)
      if (v.y > 0.7) v.y -= 0.34 * Math.max(0, 1 - Math.abs(v.x) / 0.3)
    })
    const bulb = new Blocks()
      .finish(0.35, 0, 0.8)
      .add(new THREE.LatheGeometry([[0.27, 0.56], [0.29, 0.7], [0.38, 0.88], [0.54, 1.1], [0.64, 1.36], [0.62, 1.6], [0.48, 1.84], [0.26, 1.98], [0, 2.02]].map(([x, y]) => new THREE.Vector2(x, y)), 20), '#ffd84a')
      .finish(0.4, 0.6)
      .add(new THREE.CylinderGeometry(0.1, 0.06, 0.1, 12), '#2b2a30', new THREE.Matrix4().makeTranslation(0, 0.05, 0))
    // the screw thread
    for (let k = 0; k < 6; k++) bulb.add(new THREE.CylinderGeometry(k % 2 ? 0.24 : 0.29, k % 2 ? 0.24 : 0.29, 0.08, 14), k % 2 ? '#6d7078' : '#b4b8c0', new THREE.Matrix4().makeTranslation(0, 0.14 + k * 0.08, 0))
    this.finds = { petal: petal.geometry(), page: page.geometry(), bulb: bulb.geometry() }
    for (let i = 0; i < 5; i++) {
      const m = new THREE.Mesh(this.finds.petal, look.m.paint)
      m.visible = false
      m.scale.setScalar(1.3)
      this.scene.add(m)
      this.pages.push(m)
    }
    this.wheel.onKey = (k) => {
      if (this.view.phase !== 'drive') return
      if (k === 'KeyH' && !this.foot.out) this.horn()
      if (k === 'KeyF') this.getOutOrIn()
      if (k === 'KeyT') this.askTrains()
      if (k === 'KeyR') this.reset()
      if (k === 'KeyM') this.on.music('toggle')
      if (k === 'KeyN') this.on.music('next')
      if (k === 'KeyP') this.on.map()
    }
    this.arrive()
    this.run()
    document.addEventListener('visibilitychange', this.away)
  }

  /** The picture stops by itself in a background tab, so the city's noises should too. */
  private away = () => {
    const c = this.sound.context
    if (!c) return
    if (document.hidden) {
      window.speechSynthesis?.cancel()
      void c.suspend()
    } else void c.resume()
  }

  /* ---------- building the city ---------- */

  private ground() {
    const b = new Blocks()
    const t = new Blocks()
    const r = rng(3)
    // out past the haze on every side of the whole map
    const water = new THREE.Mesh(new THREE.PlaneGeometry(5400, 5400).rotateX(-Math.PI / 2), this.sea)
    water.position.set(500, -1.6, -650)
    water.renderOrder = 2
    this.scene.add(water)

    // bare road everywhere, then pavements laid over it
    const stone = '#d8cfc6'
    for (let z = C.NORTH; z < C.SOUTH; z += 4) {
      const z2 = Math.min(z + 4, C.SOUTH)
      b.on('asphalt').quad([[C.coast(z), 0.06, z], [C.EAST, 0.06, z], [C.EAST, 0.06, z2], [C.coast(z2), 0.06, z2]], '#ffffff')
    }
    b.on('paving').floor(C.OUTSKIRTS, 0.1, '#a59d98')
    for (const p of C.PLOTS) b.floor(p, 0.1, '#a59d98')
    for (const p of C.PROMENADE) b.floor(p, 0.1, '#ecd9c0')

    // kerbs, painted black and yellow like the real ones
    t.on('paint').finish(0.8)
    const kerb = (p: C.P[], closed: boolean) => {
      let gone = 0
      p.forEach((q, i) => {
        const n = p[i + 1] ?? (closed ? p[0] : null)
        if (!n) return
        const l = Math.hypot(n.x - q.x, n.z - q.z)
        const yaw = Math.atan2(n.z - q.z, n.x - q.x)
        for (let d = 0; d < l - 0.01; ) {
          // each block runs to the next change of paint, or to the bend
          const end = Math.min(l, d + 1.5 - (gone % 1.5))
          const m = (d + end) / 2 / l
          if (end - d > 0.02 && !C.inGap(q.x + (n.x - q.x) * m, q.z + (n.z - q.z) * m)) t.box(q.x + (n.x - q.x) * m, 0.02, q.z + (n.z - q.z) * m, end - d + 0.03, 0.2, 0.26, Math.floor((gone + 0.001) / 1.5) % 2 ? '#15151a' : '#d6a72a', yaw)
          gone += end - d
          d = end
        }
      })
    }
    for (const p of C.PLOTS) kerb(p, true)
    for (const p of C.RIMS) kerb(p, false)

    // the sea wall, open where the bridge comes in
    const wall = (z: number, z2: number) => {
      const a = C.coast(z), c = C.coast(z2)
      const l = Math.hypot(c - a, z2 - z)
      const yaw = Math.atan2(z2 - z, c - a)
      b.on('plaster').box((a + c) / 2 + 0.3, 0, (z + z2) / 2, l + 0.1, 0.62, 0.7, stone, yaw).box((a + c) / 2 + 0.3, 0.62, (z + z2) / 2, l + 0.1, 0.1, 0.86, '#e9e0d4', yaw)
    }
    const gap = C.LINK_HALF + 0.65
    const ends = [C.NORTH, ...C.MOUTHS.flatMap((m) => [m - gap, m + gap]), C.SOUTH]
    for (let i = 0; i < ends.length; i += 2) {
      const n = Math.ceil((ends[i + 1] - ends[i]) / 4)
      const d = (ends[i + 1] - ends[i]) / n
      for (let k = 0; k < n; k++) wall(ends[i] + k * d, ends[i] + (k + 1) * d)
    }
    for (let z = C.NORTH; z < C.SOUTH; z += 4) {
      const z2 = Math.min(z + 4, C.SOUTH)
      const a = C.coast(z), c = C.coast(z2)
      b.on('plaster').box((a + c) / 2 - 0.2, -3, (z + z2) / 2, 4.2, 3, 0.8, '#8f867f', Math.atan2(z2 - z, c - a))
      // tetrapods, dumped the way they really are
      for (let k = 0; k < 2; k++) {
        const at = place((a + c) / 2 - 1.5 - r() * 2.6, -1.15 + r() * 0.5, z + r() * 4, r() * 6, r() * 6, r() * 6)
        if (C.atMouth(z + 2, 4)) continue
        for (let l = 0; l < 4; l++) {
          const leg = new THREE.CylinderGeometry(0.26, 0.44, 1.25, 7).translate(0, 0.6, 0)
          if (l) leg.rotateX(1.91).rotateY(l * 2.094)
          t.on('plaster').add(leg, ['#a79c92', '#94897f', '#b5aaa0'][k + (l & 1)], at)
        }
      }
    }
    b.on('plaster').box(C.EAST, -3, (C.NORTH + C.SOUTH) / 2, 0.8, 3.7, C.SOUTH - C.NORTH, '#a0968e')
    const { FENCE } = C.STATION_YARD
    b.box((C.coast(C.SOUTH) + C.EAST) / 2, -3, C.SOUTH, C.EAST - C.coast(C.SOUTH), 3.7, 0.8, '#a0968e')
    for (const [a, c] of [[C.coast(C.NORTH), C.GAPS[0][0]], [C.GAPS[0][1], C.GAPS[1][0]], [C.GAPS[1][1], FENCE], [FENCE + 61, C.EAST]]) b.box((a + c) / 2, -3, C.NORTH, c - a, 3.7, 0.8, '#a0968e')
    for (const [a, c] of [...C.GAPS, [FENCE, FENCE + 61]]) b.box((a + c) / 2, -3, C.NORTH, c - a, 3.05, 0.8, '#a0968e')

    // paint on the road: centre lines, crossings, stop lines
    t.on('paint').finish(0.55)
    const clear = (z: number, room: number) => C.STREETS.every((s) => Math.abs(s - z) > room)
    const mark = (x: number, z: number, w: number, d: number, yaw = 0) => {
      const c = Math.cos(yaw), s = Math.sin(yaw)
      t.quad([[-w, -d], [w, -d], [w, d], [-w, d]].map(([u, v]) => [x + u * c - v * s, 0.105, z + u * s + v * c]), '#d9d5cb')
    }
    const tilt = (z: number) => -Math.atan2(C.marine(z + 1) - C.marine(z - 1), 2)
    for (let z = -230; z < 200; z += 7) {
      if (!clear(z, 13)) continue
      for (const x of C.AVENUES) mark(x, z, 0.075, 1.5)
      mark(C.marine(z), z, 0.075, 1.5, tilt(z))
    }
    for (const z of C.STREETS)
      for (let x = C.marine(z) + 16; x < C.AVENUES[C.AVENUES.length - 1] - 11; x += 7) if (C.AVENUES.every((a) => Math.abs(a - x) > 13)) mark(x, z, 1.5, 0.075)
    /** Stripes from one kerb to the other. */
    const zebra = (p: C.P, q: C.P) => {
      const l = Math.hypot(q.x - p.x, q.z - p.z)
      const yaw = Math.atan2(q.z - p.z, q.x - p.x)
      const n = Math.floor((l - 0.7) / 1.25)
      for (let k = 0; k <= n; k++) {
        const t = 0.5 + ((k - n / 2) * 1.25) / l
        mark(p.x + (q.x - p.x) * t, p.z + (q.z - p.z) * t, 0.3, 1.35, yaw)
      }
    }
    for (const z of C.STREETS) {
      for (const s of [-1, 1]) {
        const y = z + s * 8.5
        if (y < -235 || y > 205) continue
        for (const x of C.AVENUES) {
          zebra({ x: x - 7, z: y }, { x: x + 7, z: y })
          mark(x + s * 3.5, z + s * 10.9, 3.4, 0.15)
        }
        zebra({ x: C.seaKerb(y), z: y }, { x: C.townKerb(y), z: y })
        const m = z + s * 10.9
        mark(C.marine(m) + s * 3.5, m, 3.4, 0.15, tilt(m))
      }
      for (const x of C.AVENUES)
        for (const s of x === C.AVENUES[C.AVENUES.length - 1] ? [-1] : [-1, 1]) {
          zebra({ x: x + s * 9.35, z: z - 6 }, { x: x + s * 9.35, z: z + 6 })
          mark(x + s * 11.75, z - s * 3, 0.15, 2.9)
        }
      const [n, m] = [z - 6, z + 6].map((y) => ({ x: C.townKerb(y) + 2.3, z: y }))
      zebra(n, m)
      mark(C.townKerb(z) + 4.7, z - 3, 0.15, 2.9)
    }
    // the ends of the roads from the suburbs, and the way across them on foot
    for (const [a, c] of C.GAPS) {
      b.on('asphalt').quad([[a, 0.115, C.NORTH], [c, 0.115, C.NORTH], [c, 0.115, -241.1], [a, 0.115, -241.1]], '#ffffff')
      for (let x = a + 0.9; x < c - 0.5; x += 1.25) t.quad([[x, 0.125, -245], [x + 0.6, 0.125, -245], [x + 0.6, 0.125, -242.2], [x, 0.125, -242.2]], '#d9d5cb')
    }
    // and one for walking along the seafront past the bridge
    for (const m of C.MOUTHS) zebra({ x: C.coast(m) + 2.6, z: m - 7 }, { x: C.coast(m) + 2.6, z: m + 7 })

    // the oval, with a match on
    const O = C.MAIDAN
    b.on('grass').quad([[O.x1, 0.12, O.z1], [O.x2, 0.12, O.z1], [O.x2, 0.12, O.z2], [O.x1, 0.12, O.z2]], '#e8e4c0')
    b.quad([[160, 0.12, -115], [195, 0.12, -115], [195, 0.12, -80], [160, 0.12, -80]], '#ffffff')
    b.on('paint').finish(0.95).quad([[71.2, 0.14, 60], [73.8, 0.14, 60], [73.8, 0.14, 76], [71.2, 0.14, 76]], '#a98659')
    for (const z of [61, 75]) for (const o of [-0.2, 0, 0.2]) b.box(72.5 + o, 0.1, z, 0.05, 0.9, 0.05, '#e6d3a8')
    b.finish(0.7).box((O.x1 + O.x2) / 2, 0, O.z1, O.x2 - O.x1, 0.9, 0.06, '#ece6da')

    // street lamps, and the halos that made people call this the Queen's Necklace
    const halo: number[] = []
    for (const { x, z } of C.LAMPS) {
      b.finish(0.45, 0.7).add(new THREE.CylinderGeometry(0.055, 0.1, 7.6, 8), '#23252b', place(x, 3.8, z)).add(new THREE.CylinderGeometry(0.04, 0.04, 2, 6), '#23252b', place(x + 0.9, 7.6, z, 0, 0, Math.PI / 2 - 0.12))
      b.finish(0.4, 0, 7).box(x + 1.75, 7.58, z, 0.62, 0.07, 0.24, '#ffd08a')
      halo.push(x + 1.75, 7.5, z)
    }
    // benches facing the sunset
    for (const { x, z, a } of C.BENCHES) {
      const at = (f: number, l: number, y: number, w: number, h: number, d: number, c: string) => t.box(x + Math.cos(a) * f - Math.sin(a) * l, y, z + Math.sin(a) * f + Math.cos(a) * l, w, h, d, c, a)
      t.on('paint').finish(0.8)
      for (const f of [-0.19, 0, 0.19]) at(f, 0, 0.5, 0.15, 0.06, 1.8, '#6a4329')
      for (const y of [0.66, 0.84]) at(0.27, 0, y, 0.05, 0.13, 1.8, '#6a4329')
      for (const l of [-0.7, 0.7]) {
        at(0, l, 0.1, 0.42, 0.4, 0.07, '#26272c')
        at(0.29, l, 0.5, 0.05, 0.48, 0.07, '#26272c')
      }
    }
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.Float32BufferAttribute(halo, 3))
    this.halos = new THREE.Points(g, new THREE.PointsMaterial({ map: spot('rgba(255,226,170,0.95)', 'rgba(255,170,80,0.18)'), size: 5.4, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }))
    this.scene.add(this.halos)
    // the patch of light under each lamp
    const glare = new THREE.MeshBasicMaterial({ map: spot('rgba(255,190,110,0.55)', 'rgba(255,165,80,0.22)'), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -5 })
    this.pools = new THREE.InstancedMesh(new THREE.PlaneGeometry(10, 10).rotateX(-Math.PI / 2), glare, C.LAMPS.length)
    C.LAMPS.forEach(({ x, z }, i) => this.pools.setMatrixAt(i, place(x + 2.2, 0.13, z)))
    this.pools.renderOrder = 2
    this.scene.add(this.pools)

    for (const i of [0, 1, 2]) this.plant(new Grove(this.look, palms(i + 1), C.PALMS.filter((_, k) => k % 3 === i)))
    const tones = ['#ffffff', '#f3e6b8', '#d8e8b4', '#ffe0a0']
    for (const i of [0, 1]) this.plant(new Grove(this.look, trees(i + 7), C.TREES.filter((_, k) => k % 2 === i).map((t) => ({ ...t, yaw: r() * 6, tone: tones[Math.floor(r() * 4)] }))))

    for (let i = 0; i < 11; i++) {
      const at = place(-30 - r() * 110, -1.75, -30 + r() * 230, 0, r() * 3, 0)
      const hull = slab(path([[-3, 1.15], [-2.7, 0.2], [1.6, 0.1], [3.4, 1.35], [2.2, 1.2]]), 1.7, 0.2, (v) => void (v.z *= 1 - Math.max(0, v.x) * 0.24))
      b.on('paint').finish(0.55).add(hull, ['#e9e3d6', '#1f5a86', '#9a2f22'][i % 3], at)
      b.add(new THREE.BoxGeometry(1.6, 1.1, 1.1).translate(-1, 1.6, 0), '#e9e3d6', at).add(new THREE.CylinderGeometry(0.04, 0.05, 4.4, 6).translate(0.4, 3, 0), '#4a3a2c', at)
    }
    this.mesh(b, FAR)
    this.mesh(t, MID, 70)
  }

  private houses() {
    const b = new Blocks(), t = new Blocks(), s = new Blocks()
    stalls(s, C.STALLS)
    chair(s)
    const r = rng(11)
    for (const h of C.HOUSES) house(b, h, r, true, t)
    this.neon = buildDecor(t, this.scene, C.HOUSES, this.font)
    this.mesh(b, FAR)
    this.mesh(t, MID, 70)
    this.mesh(s, CLOSE, 48)
  }

  private landmarks() {
    const b = new Blocks()
    const pale = '#f1ebe2'
    b.on('asphalt').strip(C.LINK, -C.LINK_HALF - 0.4, C.LINK_HALF + 0.4, 0.07, '#ffffff')
    const out = (i: number) => C.LINK[i].x < C.coast(C.LINK[i].z) - 0.5 && C.LINK[i + 1].x < C.coast(C.LINK[i + 1].z) - 0.5
    b.on('paint').finish(0.55).strip(C.LINK, -0.08, 0.08, 0.11, (i) => (i % 2 && out(i) ? '#d9d5cb' : null))
    for (const s of [-1, 1]) b.strip(C.LINK, s * 6.3 - 0.07, s * 6.3 + 0.07, 0.11, (i) => (out(i) ? '#d9d5cb' : null))
    // a pair of stout posts where each parapet meets the sea wall
    for (const m of C.MOUTHS)
      for (const s of [-1, 1]) {
        const z = m + s * (C.LINK_HALF + 0.74)
        b.on('plaster').box(C.coast(z) + 0.3, 0, z, 1.1, 1.05, 0.9, pale).box(C.coast(z) + 0.3, 1.05, z, 1.3, 0.12, 1.1, '#e9e0d4')
      }
    const cables: number[] = []
    for (let i = 0; i + 1 < C.LINK.length; i++) {
      let p = C.LINK[i]
      let q = C.LINK[i + 1]
      const ashore = (v: C.P) => v.x > C.coast(v.z) + 0.3
      if (ashore(p) && ashore(q)) continue
      // the first and last pieces are cut to start exactly at the sea wall
      const cut = (land: C.P, sea: C.P): C.P => {
        const k = (land.x - C.coast(land.z) - 0.3) / (land.x - sea.x)
        return { x: land.x + (sea.x - land.x) * k, z: land.z + (sea.z - land.z) * k }
      }
      if (ashore(p)) p = cut(p, q)
      else if (ashore(q)) q = cut(q, p)
      const t = Math.atan2(q.z - p.z, q.x - p.x)
      const l = Math.hypot(q.x - p.x, q.z - p.z) + 0.25
      const mx = (p.x + q.x) / 2, mz = (p.z + q.z) / 2
      b.on('plaster').box(mx, -1.1, mz, l, 1.15, 15.6, '#cfc6bd', t)
      for (const s of [-1, 1]) {
        const bx = mx - Math.sin(t) * s * 7.45, bz = mz + Math.cos(t) * s * 7.45
        b.box(bx, 0, bz, l, 0.72, 0.4, pale, t)
        b.on('paint').finish(0.35, 0.8).box(bx, 0.98, bz, l, 0.09, 0.09, '#9da0a6', t).box(bx, 0.7, bz, 0.09, 0.3, 0.09, '#9da0a6', t)
        b.on('plaster')
      }
      if (i % 4 === 0) for (const s of [-1, 1]) b.add(new THREE.CylinderGeometry(1, 1.15, 5, 14), '#b9afa6', place(mx - Math.sin(t) * s * 4, -3, mz + Math.cos(t) * s * 4))
    }
    for (const at of [0.33, 0.67]) {
      const i = Math.round(at * C.LINK.length)
      const p = C.LINK[i]
      const t = Math.atan2(C.LINK[i + 1].z - C.LINK[i - 1].z, C.LINK[i + 1].x - C.LINK[i - 1].x)
      const side = (o: number) => [p.x - Math.sin(t) * o, p.z + Math.cos(t) * o]
      // each leg leans in, splits the wind, and meets its twin near the top
      for (const s of [-1, 1]) {
        const joints = [[10.2, -4], [9.6, 8], [6.2, 30], [4.2, 52]]
        for (let k = 0; k < 3; k++) {
          const [o1, y1] = joints[k]
          const [o2, y2] = joints[k + 1]
          const [ax, az] = side(s * o1)
          const [bx, bz] = side(s * o2)
          const len = Math.hypot(o2 - o1, y2 - y1)
          const m = new THREE.Matrix4().lookAt(new THREE.Vector3(bx, y2, bz), new THREE.Vector3(ax, y1, az), new THREE.Vector3(Math.cos(t), 0, Math.sin(t)))
          m.setPosition((ax + bx) / 2, (y1 + y2) / 2, (az + bz) / 2)
          const w = 3 - k * 0.5
          b.on('plaster').add(slab(path([[-w / 2, -w * 0.4], [w / 2, -w * 0.4], [w / 2, w * 0.4], [-w / 2, w * 0.4]]), len + 0.7, 0.22).applyMatrix4(new THREE.Matrix4().makeRotationZ(Math.PI / 2)), pale, m)
        }
        for (let k = 1; k <= 13; k++)
          for (const way of [-1, 1]) {
            const e = C.LINK[clamp(i + way * (k + 1), 0, C.LINK.length - 1)]
            const y = 25 + k * 1.95
            const [x2, z2] = side(s * (6.2 - ((y - 30) / 22) * 2))
            cables.push(x2, y, z2, e.x - Math.sin(t) * s * 7.45, 0.7, e.z + Math.cos(t) * s * 7.45)
          }
      }
      const [ax, az] = side(0)
      b.on('plaster').box(ax, 27.4, az, 2.2, 1.7, 13, pale, t).box(ax, 49.4, az, 2, 1.8, 9, pale, t)
    }
    const wire = new THREE.BufferGeometry()
    wire.setAttribute('position', new THREE.Float32BufferAttribute(cables, 3))
    this.scene.add(new THREE.LineSegments(wire, new THREE.LineBasicMaterial({ color: '#d9c3ae', transparent: true, opacity: 0.75 })))

    // the gateway: yellow basalt, pointed arches, four turrets
    const G = C.GATE
    const stone = '#e2b274'
    const trim = '#c48f55'
    b.on('paving').quad([[161, 0.12, 158], [196, 0.12, 158], [196, 0.12, 197], [161, 0.12, 197]], '#f1d9b4')
    const front = path([[-12.6, 0], [12.6, 0], [12.6, 18.4], [-12.6, 18.4]])
    const arch = (o: number, w: number, foot: number, tip: number) => {
      const h = new THREE.Path()
      h.moveTo(o - w, 0)
      h.lineTo(o - w, foot)
      h.quadraticCurveTo(o - w * 0.92, tip - (tip - foot) * 0.32, o, tip)
      h.quadraticCurveTo(o + w * 0.92, tip - (tip - foot) * 0.32, o + w, foot)
      h.lineTo(o + w, 0)
      h.closePath()
      return h
    }
    front.holes.push(arch(0, 5.6, 8.4, 14.6), arch(-9.1, 1.7, 5, 8.4), arch(9.1, 1.7, 5, 8.4))
    b.on('plaster').add(new THREE.ExtrudeGeometry(front, { depth: 9, bevelEnabled: false, curveSegments: 14 }).translate(0, 0, -4.5), stone, place(G.x, 0, G.z, 0, Math.PI / 2))
    b.box(G.x, 18.4, G.z, 10, 0.7, 26, trim).box(G.x, 19.1, G.z, 9, 1.8, 25, stone).box(G.x, 20.9, G.z, 9.8, 0.5, 25.8, trim).box(G.x, 15.4, G.z, 9.5, 0.4, 25.6, trim)
    for (let k = -11; k <= 11; k++) for (const s of [-1, 1]) b.box(G.x + s * 4.75, 21.4, G.z + k * 1.1, 0.3, 0.75, 0.55, stone)
    b.add(new THREE.SphereGeometry(4.6, 28, 12, 0, 6.3, 0, 1.5), stone, place(G.x, 21.2, G.z, 0, 0, 0, 1, 0.72, 1))
    for (const s of [-1, 1])
      for (const o of [-1, 1]) {
        const x = G.x + o * 4.7, z = G.z + s * 6.7
        b.add(new THREE.CylinderGeometry(0.95, 1.15, 23.4, 8), stone, place(x, 11.7, z))
        for (const y of [6, 12, 18.6, 23.2]) b.add(new THREE.CylinderGeometry(1.35, 1.2, 0.45, 8), trim, place(x, y, z))
        for (let k = 0; k < 8; k++) b.add(new THREE.CylinderGeometry(0.1, 0.1, 1.5, 5), stone, place(x + Math.cos(k * 0.785) * 0.85, 24.1, z + Math.sin(k * 0.785) * 0.85))
        b.add(new THREE.SphereGeometry(1.12, 14, 9, 0, 6.3, 0, 1.6), stone, place(x, 24.8, z, 0, 0, 0, 1, 1.15, 1)).add(new THREE.ConeGeometry(0.12, 1.1, 6), trim, place(x, 26.5, z))
      }
    // light spilling up the inside of the arch
    b.on('paint').finish(0.8, 0, 2.4)
    for (const s of [-1, 1]) for (const o of [-3, 3]) b.box(G.x + o, 0.04, G.z + s * 5.2, 0.5, 0.12, 0.3, '#ffb45e')

    // the old terminus: striped stone, clock, copper domes
    const T = C.STATION
    const brick = '#c08a5e'
    b.on('plaster').box(T.x, 0, T.z, T.w, T.h, T.d, brick)
    for (const y of [4.4, 9.2, 13.6]) b.box(T.x, y, T.z, T.w + 0.7, 0.45, T.d + 0.7, '#ecdcc0')
    const windows = (x: number, y: number, w: number, h: number) => {
      const o = new THREE.Shape()
      o.moveTo(-w, 0)
      o.lineTo(w, 0)
      o.lineTo(w, h * 0.62)
      o.quadraticCurveTo(w * 0.8, h * 0.9, 0, h)
      o.quadraticCurveTo(-w * 0.8, h * 0.9, -w, h * 0.62)
      const f = T.z + T.d / 2
      b.on('plaster').add(new THREE.ShapeGeometry(o), '#f0e2c8', place(x, y - 0.15, f + 0.05, 0, 0, 0, 1.28, 1.16, 1))
      b.on('paint').finish(0.3, 0, 1.5).add(new THREE.ShapeGeometry(o), '#e89a45', place(x, y, f + 0.09))
      b.finish(0.6).box(x, y, f + 0.1, 0.09, h, 0.06, '#3a2618').box(x, y + h * 0.5, f + 0.1, w * 2, 0.08, 0.06, '#3a2618')
    }
    for (let k = -4; k <= 4; k++) {
      windows(T.x + k * 2.7, 0.4, 0.85, 3.6)
      windows(T.x + k * 2.7, 5.4, 0.7, 3.2)
      if (Math.abs(k) > 1) windows(T.x + k * 2.7, 10.1, 0.6, 2.9)
    }
    const dome = (x: number, y: number, z: number, s: number) => {
      b.on('plaster').add(new THREE.CylinderGeometry(s, s * 1.06, s * 1.5, 12), brick, place(x, y + s * 0.75, z)).add(new THREE.CylinderGeometry(s * 1.2, s * 1.1, s * 0.22, 12), '#ecdcc0', place(x, y + s * 1.55, z))
      b.on('paint').finish(0.55, 0.35).add(new THREE.SphereGeometry(s * 1.05, 18, 10, 0, 6.3, 0, 1.6), '#5f8073', place(x, y + s * 1.6, z, 0, 0, 0, 1, 1.35, 1)).add(new THREE.ConeGeometry(s * 0.12, s * 1.3, 6), '#d9b36a', place(x, y + s * 3.5, z))
    }
    b.on('plaster').box(T.x, T.h, T.z + 3, 9, 8.6, 9, brick).box(T.x, T.h + 8.4, T.z + 3, 9.8, 0.5, 9.8, '#ecdcc0')
    dome(T.x, T.h + 8.8, T.z + 3, 3.5)
    for (const s of [-1, 1]) {
      b.on('plaster').box(T.x + s * 13, 0, T.z + 8, 5, 18, 5, brick).box(T.x + s * 13, 17.8, T.z + 8, 5.7, 0.5, 5.7, '#ecdcc0')
      dome(T.x + s * 13, 18.2, T.z + 8, 1.8)
      dome(T.x + s * 7, T.h, T.z + 7.5, 0.9)
    }
    b.on('paint').finish(0.4, 0, 1.6).add(new THREE.CylinderGeometry(1.75, 1.75, 0.2, 30), '#fff0cf', place(T.x, T.h + 4.7, T.z + 7.6, Math.PI / 2))
    b.finish(0.6).box(T.x, T.h + 4.7, T.z + 7.75, 0.12, 1.4, 0.06, '#1a1512').box(T.x + 0.45, T.h + 4.64, T.z + 7.75, 0.95, 0.12, 0.06, '#1a1512').add(new THREE.TorusGeometry(1.8, 0.16, 8, 30), '#d9b36a', place(T.x, T.h + 4.7, T.z + 7.7))

    // the walled yard
    b.on('plaster')
    for (const w of C.WALLS) b.box(w.x, 0, w.z, w.w, w.h, w.d, '#b9694c').box(w.x, w.h, w.z, w.w + 0.3, 0.22, w.d + 0.3, '#e6d8c4')
    const g = C.BARRIER
    b.on('paint').finish(0.45)
    for (let k = 0; k < 8; k++) b.box(g.x, 0.95, g.z - 4.8 + k * 1.37, 0.12, 0.17, 1.37, k % 2 ? '#efe9dc' : '#c42a18')
    b.box(g.x - 0.1, 0, g.z + 5.6, 0.45, 1.25, 0.45, '#d6a72a')
    b.on('plaster').box(g.x - 1.6, 0, -90, 1.8, 2.7, 1.8, '#d9c79a').box(g.x - 1.6, 2.7, -90, 2.5, 0.18, 2.5, '#6d6660')
    b.on('paint').finish(0.2, 0, 1.4).box(g.x - 2.52, 1.2, -90, 0.05, 0.9, 1.1, '#ffc27a')

    // the elevated railway
    b.on('plaster')
    for (const p of C.PILLARS) b.add(new THREE.CylinderGeometry(0.95, 1.05, 6.8, 16), '#c9bfb5', place(p.x, 3.4, p.z)).add(slab(path([[-3.5, 7.7], [-3.5, 7.2], [-1, 6.2], [1, 6.2], [3.5, 7.2], [3.5, 7.7]]), 2, 0.1), '#c9bfb5', place(p.x, 0, p.z))
    const mid = (C.METRO.z2 + C.NORTH) / 2, long = C.METRO.z2 - C.NORTH
    b.box(C.RAIL, 7.6, mid, 6.4, 0.4, long, '#c4bbb1').box(C.RAIL, 8, mid, 8.8, 0.35, long, '#cfc6bd')
    for (const s of [-1, 1]) b.box(C.RAIL + s * 4.3, 8, mid, 0.2, 1.25, long, '#ddd4ca')
    b.on('paint').finish(0.3, 0.85)
    for (const s of [-2.9, -1.3, 1.3, 2.9]) b.box(C.RAIL + s, 8.35, mid, 0.09, 0.14, long, '#8b7a70')
    b.finish(0.45, 0.7)
    for (let z = -240; z < C.METRO.z2; z += 22) if (C.METRO.halts.every((h) => Math.abs(h - z) > 33)) b.add(new THREE.CylinderGeometry(0.07, 0.09, 6, 6), '#5b5e66', place(C.RAIL, 11.3, z)).box(C.RAIL, 14, z, 5.4, 0.08, 0.08, '#5b5e66')
    for (const s of [-2.1, 2.1]) b.box(C.RAIL + s, 13.6, mid, 0.03, 0.03, long, '#26272c')
    buildLandmarks(b, this.scene, this.font)
    buildPandal(b, this.scene, this.font)
    const small = new Blocks()
    for (const m of buildStation(b, small, this.scene, this.font)) {
      m.material = this.look.m.paint
      this.scene.add(m)
    }
    this.mesh(b, FAR)
    this.mesh(small, MID, 70)
  }

  private beam(color: string, name: string) {
    const g = new THREE.Group()
    const fade = document.createElement('canvas')
    fade.width = 4
    fade.height = 64
    const f = fade.getContext('2d')!
    const grad = f.createLinearGradient(0, 0, 0, 64)
    grad.addColorStop(0, 'rgba(255,255,255,0)')
    grad.addColorStop(1, 'rgba(255,255,255,1)')
    f.fillStyle = grad
    f.fillRect(0, 0, 4, 64)
    const glow = (o: number) => new THREE.MeshBasicMaterial({ color, map: new THREE.CanvasTexture(fade), transparent: true, opacity: o, side: THREE.DoubleSide, depthWrite: false, fog: false, blending: THREE.AdditiveBlending, toneMapped: false })
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.8, 70, 20, 1, true), glow(0.5))
    pole.position.y = 35
    const ring = new THREE.Mesh(new THREE.CylinderGeometry(4.5, 4.5, 1.5, 40, 1, true), glow(0.9))
    ring.position.y = 0.8
    const floor = new THREE.Mesh(new THREE.RingGeometry(4.25, 4.5, 48).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.9, depthWrite: false, toneMapped: false }))
    floor.position.y = 0.16
    g.add(pole, ring, floor)
    if (name) {
      const cv = document.createElement('canvas')
      cv.width = 512
      cv.height = 112
      const c = cv.getContext('2d')!
      c.font = `600 58px ${this.font}, sans-serif`
      const w = Math.min(500, c.measureText(name).width + 52)
      c.fillStyle = '#16131c'
      c.beginPath()
      c.roundRect((512 - w) / 2, 8, w, 96, 22)
      c.fill()
      c.fillStyle = color
      c.textAlign = 'center'
      c.textBaseline = 'middle'
      c.fillText(name, 256, 58, 460)
      const map = new THREE.CanvasTexture(cv)
      map.colorSpace = THREE.SRGBColorSpace
      const sign = new THREE.Sprite(new THREE.SpriteMaterial({ map, fog: false, transparent: true, toneMapped: false }))
      sign.scale.set(9, 1.97, 1)
      sign.position.y = 6.4
      g.add(sign)
    }
    this.scene.add(g)
    return g
  }

  /** Coaches for the locals at CSMT. */
  private locals() {
    // a cab at each end, and the ladies' and first class coaches in their places between
    const [cab, general, ladies, first] = (['cab', 'general', 'ladies', 'first'] as const).map((k, i) => [localCoach(k, 61 + i), localCoach(k, 61 + i, true)])
    this.coaches = [cab, general, ladies, first, general, ladies, general, cab]
  }

  /* ---------- on foot ---------- */

  /** Where the player is: in the cab, or walking. */
  private get me(): { x: number; z: number } {
    return this.foot.out ? this.foot : { x: this.x, z: this.z }
  }

  private get door_(): string {
    if (this.flights.trip) return this.flights.trip.stage === 'in' ? 'Skip to the gate' : 'Skip to landing'
    if (this.ride.trip) return this.ride.stop >= 0 ? 'Get off here' : `Skip to ${this.ride.trip.line.halts[this.ride.trip.to].name}`
    if (this.view.phase !== 'drive') return ''
    if (this.foot.out) return Math.hypot(this.foot.x - this.x, this.foot.z - this.z) < 4 ? 'Get in' : ''
    return !this.view.fare && !this.door && !this.wet && (L.lift(this.x, this.z) < 0.3 || L.inPark(this.x, this.z)) && Math.hypot(this.vx, this.vz) < 2 ? 'Get out' : ''
  }

  getOutOrIn() {
    if (this.cut) return
    if (this.flights.trip)
      return this.black(() => {
        this.flights.skip()
        this.soar(true)
      })
    if (this.ride.trip) {
      const { trip, stop } = this.ride
      if (stop >= 0) return this.black(() => this.alight(trip.line.halts[stop]))
      return this.black(() => {
        this.ride.skip()
        this.gather()
      })
    }
    const what = this.door_
    if (what === 'Get in') this.climbIn()
    if (what !== 'Get out') return
    if (!this.foot.leave({ x: this.x, z: this.z, a: this.a })) return this.on.say('No room to open the door here.')
    this.vx = this.vz = this.lean = this.spin = 0
    this.yaw = this.a
    this.sound.shot(0.12, 420, 0.09)
    this.on.say('On foot. W to walk, Space to run, F by the cab to get back in.')
  }

  /* ---------- trains ---------- */

  /** Do something while nobody can see. */
  private black(act: () => void) {
    if (this.cut) return
    this.cut = { t: 0.34, act }
    this.on.dark(true)
  }

  /** The station you could catch a train from, if you are near one and standing still. */
  private get platform() {
    if (this.view.phase !== 'drive' || this.ride.trip || this.flights.trip || this.view.fare || this.door || this.wet) return ''
    return Math.hypot(this.vx, this.vz) < 3 ? this.near2 : ''
  }
  askTrains() {
    const at = this.platform
    if (FIELDS.some((f) => f.id === at)) this.catchFlight(at)
    else if (at) this.on.trains(at)
  }
  private catchFlight(id: string) {
    this.wheel.clear()
    this.vx = this.vz = this.lean = this.spin = 0
    this.black(() => {
      const l = this.flights.board(id)
      if (!l) return
      this.foot.out = this.foot.held = true
      this.foot.body.mode = 'away'
      this.set({ task: `${l.name} ${l.flight}` })
      this.soar(true)
      this.on.say(`Welcome aboard ${l.name}. Next stop, ${this.flights.to!.name}.`)
    })
  }
  /** Keep the player's own place with the plane they are in. */
  private soar(fresh = false) {
    const { here } = this.flights
    if (fresh) this.flights.step(0, here)
    const p = this.foot.body
    const at = this.flights.here
    Object.assign(p, { x: at.x, z: at.z, a: at.a })
    Object.assign(p.was, { x: at.x, z: at.z, a: at.a })
    const w = this.wing
    // the camera trails behind and swings round after the nose
    const k = fresh ? 1 : 1 - Math.exp(-DT * 1.6)
    Object.assign(w, { x: at.x, y: at.y, z: at.z, a: w.a + wrap(at.a - w.a) * k })
    if (fresh) this.gather()
    if (this.flights.there && !this.cut) this.black(() => this.touchdown())
  }
  private touchdown() {
    const { name, out } = this.flights.to!
    this.flights.leave()
    this.on.say(`${name}. Your cab is at the kerb.`)
    this.ashore(out, name)
  }
  catchTrain(to: string) {
    const from = this.platform
    const trips = from && Ride.plan(from, to)
    if (!trips) return
    this.wheel.clear()
    this.vx = this.vz = this.lean = this.spin = 0
    this.sound.shot(0.12, 420, 0.09)
    this.black(() => {
      this.foot.out = this.foot.held = true
      this.rest = trips.slice(1)
      this.getOn(trips[0])
    })
  }
  private getOn(trip: Trip) {
    this.ride.board(trip)
    this.camera.near = 0.2
    const end = trip.line.halts[trip.line.loop ? 0 : trip.line.halts.length - 1].name
    this.set({ task: trip.line.kind === 'metro' ? trip.line.name : `${end} local` })
    this.gather()
  }
  /** Where the player was going, or where they change. */
  private arrived() {
    if (this.cut || !this.ride.trip) return
    const [next, ...rest] = this.rest
    const { trip } = this.ride
    this.black(() => {
      if (!next) return this.alight(trip.line.halts[trip.to])
      this.rest = rest
      this.getOn(next)
      this.on.say(`Changed to the ${next.line.kind === 'metro' ? 'metro' : next.line.name}.`)
    })
  }
  /** Out on the street, with the cab waiting close by. */
  private alight(h: Halt) {
    this.ride.leave()
    this.rest = []
    this.camera.near = 0.5
    this.camera.layers.set(0)
    this.ashore(h.out, h.name)
    this.on.say(`${h.name}. Your cab is waiting on the road.`)
  }
  private ashore({ x, z }: C.P, name: string) {
    this.set({ task: '' })
    const at = z < C.NORTH || x > 500 ? L.road(x, z, -Math.PI / 2) : { ...C.nearestRoad(name === 'CSMT' && z < 100 ? 342 : x, z), a: -Math.PI / 2 }
    Object.assign(this, { x: at.x, z: at.z, a: at.a, vx: 0, vz: 0, y: 0, wet: 0 })
    const face = Math.atan2(at.z - z, at.x - x)
    this.foot.put(x, z, face)
    this.yaw = face
    this.arrive()
  }

  private climbIn() {
    if (this.ride.trip) {
      this.ride.leave()
      this.rest = []
      this.foot.held = false
      this.camera.near = 0.5
      this.camera.layers.set(0)
      this.set({ task: '' })
    }
    if (this.flights.trip) {
      this.flights.leave()
      this.foot.held = false
      this.set({ task: '' })
    }
    if (!this.foot.out) return
    this.foot.enter()
    this.yaw = this.a
    this.sound.shot(0.14, 380, 0.1)
  }

  /** The parked cab and the traffic stop a walker who is heading into them. */
  private inTheWay(x: number, z: number, nx: number, nz: number) {
    const closer = (o: { x: number; z: number }, room: number) => {
      const d = Math.hypot(o.x - nx, o.z - nz)
      return d < room && d < Math.hypot(o.x - x, o.z - z)
    }
    const c = Math.cos(this.a), s = Math.sin(this.a)
    if ([1.1, -1.1].some((o) => closer({ x: this.x + c * o, z: this.z + s * o }, 1.3))) return true
    return this.traffic.rigs.some((g) => closer(g, 1.5))
  }

  /* ---------- jobs ---------- */

  private set(v: Partial<View>) {
    this.view = { ...this.view, ...v }
    this.on.view(this.view)
  }

  start() {
    this.sound.wake()
    if (this.busy) {
      this.keen = true
      return
    }
    if (!this.around && this.sound.context) this.around = new Ambience(this.sound.context)
    this.wheel.clear()
    this.settle(3)
    this.set({ phase: 'drive' })
  }

  /** One more district, and the shadows again once they are all up. */
  private grow() {
    this.busy = this.north.build()
    this.on.growing((this.grown = Math.max(this.grown, this.north.share)))
    if (this.busy) return
    pave()
    this.north.neon(DUSK.night)
    this.shade(165, -12, 325)
    this.on.built(this.north.stock)
    if (this.keen) this.start()
  }

  mute(m: boolean) {
    this.muted = this.sound.muted = m
    if (m) window.speechSynthesis?.cancel()
  }

  /** It is always early evening: the lamps are on and there is still some light in the sky. */
  private lamps() {
    slope(DUSK.sun)
    this.neon(DUSK.night)
    ;(this.halos.material as THREE.PointsMaterial).opacity = LAMPS
    ;(this.pools.material as THREE.MeshBasicMaterial).opacity = LAMPS * (0.15 + DUSK.night * 0.85)
    ;(this.beamLight.material as THREE.MeshBasicMaterial).opacity = 0.15 + LAMPS * 0.3 + DUSK.night * 0.35
  }

  /** Somebody at the kerb beside a stop, arm out. */
  private waits(f: C.Fare) {
    let [x, z] = [f.at.x, f.at.z]
    for (const o of [0, 0.9, -0.9, 1.8, -1.8, 2.6, -2.6]) {
      for (x = f.at.x, z = f.at.z + o; x > f.at.x - 8 && under(x, z) !== PATH; ) x -= 0.1
      x -= 0.25
      if (under(x, z) === PATH && !taken(x, z)) break
    }
    return this.crowd.keeper(x, z, 0.75, 'hail', WAITING[f.id])
  }

  /** Whoever is in the back gets out where they got in, because the trip is off. */
  private release() {
    this.door = null
    for (const [id, p] of this.fares) {
      if (!p.seat) continue
      if (this.view.done.includes(id)) this.crowd.free(p)
      else if (p.mode === 'away' || p.mode === 'board') this.crowd.home(p)
    }
  }

  /** Stopping, and the bit with the door. */
  private doorway() {
    const d = this.door!
    const p = this.fares.get(d.id)
    d.t += DT
    if (Math.hypot(this.vx, this.vz) > 0.3 && d.t < 2) return
    this.vx = this.vz = 0
    if (!d.open) {
      d.open = true
      d.t = 0
      if (p && !d.out) this.crowd.enter(p)
      if (p && d.out) this.crowd.exit(p)
      if (d.out) this.sound.shot(0.12, 420, 0.09)
    }
    if (d.out) {
      if (d.t < 0.95) return
      this.door = null
      this.sound.tone(520, 1040, 0.16)
      setTimeout(() => this.sound.tone(780, 1560, 0.22), 130)
      this.read(d.id)
    } else if (!p || p.mode === 'away' || p.mode !== 'board') {
      this.door = null
      this.sound.shot(0.14, 380, 0.1)
      this.take(C.FARES.find((f) => f.id === d.id)!)
    }
  }

  private get fare() {
    return C.FARES.find((f) => f.id === this.view.fare) ?? null
  }

  private take(f: C.Fare) {
    this.set({ fare: f.id, task: f.task })
    this.on.say(f.says)
    this.sound.tone(420, 840, 0.18)
    for (const g of this.rings.values()) g.visible = false
    const j = f.job
    this.near = 0
    this.timer = j.kind === 'rush' ? j.seconds : 0
    this.left = j.kind === 'collect' ? [...j.at] : []
    if (j.kind === 'collect') for (const m of this.pages) m.geometry = this.finds[j.what]
    if (j.kind === 'follow') this.lead()
  }

  /** Bring the green cab in just ahead, going the same way. */
  private lead() {
    let best = { d: 1e9, lane: LANES[0], s: 0 }
    for (const lane of LANES) {
      if (lane.kind !== 'road' || lane.long < 30) continue
      for (let i = 0; i < lane.x.length; i += 2) {
        const turn = Math.abs(wrap(lane.a[i] - this.a))
        const d = Math.hypot(lane.x[i] - this.x, lane.z[i] - this.z) + turn * 9
        if (d < best.d) best = { d, lane, s: (i / (lane.x.length - 1)) * lane.long }
      }
    }
    const { lane } = best
    for (const on of [15, 19, 12, 24, 30, 9]) {
      const s = clamp(best.s + on, 3, lane.long - 3)
      const near = this.traffic.rigs.filter((g) => g !== this.friend && g.way[0] === lane && Math.abs(g.s - s) < 7)
      for (const g of near) this.traffic.away(g, 45)
      if (this.traffic.settle(this.friend, () => true, lane, s)) return
    }
  }

  /** Straight to the project, for people in a hurry. */
  read(id: number) {
    this.wheel.clear()
    this.climbIn()
    this.left = []
    this.goal.visible = false
    this.set({ phase: 'card', card: id, fare: null, task: '', done: this.view.done.includes(id) ? this.view.done : [...this.view.done, id] })
    this.release()
  }

  private finish() {
    if (this.view.fare) this.door = { id: this.view.fare, out: true, t: 0, open: false }
  }

  resume() {
    this.wheel.clear()
    this.set({ phase: 'drive', card: null })
  }

  /** Drop the cab a short drive away from a fare. */
  goTo(id = this.upcoming?.id) {
    const f = C.FARES.find((k) => k.id === id)
    if (!f) return
    this.asked = f.id
    this.climbIn()
    if (this.view.fare) this.set({ fare: null, task: '' })
    this.left = []
    this.release()
    const at = approach(f.at, 24)
    if (at) this.place(at.x, at.z, at.a)
  }

  /** Straight to one of the sights. */
  visit(name: string) {
    const l = C.LANDMARKS.find((k) => k.name === name)
    const at = l && (l.stop ?? facing(l, l.near + 28))
    if (!at || this.view.fare) return
    this.climbIn()
    this.place(at.x, at.z, at.a)
    this.meet(name)
  }

  private place(x: number, z: number, a: number) {
    Object.assign(this, { x, z, a, yaw: a, vx: 0, vz: 0, y: 0, wet: 0 })
    this.arrive()
  }

  /** Make room for the cab wherever it has just been put, and bring the town along. */
  private arrive() {
    this.keep()
    this.gather()
  }
  private gather() {
    this.jumped = true
    this.tell()
    this.traffic.gather()
    this.crowd.gather()
    this.life.herd.gather()
  }

  /** What the others need to know about this taxi. */
  private tell() {
    const { body } = this
    const f = this.vx * Math.cos(this.a) + this.vz * Math.sin(this.a)
    Object.assign(body, { x: this.x, z: this.z, a: this.a, v: f })
    this.traffic.foretell(body, this.lean * Math.min(1, Math.abs(f) / 6) * 1.6)
    const intro = this.view.phase === 'intro'
    const eye = intro ? { x: C.coast(45) + 8, z: 45 } : this.foot?.out ? { x: this.foot.x, z: this.foot.z, a: this.foot.a } : { x: this.x, z: this.z, a: this.a }
    this.traffic.eye = this.crowd.eye = eye
    // on the highway and out over the bay you can see a long way ahead
    this.traffic.reach = eye.z < C.NORTH && (Math.abs(eye.x - L.HIGHWAY) < 22 || Math.abs(eye.x - L.RING) < 22 || eye.z < -1735 || (eye.x > 520 && eye.z > L.TURN)) ? 330 : 158
  }

  /** The hills of the national park hide a good deal of the city from the rest of it. */
  protected behind(eye: THREE.Vector3, at: THREE.Vector3, wide: number, top: number) {
    const dx = at.x - eye.x, dz = at.z - eye.z
    const d = Math.hypot(dx, dz)
    if (d < wide + 120 || Math.min(eye.z, at.z) > -924 || Math.min(eye.x, at.x) > 726 || Math.max(eye.x, at.x) < 222) return false
    const long = d - wide
    // every line of sight to its top has to be cut off, from one edge to the other
    for (const o of [0, -1, 1, -0.5, 0.5]) {
      const ex = at.x - (dz / d) * wide * o, ez = at.z + (dx / d) * wide * o
      let shut = false
      for (let s = 24; s < long && !shut; s += 12) {
        const t = s / d
        const x = eye.x + (ex - eye.x) * t, z = eye.z + (ez - eye.z) * t
        shut = x > 222 && x < 726 && L.inPark(x, z) && L.hill(x, z) > eye.y + (top + 2 - eye.y) * t + 1
      }
      if (!shut) return false
    }
    return true
  }

  /** Behind the camera, far off, or round the back of a building. */
  private hidden = (x: number, z: number) => {
    const c = this.camera.position
    const e = this.camera.matrixWorld.elements
    const dx = x - c.x, dz = z - c.z
    const d = Math.hypot(dx, dz)
    if (d > 210) return true
    if (d < 20) return false
    if ((-dx * e[8] - dz * e[10]) / (d * Math.hypot(e[8], e[10])) < 0.35) return true
    if (z < C.NORTH) {
      for (let t = 8; t < d - 3; t += 4) {
        const u = c.x + (dx * t) / d, v = c.z + (dz * t) / d, y = c.y + ((1.4 - c.y) * t) / d
        for (const b of L.SOLID.at(u, v)) if (b.h > y + 1.5 && b.w * b.d > 30 && Math.abs(u - b.x) < b.w / 2 && Math.abs(v - b.z) < b.d / 2) return true
      }
      return false
    }
    for (const b of C.HOUSES) {
      let [t0, t1] = [0, 1]
      for (const [v, o, h] of [[dx, b.x - c.x, b.w / 2 - 0.6], [dz, b.z - c.z, b.d / 2 - 0.6]]) {
        if (Math.abs(v) < 1e-6) {
          if (Math.abs(o) > h) t1 = -1
          continue
        }
        const p = (o - h) / v, q = (o + h) / v
        t0 = Math.max(t0, Math.min(p, q))
        t1 = Math.min(t1, Math.max(p, q))
      }
      if (t1 > t0) return true
    }
    return false
  }

  private reset() {
    if (this.ride.trip || this.flights.trip) return
    if (this.foot.out) return this.climbIn()
    if (this.z < C.NORTH) {
      const at = L.road(this.x, this.z, this.a)
      return this.place(at.x, at.z, at.a)
    }
    const l = C.nearest(C.LINK, this.x, this.z)
    const r = !C.onLand(this.x, this.z) && l.d < 12 ? l : C.nearestRoad(this.x, this.z)
    this.place(r.x, r.z, this.a)
  }

  horn() {
    this.sound.tone(392, 388, 0.22, 0.16)
    this.sound.tone(494, 490, 0.22, 0.12)
    this.traffic.honk(this.x, this.z, this.a)
    this.crowd.honk(this.x, this.z, this.a)
    this.life.flock.scare(this.x, this.z, 15)
  }

  /** Say what you are looking at, the first time you get close. */
  private sights() {
    const at = C.LANDMARKS.find((l) => !this.seen.has(l.name) && Math.hypot(l.x - this.me.x, l.z - this.me.z) < l.near)
    if (at) this.meet(at.name)
  }
  private meet(name: string) {
    if (this.seen.has(name)) return this.on.say(name)
    this.seen.add(name)
    const n = this.seen.size, all = C.LANDMARKS.length
    this.sound.tone(700, 1050, 0.2, 0.08)
    this.on.say(n < all ? `${name} · ${n} of ${all} sights` : `${name}. That’s every sight in town.`)
  }

  private jobs() {
    const { fare } = this
    const reach = (p: C.P, d: number) => Math.hypot(p.x - this.x, p.z - this.z) < d
    if (!fare) {
      const f = C.FARES.find((k) => !this.view.done.includes(k.id) && reach(k.at, 5))
      if (f) this.door = { id: f.id, out: false, t: 0, open: false }
      return
    }
    const j = fare.job
    if (j.kind === 'collect') {
      const i = this.left.findIndex((p) => reach(p, 4))
      if (i >= 0) {
        this.left.splice(i, 1)
        this.sound.tone(600 + (j.at.length - this.left.length) * 110, 1200, 0.12)
        const n = this.left.length
        this.set({ task: n ? `${fare.task}, ${n} left` : j.then ? 'Bring them back to merge' : '' })
      }
      if (!this.left.length && (!j.then || reach(j.then, 5))) this.finish()
    } else if (j.kind === 'rush') {
      this.timer -= DT
      if (reach(j.to, 6)) this.finish()
      else if (this.timer <= 0) {
        this.on.say(j.late)
        this.timer = j.seconds
      }
    } else if (j.kind === 'follow') {
      const d = Math.hypot(this.friend.x - this.x, this.friend.z - this.z)
      // it waits if you fall behind
      this.friend.top = d > 30 ? 4 : 10.5
      if (d < 24) this.near += DT
      if (this.near > j.seconds) this.finish()
    } else if (reach(j.to, j.kind === 'riddle' ? 14 : 6)) this.finish()
  }

  /** Whose turn it is next. */
  private get upcoming() {
    const open = C.FARES.filter((f) => !this.view.done.includes(f.id))
    return open.find((f) => f.id === this.asked) ?? open[0] ?? null
  }

  /** Inside the walls of the yard, where no road goes. */
  private get walled() {
    const { x1, x2, z1, z2 } = C.YARD
    return this.x > x1 && this.x < x2 && this.z > z1 - 2 && this.z < z2
  }

  /** Where to go now. */
  private target(): { p: C.P | null; name: string } {
    const { fare } = this
    if (this.flights.trip) return { p: null, name: this.flights.says }
    if (this.ride.trip) return { p: null, name: this.ride.stop >= 0 ? `At ${this.ride.next}` : `Next stop ${this.ride.next}` }
    if (this.foot.out) return { p: { x: this.x, z: this.z }, name: 'Your cab' }
    if (!fare) {
      const f = this.upcoming
      if (f && this.walled) return { p: { x: C.YARD.gap, z: C.YARD.z1 - 9 }, name: 'Back out through the gap' }
      return f ? { p: f.at, name: stops[f.id].name } : { p: null, name: '' }
    }
    const j = fare.job
    if (j.kind === 'collect') {
      if (!this.pick || !this.left.includes(this.pick)) this.pick = this.left.length ? this.left.reduce((a, b) => (Math.hypot(a.x - this.x, a.z - this.z) < Math.hypot(b.x - this.x, b.z - this.z) ? a : b)) : null
    }
    if (j.kind === 'collect') return this.pick ? { p: this.pick, name: 'Next one' } : { p: j.then ?? null, name: j.then ? 'Merge here' : '' }
    if (j.kind === 'rush') return { p: j.to, name: j.name }
    if (j.kind === 'follow') return { p: this.friend, name: 'Green cab' }
    if (j.kind === 'riddle') return { p: j.to, name: j.name }
    // round the back first, then in
    const { z1, gap } = C.YARD
    return !this.walled ? { p: { x: gap, z: z1 - 1 }, name: 'Gap in the back wall' } : { p: j.to, name: 'Inside the yard' }
  }

  /* ---------- every 60th of a second ---------- */

  private keep() {
    Object.assign(this.was, { x: this.x, z: this.z, a: this.a, y: this.y })
  }

  protected step() {
    this.keep()
    this.tell()
    // nobody sees the difference on the pavement, and it halves the work
    const half = (PHONE || this.thrift > 0) && !this.foot.out && !this.ride.trip && !this.door
    this.beat = half && this.beat === 1 ? 2 : 1
    const move = !half ? DT : this.beat === 1 ? DT * 2 : 0
    this.halved = half
    if (move) {
      this.traffic.step(move)
      this.life.herd.step(move)
    }
    TIME.was = TIME.now
    TIME.now += DT
    if (move) this.crowd.step(move)
    this.ride.step(DT, this.wheel)
    this.flights.step(DT, this.me)
    if (this.flights.trip) this.soar()
    if (this.cut) this.blink()
    this.guide.step(DT, this, this.view.phase === 'drive' && !this.foot.out && !this.ride.trip && !this.flights.trip && !this.walled ? this.target().p : null)
    if ((this.look2 -= DT) < 0) {
      this.look2 = 0.25
      const { x, z } = this.me
      this.near2 = this.ride.trip || this.flights.trip ? '' : atAirport(x, z) || (atStation(x, z) ?? '')
    }
    if (move) this.life.flock.step(move)
    this.lines.step(this.clock, this.me)
    this.station.step(DT, this.me)
    this.festival.step(DT)
    this.listen()
    this.horns()
    if (this.view.phase !== 'drive') {
      this.vx *= 0.94
      this.vz *= 0.94
      return
    }
    if (this.wet) {
      this.wet += DT
      this.y -= DT * 2.4
      this.vx *= 0.96
      this.vz *= 0.96
      this.x += this.vx * DT
      this.z += this.vz * DT
      if (this.wet > 1.5) this.reset()
      return
    }
    // the cab waits where it was left
    if (this.foot.out) {
      this.vx = this.vz = 0
      this.sights()
      return
    }
    const { door } = this
    const { turn, gas, hand } = door ? STILL : this.wheel
    const c = Math.cos(this.a), s = Math.sin(this.a)
    let f = this.vx * c + this.vz * s
    let l = -this.vx * s + this.vz * c
    const was = f
    if (gas > 0) f += (f < 0 ? 38 : 20 * Math.max(0, 1 - f / 34)) * DT
    else if (gas < 0) f -= (f > 0 ? 36 : 14 * Math.max(0, 1 + f / 9)) * DT
    else f *= Math.exp(-0.55 * DT)
    if (hand) f *= Math.exp(-0.7 * DT)
    // tyres that have just been knocked sideways take a moment to bite again
    l *= Math.exp(-(hand ? 1.5 : this.loose > 0 ? 2.6 : 7.5) * DT)
    const pace = Math.abs(f)
    this.lean += (turn - this.lean) * Math.min(1, DT * 9)
    const bite = (Math.min(1, pace / 6) * 2.5) / (1 + pace * 0.026)
    this.a += this.lean * bite * Math.sign(f || 1) * (hand ? 1.4 : 1) * DT
    // coming to a stop for a fare
    if (door) f = Math.sign(f) * Math.max(0, pace - Math.max(16, pace * 2.6) * DT)
    // how hard the seats push back: the nose lifts on the gas, dips on the brakes, and settles again
    this.sway((f - was) / DT)
    this.a += this.spin * DT
    this.spin *= Math.exp(-(this.loose > 0 ? 2.4 : 6) * DT)
    if (Math.abs(this.spin) < 0.002) this.spin = 0
    this.loose = Math.max(0, this.loose - DT)
    this.vx = f * c - l * s
    this.vz = f * s + l * c
    this.x += this.vx * DT
    this.z += this.vz * DT
    if (Math.abs(l) > 3.6 && this.clock > this.puff) {
      this.puff = this.clock + 0.035
      const p = this.smoke.reduce((a, b) => (a.t < b.t ? a : b))
      p.t = 1
      p.m.position.set(this.x - c * 1.6 + (Math.random() - 0.5), 0.3, this.z - s * 1.6 + (Math.random() - 0.5))
    }
    this.bumps()
    this.edges()
    if (door) this.doorway()
    else {
      this.sights()
      this.jobs()
    }
  }

  private blink() {
    const c = this.cut!
    if ((c.t -= DT) > 0) return
    if (c.act) {
      const { act } = c
      this.cut = { t: 0.12, act: null }
      act()
    } else {
      this.cut = null
      this.on.dark(this.ride.gloom)
    }
  }
  private glum = false

  /** Turning after a knock, in radians a second, and how long the tyres have yet to grip. */
  private spin = 0
  private loose = 0
  /** The cab on its springs: tipped back and to the side, and how fast. */
  private tilt = { back: 0, side: 0, vb: 0, vs: 0 }
  private mass: Mass = { x: 0, z: 0, vx: 0, vz: 0, spin: 0, kg: KG, turn: inertia(KG, 2.1, 0.88) }

  private sway(push: number) {
    const { tilt } = this
    tilt.vb += ((clamp(push, -22, 14) * 0.0016 - tilt.back) * 120 - tilt.vb * 11) * DT
    tilt.vs += (-tilt.side * 120 - tilt.vs * 9) * DT
    tilt.back = clamp(tilt.back + tilt.vb * DT, -0.09, 0.09)
    tilt.side = clamp(tilt.side + tilt.vs * DT, -0.11, 0.11)
  }

  /** The cab as something with a weight, for as long as it takes to work out a knock. */
  private weigh() {
    const { mass } = this
    mass.x = this.x
    mass.z = this.z
    mass.vx = this.vx
    mass.vz = this.vz
    mass.spin = this.spin
    return mass
  }
  private felt(m: Mass, into: number, nx: number, nz: number, px: number, pz: number) {
    this.x = m.x
    this.z = m.z
    this.vx = m.vx
    this.vz = m.vz
    this.spin = clamp(m.spin, -3.6, 3.6)
    if (into < 2.5) return
    this.loose = Math.max(this.loose, Math.min(0.7, into * 0.05))
    // it rocks on its springs, away from the side that was hit
    const c = Math.cos(this.a), s = Math.sin(this.a)
    this.tilt.vb += clamp((nx * c + nz * s) * into * 0.07, -1.1, 1.1)
    this.tilt.vs += clamp((nz * c - nx * s) * into * 0.09, -1.3, 1.3)
    if (into < 5 || this.clock < this.hush) return
    this.hush = this.clock + 0.2
    this.shake = Math.min(1, into / 22)
    this.sound.shot(Math.min(0.32, into * 0.015), 640, 0.18)
    this.sound.shot(Math.min(0.2, into * 0.008), 2600, 0.07)
    // dust and bits from where it landed
    for (let i = 0; i < Math.min(4, into / 5); i++) {
      const p = this.smoke.reduce((a, b) => (a.t < b.t ? a : b))
      p.t = 0.8
      p.m.position.set(px + (Math.random() - 0.5) * 0.8, 0.5 + Math.random() * 0.4, pz + (Math.random() - 0.5) * 0.8)
    }
  }

  /** Pushed clear of something that will not move, at (px, pz) if that is not dead centre. */
  private knock(nx: number, nz: number, deep: number, bounce = 0.24, px = this.x, pz = this.z) {
    const m = this.weigh()
    const into = collide(m, null, px, pz, nx, nz, bounce, px === this.x && pz === this.z ? 0 : 0.28)
    m.x += nx * deep
    m.z += nz * deep
    this.felt(m, into, nx, nz, px, pz)
  }

  private bumps() {
    const R = 1.1
    for (const o of [1.05, -1.05])
      solids(this.x + Math.cos(this.a) * o, this.z + Math.sin(this.a) * o, R, (nx, nz, deep) =>
        this.knock(nx, nz, deep, 0.24, this.x + Math.cos(this.a) * o - nx * R, this.z + Math.sin(this.a) * o - nz * R),
      )
    // other drivers: nobody passes through anybody, and whoever is lighter goes further
    const { body } = this
    for (let pass = 0; pass < 2; pass++)
      for (const g of this.traffic.rigs) {
        if (Math.abs(g.x - this.x) > 9 || Math.abs(g.z - this.z) > 9) continue
        Object.assign(body, { x: this.x, z: this.z, a: this.a })
        const hit = clash(body, g)
        if (!hit) continue
        const m = this.weigh()
        const at = touching(body, g, hit.x, hit.z)
        this.felt(m, this.traffic.struck(g, m, body, hit.x, hit.z, hit.deep), hit.x, hit.z, at.x, at.z)
      }
    for (const { body: cow } of this.life.herd.cows) {
      const hit = clash(Object.assign(body, { x: this.x, z: this.z, a: this.a }), cow)
      if (!hit) continue
      if (this.clock > this.moo) {
        this.moo = this.clock + 6
        this.sound.tone(170, 118, 0.7, 0.16)
        this.on.say('The cow was here first.')
      }
      this.knock(hit.x, hit.z, hit.deep + 0.01, 0.05)
    }
    Object.assign(body, { x: this.x, z: this.z, a: this.a })
    this.crowd.press((nx, nz, deep) => this.knock(nx, nz, deep, 0))
  }

  private edges() {
    if (C.onLand(this.x, this.z) || L.inside(this.x, this.z)) return
    const shore = L.ashore(this.x, this.z)
    if (shore.d < 2.5) return this.knock((shore.x - this.x) / shore.d, (shore.z - this.z) / shore.d, shore.d, 0.1)
    const l = C.nearest(C.LINK, this.x, this.z)
    const room = C.LINK_HALF - 1
    if (l.d <= room) return
    if (l.d < room + 2.5) {
      this.knock((l.x - this.x) / l.d, (l.z - this.z) / l.d, l.d - room, 0.1)
      return
    }
    this.wet = 0.01
    this.sound.shot(0.25, 900, 0.5)
    this.on.say('Into the sea. Drying the cab off.')
  }

  /** Everyone else's horn, from wherever they are. */
  private horns() {
    const { honks } = this.traffic
    const c = this.camera.position
    const e = this.camera.matrixWorld.elements
    for (const { rig: g, long } of honks) {
      const dx = g.x - c.x, dz = g.z - c.z
      const d = Math.hypot(dx, dz)
      if (d > 85) continue
      this.sound.horn(g.ride, g.tone, long, 0.15 / (1 + (d / 13) ** 1.6), clamp((dx * e[0] + dz * e[2]) / (d + 4), -0.85, 0.85))
    }
    honks.length = 0
    const { flock } = this.life
    if (!flock.clatter) return
    flock.clatter = false
    const d = Math.hypot(flock.birds[0].x - c.x, flock.birds[0].z - c.z)
    this.sound.shot(0.16 / (1 + d / 12), 1700, 0.5)
  }

  /* ---------- every frame ---------- */

  /** Keep the city's noises in step with where the cab is. */
  private listen() {
    if (!this.around) return
    const { x, z } = this.me
    const to = (p: C.P) => Math.hypot(p.x - x, p.z - z)
    const busy = Math.min(to({ x: C.STATION_YARD.FENCE, z: 40 }), to(C.GATE), to({ x: C.coast(z) + 3, z }) + 20, to({ x: 150, z: 40 }) + 15)
    this.around.step(DT, {
      sea: Math.max(0, x - C.coast(z)),
      people: busy,
      train: this.flights.trip ? 14 : this.ride.trip ? (this.ride.speed > 1 ? 9 : 40) : Math.min(this.station.nearest(x, z), this.lines.nearest(x, z)),
      drums: to(C.PANDAL),
      muted: this.muted || this.view.phase === 'intro',
    })
  }

  protected draw(dt: number, mix: number) {
    if (this.busy) {
      const end = performance.now() + (this.keen ? 70 : 0)
      do this.grow()
      while (this.busy && performance.now() < end)
    }
    const { was } = this
    const x = was.x + (this.x - was.x) * mix
    const z = was.z + (this.z - was.z) * mix
    const a = was.a + wrap(this.a - was.a) * mix
    const y = was.y + (this.y - was.y) * mix
    const speed = Math.hypot(this.vx, this.vz)
    const fwd = this.vx * Math.cos(a) + this.vz * Math.sin(a)
    const high = L.lift(x, z)
    this.cab.position.set(x, y + 0.08 + high, z)
    this.cab.rotation.order = 'YZX'
    this.cab.rotation.set(this.calm ? 0 : this.lean * Math.min(1, speed / 20) * 0.045, -a, Math.atan2(L.lift(x + Math.cos(a) * 1.3, z + Math.sin(a) * 1.3) - high, 1.3) + (this.calm ? 0 : this.tilt.back))
    if (!this.calm) this.cab.rotation.x += this.tilt.side
    this.north.draw(this.clock, this.camera.position)
    this.roll -= (fwd * dt) / 0.33
    this.wheels.forEach((w, i) => w.rotation.set(0, i < 2 ? -this.lean * 0.45 : 0, this.roll))
    this.sea.uniforms.t.value = this.clock

    const intro = this.view.phase === 'intro'
    const back = fwd < -2
    if (!this.foot.out) this.yaw += wrap((back ? a + Math.PI : a) - this.yaw) * (1 - Math.exp(-dt * 5.5))
    this.shake *= Math.exp(-dt * 7)
    const walk = this.foot.out ? this.foot.at(mix) : null
    if (this.flights.trip) {
      const w = this.wing
      this.yaw = w.a
      const high = Math.min(1, w.y / 40)
      const back = 38 + high * 10
      this.camera.position.set(w.x - Math.cos(w.a) * back, w.y + 12 + high * 5, w.z - Math.sin(w.a) * back)
      this.camera.lookAt(w.x + Math.cos(w.a) * 30, w.y + 5 - high * 8, w.z + Math.sin(w.a) * 30)
    } else if (this.ride.trip) {
      this.yaw = this.ride.draw(mix, this.camera)
      if (this.glum !== this.ride.gloom && !this.cut) this.on.dark((this.glum = this.ride.gloom))
    } else if (walk) {
      this.yaw += wrap(walk.a - this.yaw) * (1 - Math.exp(-dt * 7))
      const reach = this.pull(dt, room(walk.x, walk.z, this.yaw, 4.6, 1.2))
      const ex = walk.x - Math.cos(this.yaw) * reach, ez = walk.z - Math.sin(this.yaw) * reach
      const tx = walk.x + Math.cos(this.yaw) * 4, tz = walk.z + Math.sin(this.yaw) * 4
      this.camera.position.set(ex, 2.7 + Math.max(L.lift(ex, ez), L.lift(walk.x, walk.z)), ez)
      this.camera.lookAt(tx, 1.3 + L.lift(tx, tz), tz)
    } else if (intro) {
      const t = this.calm ? 0 : Math.sin(this.clock * 0.09)
      this.camera.position.set(C.coast(112) + 3 + t * 5, 17 + t * 2, 112)
      this.camera.lookAt(-52 + t * 8, 11, -60)
    } else {
      const far = this.pull(dt, room(x, z, this.yaw, 7.4 + speed * 0.06, 3.4))
      const cx = x - Math.cos(this.yaw) * far, cz = z - Math.sin(this.yaw) * far
      this.camera.position.set(cx, 2.75 + Math.max(high, L.lift(cx, cz)), cz)
      if (!this.calm) this.camera.position.y += Math.sin(this.clock * 70) * this.shake * 0.35
      const ax = x + Math.cos(this.yaw) * 7, az = z + Math.sin(this.yaw) * 7
      this.camera.lookAt(ax, 1.35 + L.lift(ax, az), az)
    }
    const fov = this.ride.trip ? (this.camera.aspect < 1 ? 76 : 62) : intro ? 48 : 58 + (this.calm ? 0 : speed * 0.42)
    this.camera.fov += (fov - this.camera.fov) * Math.min(1, dt * 5)
    this.camera.updateProjectionMatrix()

    for (const p of this.smoke) {
      p.t = Math.max(0, p.t - dt * 1.8)
      p.m.visible = p.t > 0
      p.m.position.y += dt * 1.6
      p.m.scale.setScalar(0.8 + (1 - p.t) * 3)
      p.m.material.opacity = p.t * 0.8
    }
    for (const [id, g] of this.rings) g.visible = !intro && !this.fare && !this.view.done.includes(id) && (id === this.upcoming?.id || g.position.distanceToSquared(this.camera.position) < 60 * 60) && g.position.distanceToSquared(this.camera.position) < 460 * 460
    this.pages.forEach((m, i) => {
      const p = this.left[i]
      m.visible = !!p
      if (p) {
        m.position.set(p.x, 0.8 + Math.sin(this.clock * 3 + i) * 0.25, p.z)
        m.rotation.y = this.clock * 1.8 + i
      }
    })
    const j = this.fare?.job
    const aim = j?.kind === 'rush' || j?.kind === 'inside' || j?.kind === 'riddle' ? j.to : j?.kind === 'collect' && !this.left.length ? j.then : null
    this.goal.visible = !!aim
    if (aim) this.goal.position.set(aim.x, 0, aim.z)

    this.cast.draw(dt, this.halved ? (this.beat - 1 + mix) / 2 : mix, this.camera, { x, y, z, a })

    const { p, name } = this.target()
    const { ahead, long, turn, way } = this.guide
    this.guide.draw(this.calm ? 0 : this.clock, !this.ride.trip && !this.flights.trip && !walk)
    // at the wheel the arrow follows the road, not the crow
    const to = ahead && long > 24 ? ahead : p
    const me = walk ?? { x, z, a }
    let clock = ''
    if (j?.kind === 'rush') clock = `${Math.ceil(this.timer)} s left`
    if (j?.kind === 'follow') clock = `${Math.max(0, Math.ceil(j.seconds - this.near))} s together to go`
    this.on.frame({
      seen: this.seen,
      step: this.door_,
      station: this.platform,
      angle: p && to ? wrap(Math.atan2(to.z - me.z, to.x - me.x) - this.yaw) : null,
      far: !p ? 0 : ahead ? Math.max(long, 0) : Math.round(Math.hypot(p.x - me.x, p.z - me.z)),
      turn: ahead ? turn : '',
      way,
      target: name,
      speed: this.flights.trip ? Math.round(this.flights.here.speed * 3.9) : Math.round((this.ride.trip ? this.ride.speed * 1.1 : speed) * 3.2),
      clock,
      x: me.x,
      z: me.z,
      a: me.a,
    })
  }

  /** How far back the camera is. It comes in at once for a wall and eases out again after it. */
  private arm = 7.4
  private pull(dt: number, to: number) {
    if (this.jumped) this.arm = to
    this.arm += (to - this.arm) * (1 - Math.exp(-dt * (to < this.arm ? 14 : 3)))
    return this.arm
  }

  dispose() {
    this.wheel.dispose()
    document.removeEventListener('visibilitychange', this.away)
    this.around?.dispose()
    this.sound.close()
    this.cast.dispose()
    super.dispose()
  }
}
