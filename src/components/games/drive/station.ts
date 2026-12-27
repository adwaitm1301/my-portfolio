import * as THREE from 'three'
import type { Blocks } from '../shared/kit'
import { place } from '../shared/models'
import { rng } from '../shared/rand'
import * as C from './city'
import { AUNTY, CALLER, GIRL, LAD, MAN, STUDENT, TIFFIN, UNCLE, WOMAN, type Crowd, type Person } from './crowd'
import type { Act } from './acts'
import { HOOPS, SHAPES, WHEELS } from './fleet'

/* Kinara Road: a suburban station at ground level, two platforms and two lines. */

const { FENCE, TRACKS } = C.STATION_YARD
/** Where each platform's edge is, and which way its train runs. */
const PLATFORMS = [
  { back: FENCE + 1.6, edge: TRACKS[0] - 1.9, track: TRACKS[0], way: 1 },
  { back: FENCE + 34, edge: TRACKS[1] + 1.9, track: TRACKS[1], way: -1 },
]
/** The stretch of platform with a roof, where trains stop. */
const [HEAD, TAIL] = [-24, 100]
const MIDDLE = (HEAD + TAIL) / 2
const COACH = 13.9
const COACHES = 8
const BRIDGE_Z = 62

/** Black lettering on yellow, in Marathi and English, as on the real boards. */
export function board(font: string, lines: string[], w: number, h: number, paper = '#f4c21b', ink = '#14120c') {
  const cv = document.createElement('canvas')
  cv.width = 512
  cv.height = Math.round((512 * h) / w)
  const c = cv.getContext('2d')!
  c.fillStyle = paper
  c.fillRect(0, 0, 512, cv.height)
  c.fillStyle = ink
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  const row = cv.height / lines.length
  lines.forEach((t, i) => {
    c.font = `800 ${row * 0.72}px ${font}, "Nirmala UI", sans-serif`
    c.fillText(t, 256, row * (i + 0.53), 480)
  })
  const map = new THREE.CanvasTexture(cv)
  map.colorSpace = THREE.SRGBColorSpace
  map.anisotropy = 8
  // two faces back to back, so it reads properly from either side
  const front = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map }))
  const back = new THREE.Mesh(front.geometry, front.material)
  back.rotation.y = Math.PI
  back.position.z = -0.04
  return new THREE.Group().add(front, back)
}

