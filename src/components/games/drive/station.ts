import * as THREE from 'three'
import type { Blocks } from '../shared/kit'
import { place } from '../shared/models'
import { rng } from '../shared/rand'
import * as C from './city'
import { AUNTY, CALLER, GIRL, LAD, MAN, STUDENT, TIFFIN, UNCLE, WOMAN, type Crowd, type Person } from './crowd'
import type { Act } from './acts'
import { HOOPS, SHAPES, WHEELS } from './fleet'
import { ABOARD, COACH, LOCALS, TIME, type Service } from './network'
import { DOORS } from './trains'

/** Which of the network's trains uses each platform. The one to Panvel runs without stopping and never comes back the same way. */
const RUNS: (Service | null)[] = [LOCALS[0], LOCALS[1], null, LOCALS[2]]

/* Chhatrapati Shivaji Maharaj Terminus: the domed front on the road, four platforms under arches. */

const { FENCE, TRACKS } = C.STATION_YARD
/** Where each platform's edge is, and which way its train runs. */
const PLATFORMS = [
  { back: FENCE + 1.6, edge: TRACKS[0] - 1.9, track: TRACKS[0], way: 1, to: 'Thane', local: 'ठाणे', folk: 85 },
  { back: (TRACKS[1] + TRACKS[2]) / 2, edge: TRACKS[1] + 1.9, track: TRACKS[1], way: -1, to: 'Thane', local: 'ठाणे', folk: 40 },
  { back: (TRACKS[1] + TRACKS[2]) / 2, edge: TRACKS[2] - 1.9, track: TRACKS[2], way: 1, to: 'Panvel', local: 'पनवेल', folk: 40 },
  { back: TRACKS[3] + 12, edge: TRACKS[3] + 1.9, track: TRACKS[3], way: -1, to: 'Bhayandar', local: 'भाईंदर', folk: 35 },
]
export const BOUND = PLATFORMS.map((p) => p.to)
const PAIRS = [[TRACKS[0], TRACKS[1]], [TRACKS[2], TRACKS[3]]]
const END = TRACKS[TRACKS.length - 1]
/** The stretch of platform with a roof, where trains stop. */
const [HEAD, TAIL] = [-24, 100]
const MIDDLE = (HEAD + TAIL) / 2
const COACHES = 8
/** Every door along a standing train. */
const GAPS = Array.from({ length: COACHES }, (_, k) => DOORS.map((d) => MIDDLE + (k - (COACHES - 1) / 2) * COACH + d)).flat()
const BRIDGE_Z = 62
/** The end of the line, a few metres past where a train stops. */
const BUFFER = 97
/** The middle of a train that is wholly inside the hill, and how fast it comes out. */
const [HIDDEN, FAST] = [-1014, 27]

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
export function buildStation(b: Blocks, t: Blocks, scene: THREE.Scene, font: string) {
  const { HEAD: START, FOOT } = C.STATION_YARD
  const [long, mid] = [FOOT - START, (FOOT + START) / 2]
  // the rails meet the ones from the suburbs over the creek
  const [run, half] = [BUFFER + 262, (BUFFER - 262) / 2]
  const steel = '#3d5a6c'
  const stone = '#ded3c2'

  // ballast, sleepers and rails, in from the north and up to the buffers
  for (const [a, c] of PAIRS) b.on('plaster').box((a + c) / 2, 0, (BUFFER + C.NORTH) / 2, c - a + 3.8, 0.12, BUFFER - C.NORTH, '#6f645b')
  t.on('paint').finish(0.9)
  for (const x of TRACKS) for (let z = C.NORTH; z < BUFFER; z += 0.85) t.box(x, 0.1, z, 2.4, 0.05, 0.24, '#4a3b30')
  b.on('paint').finish(0.3, 0.85)
  for (const x of TRACKS) for (const o of [-0.8, 0.8]) b.box(x + o, 0.14, half, 0.08, 0.13, run, '#9b8d84')
  for (const x of TRACKS) {
    b.finish(0.5, 0.3).box(x, 0.1, BUFFER + 0.5, 2.7, 1.3, 0.4, '#c0392b').finish(0.4, 0, 3).box(x, 1.4, BUFFER + 0.5, 0.3, 0.3, 0.3, '#ff3a24').finish(0.5, 0.3)
    for (const o of [-0.95, 0, 0.95]) b.box(x + o, 0.5, BUFFER + 0.28, 0.4, 0.5, 0.06, '#f1ece0')
    for (const o of [-0.8, 0.8]) b.box(x + o, 0.75, BUFFER, 0.36, 0.36, 0.7, '#33363d')
  }
  // where all four platforms meet
  b.on('paving').quad([[FENCE + 1.6, 0.113, BUFFER + 1], [END + 12, 0.113, BUFFER + 1], [END + 12, 0.113, FOOT + 0.3], [FENCE + 1.6, 0.113, FOOT + 0.3]], '#d9cdbd')
  b.on('plaster').box(FENCE + 29.2, 0, FOOT + 0.6, 57.6, 4.6, 0.8, '#b98a62').box(FENCE + 29.2, 4.6, FOOT + 0.6, 58, 0.3, 1.2, '#e6d3b3').box(FENCE + 29.2, 0.1, FOOT + 0.16, 57.4, 0.9, 0.1, '#e6d3b3')

  // platforms, with the yellow line everybody stands past
  for (const p of PLATFORMS) {
    const [a, c] = [Math.min(p.back, p.edge), Math.max(p.back, p.edge)]
    b.on('paving').quad([[a, 0.11, START], [c, 0.11, START], [c, 0.11, FOOT], [a, 0.11, FOOT]], '#d9cdbd')
    b.on('paint').finish(0.7).box(p.edge - p.way * 0.55, 0.1, (START + BUFFER) / 2, 0.18, 0.025, BUFFER - START, '#f4c21b')
    b.box(p.edge - p.way * 0.06, 0.02, (START + BUFFER) / 2, 0.14, 0.16, BUFFER - START, '#e9e4da')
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
  const [left, right] = [TRACKS[0] - 6, END + 6]
  b.on('paint').finish(0.5, 0.55).box((left + right) / 2, 6.1, BRIDGE_Z, right - left, 0.25, 3, steel)
  for (const s of [-1, 1]) {
    t.on('paint').finish(0.5, 0.55)
    for (let x = left; x <= right; x += 1.55) t.box(x, 6.35, BRIDGE_Z + s * 1.45, 0.09, 1.25, 0.09, steel)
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
  for (let z = -240; z <= 90; z += 30) {
    for (const [a, c] of PAIRS) {
      for (const x of [a - 2.4, c + 2.4]) b.box(x, 0, z, 0.18, 5.6, 0.18, '#5b5e66')
      b.box((a + c) / 2, 5.5, z, c - a + 4.8, 0.1, 0.1, '#5b5e66')
    }
  }
  for (const x of TRACKS) b.box(x, 5.25, half + 7, 0.025, 0.025, run - 14, '#26272c')

  // the railing along the road, broken by the station's front
  t.on('paint').finish(0.55, 0.5)
  for (let z = C.NORTH + 1; z < C.SOUTH - 1; z += 1.1) if (z < -4 || z > 84) t.box(FENCE, 0, z, 0.06, 1.15, 0.06, '#2f4d3e')
  for (const [a, c] of [[C.NORTH + 1, -4], [84, C.SOUTH - 1]]) b.box(FENCE, 1.1, (a + c) / 2, 0.1, 0.08, c - a, '#2f4d3e').box(FENCE, 0.55, (a + c) / 2, 0.06, 0.06, c - a, '#2f4d3e')

  // the front: two wings of carved stone, pointed arches, and the great dome over the way in
  const basalt = '#b98a62'
  const pale = '#e6d3b3'
  const front = FENCE - 2
  const arch = (x: number, y: number, z: number, w: number, h: number) => {
    const o = new THREE.Shape()
    o.moveTo(-w, 0)
    o.lineTo(w, 0)
    o.lineTo(w, h * 0.62)
    o.quadraticCurveTo(w * 0.8, h * 0.9, 0, h)
    o.quadraticCurveTo(-w * 0.8, h * 0.9, -w, h * 0.62)
    b.on('plaster').add(new THREE.ShapeGeometry(o), pale, place(x - 0.05, y - 0.14, z, 0, -Math.PI / 2, 0, 1.3, 1.14, 1))
    b.on('paint').finish(0.3, 0, 1.4).add(new THREE.ShapeGeometry(o), '#e89a45', place(x - 0.09, y, z, 0, -Math.PI / 2))
  }
  const dome = (x: number, y: number, z: number, s: number) => {
    b.on('plaster').add(new THREE.CylinderGeometry(s, s * 1.06, s * 1.4, 12), basalt, place(x, y + s * 0.7, z)).add(new THREE.CylinderGeometry(s * 1.2, s * 1.1, s * 0.2, 12), pale, place(x, y + s * 1.45, z))
    b.on('paint').finish(0.55, 0.35).add(new THREE.SphereGeometry(s * 1.05, 18, 10, 0, 6.3, 0, 1.6), '#7d6f62', place(x, y + s * 1.5, z, 0, 0, 0, 1, 1.4, 1)).add(new THREE.ConeGeometry(s * 0.12, s * 1.4, 6), '#d9b36a', place(x, y + s * 3.5, z))
  }
  for (const z of [12, 68]) {
    b.on('plaster').box(FENCE - 0.25, 0, z, 3.5, 10, 32, basalt)
    for (const y of [4.6, 9.7]) b.box(FENCE - 0.25, y, z, 4.1, 0.42, 32.6, pale)
    b.on('paint').finish(0.6).box(FENCE - 0.25, 10.1, z, 2.6, 1.1, 30, '#8d5a44')
    for (let k = -4; k <= 4; k++) {
      arch(front, 0.6, z + k * 3.4, 1, 3.4)
      arch(front, 5.4, z + k * 3.4, 0.75, 3.2)
    }
  }
  b.on('plaster')
  for (const z of [28.6, 36.2, 43.8, 51.4]) b.box(FENCE, 0, z, 2.2, 4, 1.2, basalt)
  b.box(FENCE, 4, 40, 3.6, 9, 24, basalt).box(FENCE, 3.9, 40, 4, 0.35, 24.4, pale).box(FENCE, 12.8, 40, 4.2, 0.45, 25, pale)
  for (let k = -3; k <= 3; k++) arch(FENCE - 1.82, 5, 40 + k * 3.1, 0.8, 4.2)
  // the gable and its clock
  b.on('plaster').box(FENCE, 13.2, 40, 3, 4.6, 7, basalt).box(FENCE, 17.8, 40, 3.4, 0.35, 7.6, pale)
  b.on('paint').finish(0.4, 0, 1.6).add(new THREE.CylinderGeometry(1.5, 1.5, 0.12, 30), '#fff0cf', place(FENCE - 1.56, 15.6, 40, 0, 0, Math.PI / 2))
  b.finish(0.6).box(FENCE - 1.66, 15.6, 40, 0.05, 1.15, 0.1, '#1a1512').box(FENCE - 1.66, 15.56, 40.38, 0.05, 0.1, 0.8, '#1a1512')
  dome(FENCE, 18.1, 40, 3.2)
  for (const z of [27, 53]) dome(FENCE - 0.2, 13, z, 1.3)
  for (const z of [-3.2, 27.2, 52.8, 83.2]) {
    b.on('plaster').box(FENCE - 0.4, 0, z, 3.9, 13.4, 1.8, basalt)
    dome(FENCE - 0.4, 13.4, z, 0.8)
  }
  // the great arches of the train shed
  b.on('paint').finish(0.45, 0.6)
  const span = END + 12 - (FENCE + 1.6)
  for (let z = HEAD; z <= TAIL; z += 15.5) b.add(new THREE.TorusGeometry(span / 2, 0.28, 6, 48, Math.PI), '#3d5a6c', place(FENCE + 1.6 + span / 2, 4.6, z, 0, 0, 0, 1, 0.34, 1))
  for (const x of [0.22, 0.5, 0.78]) b.box(FENCE + 1.6 + span * x, 4.6 + (span / 2) * 0.34 * Math.sin(Math.acos(1 - 2 * x)) - 0.1, (HEAD + TAIL) / 2, 0.2, 0.2, TAIL - HEAD, '#3d5a6c')

  const hang = (m: THREE.Object3D, x: number, y: number, z: number, yaw: number) => {
    m.position.set(x, y, z)
    m.rotation.y = yaw
    scene.add(m)
  }
  const name = ['छत्रपती शिवाजी महाराज टर्मिनस', 'CHHATRAPATI SHIVAJI MAHARAJ TERMINUS']
  hang(board(font, name, 20, 2.3), FENCE - 1.86, 11.4, 40, -Math.PI / 2)
  PLATFORMS.forEach((p, i) => {
    for (const z of [HEAD + 15, TAIL - 17]) hang(board(font, ['सीएसएमटी', 'CSMT'], 3.2, 1.3), p.back + (p.edge - p.back) * 0.5, 3.3, z, Math.PI / 2)
    hang(board(font, [`PLATFORM ${i + 1}`, `${p.to} · ${p.local}`], 2.8, 0.85, '#14202b', '#ffb53f'), p.back + (p.edge - p.back) * 0.5, 3.2, 8, 0)
  })
  hang(board(font, ['TICKETS · तिकीट'], 4.6, 0.7, '#14202b', '#ffffff'), FENCE - 1.86, 3.5, 40, -Math.PI / 2)

  // platform furniture: snack stalls, benches, bins and the big clocks
  const [wood, red] = ['#8a5a36', '#c0392b']
  b = t
  for (const f of C.PLATFORM) {
    if (f.kind === 'stall') {
      b.on('paint').finish(0.7).box(f.x, 0.1, f.z, 1.2, 1.05, 2.2, '#2f6f8f').box(f.x, 1.15, f.z, 1.4, 0.07, 2.4, '#c9ccd0')
      for (const s of [-1, 1]) for (const o of [-1, 1]) b.box(f.x + s * 0.6, 1.2, f.z + o * 1.08, 0.07, 1.35, 0.07, '#44474d')
      b.box(f.x, 2.55, f.z, 1.7, 0.09, 2.7, red).finish(0.4, 0, 1.8).box(f.x + 0.86, 2.2, f.z, 0.03, 0.34, 2.3, '#ffd45e')
      b.finish(0.5, 0.2)
      for (let k = -3; k <= 3; k++) b.add(new THREE.CylinderGeometry(0.11, 0.09, 0.26, 8), ['#d9942b', '#b8432f', '#6e9b3a'][(k + 3) % 3], place(f.x + 0.3, 1.35, f.z + k * 0.28))
      b.add(new THREE.CylinderGeometry(0.26, 0.2, 0.3, 10), '#a9adb3', place(f.x - 0.25, 1.37, f.z - 0.6))
    } else {
      b.on('paint').finish(0.6)
      for (let k = 0; k < 3; k++) b.box(f.x - 0.18 + k * 0.18, 0.55, f.z, 0.14, 0.06, 2.4, wood)
      for (let k = 0; k < 2; k++) b.box(f.x - 0.3, 0.8 + k * 0.22, f.z, 0.06, 0.15, 2.4, wood)
      b.finish(0.4, 0.7)
      for (const o of [-1.05, 0, 1.05]) b.box(f.x, 0.1, f.z + o, 0.5, 0.46, 0.08, '#3a3d44').box(f.x - 0.32, 0.55, f.z + o, 0.06, 0.55, 0.06, '#3a3d44')
      b.finish(0.6).box(f.x, 0.1, f.z + 1.6, 0.42, 0.75, 0.42, '#2f7d4f')
    }
  }
  for (const p of PLATFORMS) {
    const x = (p.back + p.edge) / 2
    for (const z of [HEAD + 26, TAIL - 30]) {
      b.on('paint').finish(0.4, 0.6).box(x, 3.6, z, 0.06, 0.55, 0.06, '#2c2d33')
      b.add(new THREE.CylinderGeometry(0.42, 0.42, 0.18, 20), '#2c2d33', place(x, 3.25, z, Math.PI / 2))
      b.finish(0.5, 0, 1.4).add(new THREE.CylinderGeometry(0.35, 0.35, 0.21, 20), '#fdf3da', place(x, 3.25, z, Math.PI / 2))
      for (const s of [-1, 1]) b.finish(0.6).box(x, 3.22, z + s * 0.115, 0.035, 0.26, 0.01, '#17140f').box(x + 0.08, 3.23, z + s * 0.115, 0.18, 0.035, 0.01, '#17140f')
    }
    // white dashes where the doors will stop
    b.on('paint').finish(0.8)
    for (const z of GAPS) b.box(p.edge - p.way * 0.28, 0.115, z, 0.24, 0.012, 0.9, '#f3efe4')
  }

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
  private trains: { cars: THREE.LOD[]; run: Service | null; z: number; v: number; stop: number; state: 'in' | 'halt' | 'out' | 'gone'; t: number; side: number; told: boolean }[] = []
  /** The lit boards over each platform, saying where the next one goes and when. */
  private boards: { cv: HTMLCanvasElement; map: THREE.CanvasTexture; said: string }[] = []
  private folk: Traveller[] = []
  private r = rng(41)
  /** Metres to the closest train that is on the move or standing. */
  nearest(x: number, z: number) {
    let best = 999
    // a standing train only hums
    for (const t of this.trains) for (const { visible, position: p } of t.cars) if (visible) best = Math.min(best, Math.hypot(p.x - x, Math.max(0, Math.abs(p.z - z) - 7)) + (t.v < 0.5 ? 45 : 0))
    return best
  }

  /** Called as a train pulls in, with its platform. */
  arriving: (platform: number) => void = () => {}

  constructor(scene: THREE.Scene, private crowd: Crowd, coaches: THREE.BufferGeometry[][], material: THREE.Material, private font: string) {
    PLATFORMS.forEach((p) => {
      const cv = document.createElement('canvas')
      ;[cv.width, cv.height] = [512, 160]
      const map = new THREE.CanvasTexture(cv)
      map.colorSpace = THREE.SRGBColorSpace
      map.anisotropy = 8
      const face = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 1.31), new THREE.MeshBasicMaterial({ map }))
      for (const z of [HEAD + 40, TAIL - 45]) {
        for (const yaw of [0, Math.PI]) {
          const m = face.clone()
          m.position.set((p.back + p.edge) / 2, 3.35, z + (yaw ? -0.03 : 0.03))
          m.rotation.y = yaw
          scene.add(m)
        }
      }
      this.boards.push({ cv, map, said: '' })
    })
    PLATFORMS.forEach((p, side) => {
      const cars: THREE.LOD[] = []
      for (let k = 0; k < COACHES; k++) {
        // the full coach close up, the plain one further off
        const m = new THREE.LOD()
        coaches[k].forEach((shape, i) => {
          const level = new THREE.Mesh(shape, material)
          level.receiveShadow = true
          m.addLevel(level, i * 48)
        })
        // the first cab faces the other way
        if (k === 0) m.rotation.y = Math.PI
        m.position.set(p.track, 0.14, 0)
        scene.add(m)
        cars.push(m)
      }
      // the first is standing at the platform when you arrive, and two more are on their way
      const train = { cars, run: RUNS[side], z: MIDDLE, v: FAST, stop: MIDDLE, state: 'in' as const, t: 9, side, told: false }
      this.trains.push([{ ...train, state: 'halt' as const }, { ...train, z: -420 }, { ...train, state: 'gone' as const, t: 6 }, { ...train, z: -880 }][side])
    })

    const bodies = [MAN, MAN, WOMAN, STUDENT, AUNTY, UNCLE, TIFFIN, GIRL, LAD, CALLER]
    const acts: Act[] = ['stand', 'stand', 'stand', 'text', 'talk', 'call']
    PLATFORMS.forEach((p, side) => {
      for (let i = 0; i < p.folk; i++) {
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
    const at = GAPS.reduce((best, g) => (Math.abs(g - z) < Math.abs(best - z) ? g : best))
    return { x: p.edge + p.way * 0.25, z: at }
  }

  private move(dt: number, eye: C.P) {
    for (const t of this.trains) {
      if (t.run) this.keepTime(t, t.run)
      else t.t -= dt
      if (t.run) {
        // the timetable has it
      } else if (t.state === 'gone' && t.t < 0) {
        t.z = HIDDEN
        t.v = FAST
        t.state = 'in'
        t.told = false
      } else if (t.state === 'in') {
        const left = t.stop - t.z
        t.v = Math.min(FAST, Math.sqrt(Math.max(0, 2 * 1.4 * left)) + 0.3)
        t.z += Math.min(left, t.v * dt)
        if (left < 260 && !t.told) {
          t.told = true
          this.arriving(t.side)
        }
        if (left < 0.05) {
          t.state = 'halt'
          t.v = 0
          t.t = 11
          this.open(t.side)
        }
      } else if (t.state === 'halt' && t.t < 0) t.state = 'out'
      else if (t.state === 'out') {
        // out the way it came, with the driver at the other end
        t.v = Math.min(FAST, t.v + 1.2 * dt)
        t.z -= t.v * dt
        if (t.z < HIDDEN) {
          t.state = 'gone'
          t.t = 8 + this.r() * 12
        }
      }
      const now = t.run?.now(TIME.now)
      t.cars.forEach((car, k) => {
        const off = (k - (COACHES - 1) / 2) * COACH
        const p = car.position
        if (now && t.run) {
          const at = t.run.place(now.s - off)
          p.set(at.x, at.y, at.z)
          car.visible = !at.dark || !t.run.place(now.s - off - 7).dark
          if (ABOARD.line === t.run && ABOARD.coach === k) car.visible = false
        } else {
          p.z = t.z + off
          car.visible = t.state !== 'gone'
        }
        car.visible &&= Math.abs(p.z - eye.z) < 640 && Math.abs(p.x - eye.x) < 520
      })
    }
  }

  /** What a train on the timetable is doing, as far as CSMT is concerned. */
  private keepTime(t: Station['trains'][number], run: Service) {
    const now = run.now(TIME.now)
    t.z = t.stop - now.s
    t.v = now.speed
    const was = t.state
    t.state = now.at === 0 ? 'halt' : now.dir < 0 && now.next === 0 ? 'in' : 'out'
    t.t = now.at === 0 ? now.left : run.until(TIME.now, 0, 0)
    if (t.state === 'halt' && was !== 'halt') this.open(t.side)
    if (t.state !== 'in') t.told = false
    else if (now.s < 260 && !t.told) {
      t.told = true
      this.arriving(t.side)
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

  private show() {
    for (const t of this.trains) {
      const p = PLATFORMS[t.side]
      const board = this.boards[t.side]
      // the run in from the hills takes most of a minute
      const left = t.run ? t.t : t.state === 'in' ? (t.stop - t.z) / FAST + 9 : t.t + 48
      const when = t.state === 'halt' ? 'AT THE PLATFORM' : t.state === 'in' && left < 20 ? 'ARRIVING NOW' : t.state === 'out' && t.stop - t.z < 200 ? 'LEAVING' : `NEXT IN ${Math.max(1, Math.ceil(Math.max(20, left) / 10) * 10)} SEC`
      if (when === board.said) continue
      board.said = when
      const c = board.cv.getContext('2d')!
      c.fillStyle = '#0b0d10'
      c.fillRect(0, 0, 512, 160)
      c.textBaseline = 'middle'
      c.fillStyle = '#ffb53f'
      c.font = `800 62px ${this.font}, "Nirmala UI", sans-serif`
      c.fillText(`${t.side + 1}  ${p.to.toUpperCase()}  ${p.local}`, 22, 52, 468)
      c.fillStyle = t.state === 'halt' ? '#59e08a' : '#e9e4da'
      c.font = `700 46px ${this.font}, sans-serif`
      c.fillText(when, 22, 118, 468)
      board.map.needsUpdate = true
    }
  }

  step(dt: number, eye: C.P) {
    this.move(dt, eye)
    this.show()
  }
}
