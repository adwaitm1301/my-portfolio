import * as THREE from 'three'
import * as C from './city'
import { ABOARD, COACH, HARBOURS, METROS, TIME } from './network'
import { localCoach, metroCoach } from './trains'
import { CREEKLINE } from './vasai'

/* Whatever keeps to a timetable: the metros and the local over the creek to Vasai. */

/** How many metro coaches of each shape can be in view at once. */
const MOST = 28
const UP = new THREE.Vector3(0, 1, 0)

/** Where a train is at any time, going up and down a line and stopping at every station. */
function timetable(stops: number[], top = 19, push = 1.1, wait = 11) {
  const calls = [...stops, ...stops.slice(1, -1).reverse()]
  const legs = calls.map((from, i) => {
    const to = calls[(i + 1) % calls.length]
    const d = Math.abs(to - from)
    const v = Math.min(top, Math.sqrt(d * push))
    return { from, to, d, v, long: d / v + v / push }
  })
  const all = legs.reduce((n, l) => n + l.long + wait, 0)
  return (clock: number) => {
    let t = clock % all
    for (const { from, to, d, v, long } of legs) {
      if (t < wait) return from
      t -= wait
      if (t < long) {
        const up = v / push
        const s = t < up ? (push * t * t) / 2 : t > long - up ? d - (push * (long - t) ** 2) / 2 : v * (t - up / 2)
        return from + Math.sign(to - from) * s
      }
      t -= long
    }
    return stops[0]
  }
}

interface Local {
  cars: THREE.Mesh[]
  x: number
  at: (clock: number) => number
  late: number
  /** Out of sight in a tunnel beyond these two. */
  from: number
  to: number
}

export class Lines {
  private locals: Local[] = []
  private shapes: THREE.BufferGeometry[][]
  /** Coaches with a driver's cab, and those without. */
  private metros: THREE.InstancedMesh[]
  private near: C.P[] = []

  constructor(scene: THREE.Scene, m: THREE.Material) {
    this.metros = [metroCoach(true), metroCoach(false)].map((shape) => {
      const mesh = new THREE.InstancedMesh(shape, m, MOST)
      mesh.frustumCulled = false
      mesh.receiveShadow = true
      mesh.count = 0
      scene.add(mesh)
      return mesh
    })
    // two shapes for each coach: one for standing beside, one for further off
    this.shapes = (['cab', 'general', 'ladies'] as const).map((kind, i) => [localCoach(kind, 71 + i), localCoach(kind, 71 + i, true)])
    const out = CREEKLINE.stop + 60
    for (const [x, stops, late, from, to] of [
      [CREEKLINE.x2, [CREEKLINE.stop, CREEKLINE.far - 80], 0, CREEKLINE.far - 7, out],
    ] as const) {
      const cars = [0, 1, 2, 1, 2, 0].map((kind, i) => {
        const car = new THREE.Mesh(this.shapes[kind][1], m)
        car.userData.kind = kind
        car.position.set(x, 0.14, 0)
        if (!i) car.rotation.y = Math.PI
        scene.add(car)
        return car
      })
      this.locals.push({ cars, x, at: timetable([...stops], 21, 0.9, 14), late, from, to })
    }
  }

  step(clock: number, eye: C.P) {
    const [m, turn, at, one] = [new THREE.Matrix4(), new THREE.Quaternion(), new THREE.Vector3(), new THREE.Vector3(1, 1, 1)]
    const n = [0, 0]
    this.near.length = 0
    for (const line of [...METROS, ...HARBOURS])
      for (let k = 0; k < line.trains; k++) {
        const { s } = line.now(TIME.now, k)
        const middle = line.place(s)
        if (Math.hypot(middle.x - eye.x, middle.z - eye.z) > 640) continue
        this.near.push(middle)
        for (let i = 0; i < line.coaches; i++) {
          if (ABOARD.line === line && ABOARD.train === k && ABOARD.coach === i) continue
          const p = line.place(s + (i - (line.coaches - 1) / 2) * COACH)
          const kind = i === 0 || i === line.coaches - 1 ? 0 : 1
          if (n[kind] >= MOST) continue
          this.metros[kind].setMatrixAt(n[kind]++, m.compose(at.set(p.x, p.y, p.z), turn.setFromAxisAngle(UP, Math.PI / 2 - p.a + (i ? 0 : Math.PI)), one))
        }
      }
    this.metros.forEach((mesh, kind) => {
      mesh.count = n[kind]
      mesh.instanceMatrix.needsUpdate = true
    })
    for (const { cars, x, at, late, from, to } of this.locals) {
      const z = at(clock + late)
      const off = Math.hypot(x - eye.x, z - eye.z)
      cars.forEach((car, i) => {
        const p = z + (i - 2.5) * COACH
        car.visible = off < 560 && p > from && p < to
        car.position.z = p
        car.geometry = this.shapes[car.userData.kind][off < 75 ? 0 : 1]
      })
    }
  }

  /** Metres from here to the closest train. */
  nearest(x: number, z: number) {
    const local = Math.min(...this.locals.map(({ cars, x: u }) => (cars.some((c) => c.visible) ? Math.hypot(u - x, Math.max(0, Math.abs((cars[2].position.z + cars[3].position.z) / 2 - z) - 40)) : 1e9)))
    return Math.min(local, ...this.near.map((p) => Math.hypot(p.x - x, Math.max(0, Math.abs(p.z - z) - 20)))) + 10
  }
}