/** Everything about the station that never moves. */
export function buildStation(b: Blocks, scene: THREE.Scene, font: string) {
  const long = C.SOUTH - C.NORTH
  const mid = (C.SOUTH + C.NORTH) / 2
  const steel = '#3d5a6c'
  const stone = '#ded3c2'

  // ballast, sleepers and rails, running off into the haze at both ends
  b.on('plaster').box((TRACKS[0] + TRACKS[1]) / 2, 0, mid, TRACKS[1] - TRACKS[0] + 3.8, 0.09, 900, '#6f645b')
  b.on('paint').finish(0.9)
  for (const x of TRACKS) for (let z = -300; z < 300; z += 0.85) b.box(x, 0.09, z, 2.4, 0.05, 0.24, '#4a3b30')
  b.finish(0.3, 0.85)
  for (const x of TRACKS) for (const o of [-0.8, 0.8]) b.box(x + o, 0.14, mid, 0.08, 0.13, 900, '#9b8d84')

  // platforms, with the yellow line everybody stands past
  for (const p of PLATFORMS) {
    const [a, c] = [Math.min(p.back, p.edge), Math.max(p.back, p.edge)]
    b.on('paving').quad([[a, 0.11, C.NORTH + 2], [c, 0.11, C.NORTH + 2], [c, 0.11, C.SOUTH - 2], [a, 0.11, C.SOUTH - 2]], '#d9cdbd')
    b.on('paint').finish(0.7).box(p.edge - p.way * 0.55, 0.1, mid, 0.18, 0.025, long - 4, '#f4c21b')
    b.box(p.edge - p.way * 0.06, 0.02, mid, 0.14, 0.16, long - 4, '#e9e4da')
  }

  // tin roofs on steel posts
  for (const p of PLATFORMS) {
    const x = (p.back + p.edge) / 2
    for (let z = HEAD; z <= TAIL; z += 10.33) {
      b.on('paint').finish(0.5, 0.6).box(x, 0, z, 0.22, 4.3, 0.22, steel).box(x, 4.15, z, 6.6, 0.16, 0.14, steel)
      b.finish(0.3, 0, 3).box(x, 4.05, z + 5, 0.12, 0.08, 1.3, '#fff2d0')
    }
    b.finish(0.45, 0.55)
    for (const s of [-1, 1]) b.add(new THREE.BoxGeometry(3.7, 0.08, TAIL - HEAD + 4), s < 0 ? '#7d8a86' : '#8e9b95', place(x + s * 1.78, 4.55, MIDDLE, 0, 0, -s * 0.17))
  }

  // the footbridge: stairs up, across both lines, stairs down
  const [left, right] = [TRACKS[0] - 6, TRACKS[1] + 6]
  b.on('paint').finish(0.5, 0.55).box((left + right) / 2, 6.1, BRIDGE_Z, right - left, 0.25, 3, steel)
  for (const s of [-1, 1]) {
    for (let x = left; x <= right; x += 1.55) b.box(x, 6.35, BRIDGE_Z + s * 1.45, 0.09, 1.25, 0.09, steel)
    b.box((left + right) / 2, 7.6, BRIDGE_Z + s * 1.45, right - left, 0.12, 0.12, steel)
  }
  b.box((left + right) / 2, 8.9, BRIDGE_Z, right - left + 1, 0.12, 3.6, '#7d8a86')
  for (const x of [left, right]) {
    for (const s of [-1, 1]) b.box(x, 0, BRIDGE_Z + s * 1.45, 0.24, 8.9, 0.24, steel)
    for (let k = 0; k < 18; k++) b.box(x, 6.1 - (k + 1) * 0.33, BRIDGE_Z + 1.7 + k * 0.42, 2.4, 0.14, 0.44, '#8c8f93')
    for (const o of [-1.2, 1.2]) b.add(new THREE.BoxGeometry(0.08, 0.1, 9.6), steel, place(x + o, 4.2, BRIDGE_Z + 5.3, 0.665))
  }

  // overhead wires
  b.finish(0.45, 0.7)
  for (let z = -240; z <= 240; z += 30) {
    for (const x of [TRACKS[0] - 2.4, TRACKS[1] + 2.4]) b.box(x, 0, z, 0.18, 5.6, 0.18, '#5b5e66')
    b.box((TRACKS[0] + TRACKS[1]) / 2, 5.5, z, TRACKS[1] - TRACKS[0] + 4.8, 0.1, 0.1, '#5b5e66')
  }
  for (const x of TRACKS) b.box(x, 5.25, 0, 0.025, 0.025, 600, '#26272c')

  // the railing along the road, broken only by the booking hall
  b.finish(0.55, 0.5)
  for (let z = C.NORTH + 1; z < C.SOUTH - 1; z += 1.1) if (z < 28 || z > 52) b.box(FENCE, 0, z, 0.06, 1.15, 0.06, '#2f4d3e')
  for (const [a, c] of [[C.NORTH + 1, 28], [52, C.SOUTH - 1]]) b.box(FENCE, 1.1, (a + c) / 2, 0.1, 0.08, c - a, '#2f4d3e').box(FENCE, 0.55, (a + c) / 2, 0.06, 0.06, c - a, '#2f4d3e')

  // the booking hall: three arches, a clock and the name
  b.on('plaster').box(FENCE, 4.2, 40, 2.6, 2.6, 24, '#c9795a').box(FENCE, 6.8, 40, 3, 0.35, 24.8, stone).box(FENCE, 3.9, 40, 3, 0.35, 24.4, stone)
  for (const z of [28.6, 36.2, 43.8, 51.4]) b.box(FENCE, 0, z, 2.2, 4, 1.2, '#c9795a')
  b.box(FENCE, 7.1, 40, 2.4, 2.2, 6, '#c9795a').box(FENCE, 9.3, 40, 2.8, 0.3, 6.6, stone)
  b.on('paint').finish(0.4, 0, 1.6).add(new THREE.CylinderGeometry(0.85, 0.85, 0.12, 28), '#fff0cf', place(FENCE - 1.26, 8.2, 40, 0, 0, Math.PI / 2))
  b.finish(0.6).box(FENCE - 1.36, 8.2, 40, 0.05, 0.65, 0.07, '#1a1512').box(FENCE - 1.36, 8.17, 40.22, 0.05, 0.07, 0.45, '#1a1512')

  const hang = (m: THREE.Object3D, x: number, y: number, z: number, yaw: number) => {
    m.position.set(x, y, z)
    m.rotation.y = yaw
    scene.add(m)
  }
  hang(board(font, ['किनारा रोड', 'KINARA ROAD'], 11, 2.4), FENCE - 1.34, 5.5, 40, -Math.PI / 2)
  for (const p of PLATFORMS)
    for (const z of [HEAD + 15, MIDDLE - 4, TAIL - 17]) hang(board(font, ['किनारा रोड', 'KINARA ROAD'], 4.2, 1.15), p.back + (p.edge - p.back) * 0.5, 3.25, z, Math.PI / 2)
  PLATFORMS.forEach((p, i) => hang(board(font, [`PLATFORM ${i + 1}`, i ? 'Churchgate · चर्चगेट' : 'Virar · विरार'], 2.8, 0.85, '#14202b', '#ffb53f'), (p.back + p.edge) / 2, 3.2, 8, 0))
  hang(board(font, ['TICKETS · तिकीट'], 4.6, 0.7, '#14202b', '#ffffff'), FENCE - 1.34, 3.3, 40, -Math.PI / 2)

  // autos waiting outside for whoever comes off the next train
  const r = rng(23)
  const w = WHEELS.auto
  const autos = new THREE.InstancedMesh(SHAPES.auto(), undefined, 14)
  const wheels = new THREE.InstancedMesh(HOOPS[w.hoop](), undefined, 14 * w.at.length)
  const spot = new THREE.Matrix4()
  for (let i = 0; i < 14; i++) {
    const m = place(FENCE - 4.4 - r() * 0.3, 0.12, (i < 7 ? -8 : 58) + (i % 7) * 4.6, 0, (r() - 0.5) * 0.12)
    autos.setMatrixAt(i, m)
    w.at.forEach(([x, y, z], k) => wheels.setMatrixAt(i * w.at.length + k, spot.multiplyMatrices(m, place(x, y, z, 0, 0, 0, w.size ?? 1, w.size ?? 1, w.size ?? 1))))
  }
  return [autos, wheels]
}

interface Traveller {
  p: Person
  side: number
  /** Where this one stands about. */
  home: C.P
  then: Act
  wait: number
  going: 'stay' | 'aboard' | 'off' | 'out'
}

/** The trains and the people who use them. */
export class Station {
  private trains: { mesh: THREE.Group; z: number; v: number; stop: number; state: 'in' | 'halt' | 'out' | 'gone'; t: number; side: number }[] = []
  private folk: Traveller[] = []
  private r = rng(41)
  /** Metres to the closest train that is on the move or standing. */
  nearest(x: number, z: number) {
    let best = 999
    for (const t of this.trains) {
      if (t.state === 'gone') continue
      const along = Math.max(0, Math.abs(t.mesh.position.z + (COACH * (COACHES - 1)) / 2 - z) - (COACH * COACHES) / 2)
      // a standing train only hums
      best = Math.min(best, Math.hypot(t.mesh.position.x - x, along) + (t.state === 'halt' ? 45 : 0))
    }
    return best
  }

  /** Called as a train pulls in, with its platform. */
  arriving: (platform: number) => void = () => {}

  constructor(scene: THREE.Scene, private crowd: Crowd, coach: THREE.BufferGeometry, material: THREE.Material) {
    PLATFORMS.forEach((p, side) => {
      const mesh = new THREE.Group()
      for (let k = 0; k < COACHES; k++) {
        const m = new THREE.Mesh(coach, material)
        m.receiveShadow = true
        m.position.z = (k - (COACHES - 1) / 2) * COACH
        mesh.add(m)
      }
      mesh.position.set(p.track, 0.14, 0)
      scene.add(mesh)
      // the first is standing at the platform when you arrive, the second is on its way
      const train = { mesh, z: MIDDLE, v: 0, stop: MIDDLE, state: 'halt' as const, t: 9, side }
      this.trains.push(side ? { ...train, state: 'gone' as const, t: 12, z: MIDDLE + 420 } : train)
    })

    const bodies = [MAN, MAN, WOMAN, STUDENT, AUNTY, UNCLE, TIFFIN, GIRL, LAD, CALLER]
    const acts: Act[] = ['stand', 'stand', 'stand', 'text', 'talk', 'call']
    PLATFORMS.forEach((p, side) => {
      for (let i = 0; i < 100; i++) {
        const deep = 0.9 + this.r() ** 1.2 * Math.min(6.4, Math.abs(p.edge - p.back) - 1.4)
        const home = { x: p.edge - p.way * deep, z: MIDDLE + (this.r() - this.r()) * 56 }
        const then = acts[Math.floor(this.r() * acts.length)]
        const person = crowd.keeper(home.x, home.z, p.way > 0 ? 0 : Math.PI, then, bodies[Math.floor(this.r() * bodies.length)])
        const t: Traveller = { p: person, side, home, then, wait: 0, going: 'stay' }
        // every third one is still on a train
        if (i % 3 === 2) {
          crowd.borrow(person)
          person.mode = 'away'
          t.going = 'aboard'
        }
        this.folk.push(t)
      }
    })
    // the forecourt: waiting for a friend, haggling, selling
    for (let i = 0; i < 34; i++) {
      const [x, z] = [FENCE - 2 - this.r() * 1.2 - (i % 3 === 0 ? 5.5 : 0), 12 + this.r() * 44]
      crowd.keeper(x, z, this.r() * 6.3, acts[Math.floor(this.r() * acts.length)], bodies[Math.floor(this.r() * bodies.length)])
    }
    crowd.scripts.push((dt) => this.people(dt))
  }

  /** The door of a coach nearest to this spot, on the platform's side of the train. */
  private door(side: number, z: number) {
    const p = PLATFORMS[side]
    const first = MIDDLE - ((COACHES - 1) / 2) * COACH
    const at = first + Math.round((z - first) / (COACH / 2)) * (COACH / 2)
    return { x: p.edge + p.way * 0.25, z: Math.min(first + (COACHES - 1) * COACH, Math.max(first, at)) }
  }

  private move(dt: number) {
    for (const t of this.trains) {
      const p = PLATFORMS[t.side]
      t.t -= dt
      if (t.state === 'gone' && t.t < 0) {
        t.z = t.stop - p.way * 420
        t.v = 22
        t.state = 'in'
        this.arriving(t.side)
      } else if (t.state === 'in') {
        const left = (t.stop - t.z) * p.way
        t.v = Math.min(22, Math.sqrt(Math.max(0, 2 * 1.5 * left)) + 0.3)
        t.z += p.way * Math.min(left, t.v * dt)
        if (left < 0.05) {
          t.state = 'halt'
          t.v = 0
          t.t = 11
          this.open(t.side)
        }
      } else if (t.state === 'halt' && t.t < 0) t.state = 'out'
      else if (t.state === 'out') {
        t.v = Math.min(22, t.v + 1.3 * dt)
        t.z += p.way * t.v * dt
        if ((t.z - t.stop) * p.way > 430) {
          t.state = 'gone'
          t.t = 8 + this.r() * 12
        }
      }
      t.mesh.visible = t.state !== 'gone'
      t.mesh.position.z = t.z
    }
  }

  /** The doors: those waiting push on as those inside push off. */
  private open(side: number) {
    for (const t of this.folk) {
      if (t.side !== side) continue
      const { p } = t
      if (t.going === 'aboard') {
        const at = this.door(side, t.home.z + (this.r() - 0.5) * 20)
        Object.assign(p, { x: at.x, z: at.z + (this.r() - 0.5), mode: 'cue', y: 0.11 })
        Object.assign(p.was, { x: p.x, z: p.z, y: p.y })
        t.going = 'off'
        t.wait = this.r() * 3.5
      } else if (t.going === 'stay' && this.r() < 0.55) {
        this.crowd.borrow(p)
        t.going = 'out'
        t.wait = 1 + this.r() * 3
      }
    }
  }

  private people(dt: number) {
    for (const t of this.folk) {
      if (t.going === 'aboard' || t.going === 'stay') continue
      const { p } = t
      const to = t.going === 'off' ? t.home : this.door(t.side, p.z)
      if (t.wait > 0) {
        t.wait -= dt
        p.act = 'stand'
        continue
      }
      const [dx, dz] = [to.x - p.x, to.z - p.z]
      const d = Math.hypot(dx, dz)
      if (d < 0.2) {
        if (t.going === 'off') {
          p.act = t.then
          p.mode = 'rest'
          t.going = 'stay'
        } else {
          p.mode = 'away'
          t.going = 'aboard'
        }
        continue
      }
      // a last dash if the train is about to go
      const train = this.trains[t.side]
      if (t.going === 'out' && train.state !== 'halt') {
        t.going = 'off'
        continue
      }
      const v = Math.min(d / dt, t.going === 'out' && train.t < 4 ? 3.6 : 1.3 + p.own * 0.8)
      p.x += (dx / d) * v * dt
      p.z += (dz / d) * v * dt
      p.act = 'walk'
      this.crowd.face(p, Math.atan2(dz, dx), dt, 10)
    }
  }

  step(dt: number) {
    this.move(dt)
  }
}
