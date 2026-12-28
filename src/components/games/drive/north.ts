import * as THREE from 'three'
import { Grove } from '../shared/grove'
import { Blocks, Heap } from '../shared/kit'
import type { Look } from '../shared/look'
import { place } from '../shared/models'
import { PHONE } from '../shared/phone'
import { bandra } from './bandra'
import type { Crowd } from './crowd'
import { andheri, bkc } from './east'
import { airport, juhu } from './juhu'
import { buildDecor } from './decor'
import * as L from './land'
import { ground } from './roads'
import { Signs } from './signs'
import { Site, type Stock } from './site'
import { THINGS } from './things'
import { coast, gorai } from './coast'
import { fort } from './fort'
import { greens } from './greens'
import { bhayandar, mira } from './mira'
import { navi, setu } from './navi'
import { forest, hills, park } from './park'
import { ghodbunderSide, mulund, thane } from './thane'
import { ghodbunder, uttan } from './vasai'
import { airoli, harbour, vashi } from './vashi'
import { dharavi, eastside, powai, railway } from './tracks'
import { borivaliSide, filmCity, goregaonSide, kandivaliSide, maladSide } from './far'

/* Everything north of the creek, put up one district at a time so that the game can start before it is all there. */

interface Stage {
  scene: THREE.Scene
  mesh(b: Pick<Blocks, 'each'>, far?: number, side?: number): THREE.Group
  plant(...g: Grove[]): void
}
const DISTRICTS = [ground, bandra, juhu, airport, bkc, andheri, railway, dharavi, eastside, powai, goregaonSide, maladSide, kandivaliSide, borivaliSide, filmCity, coast, gorai, hills, forest, park, setu, navi, fort, greens, mira, bhayandar, uttan, ghodbunder, mulund, thane, ghodbunderSide, vashi, airoli, harbour]
const [along, over, side, spot, UP] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(0, 1, 0)]
/** How far off each pile is drawn, and how big its squares are. */
const [WALLS, TRIM, SMALL]: [number, number][] = PHONE ? [[430, 190], [150, 72], [80, 48]] : [[900, 190], [270, 72], [140, 48]]
/** And how far off anything that turns or runs on rails. */
const RIDE = 520

/** Trees and parked cars are dropped where a building turned out to be in the way. */
const LOOSE = new Set<string>(['tree', 'rain', 'palm', 'mast', 'bush', 'bloom', 'jungle', 'bench', 'bin', 'bus', 'car', 'hatch', 'taxi', 'auto', 'truck', 'scooter', 'bike'])
function indoors(x: number, z: number) {
  for (const b of L.SOLID.at(x, z)) {
    if (b.h < 2.4 || b.w * b.d < 14) continue
    const dx = x - b.x, dz = z - b.z, c = Math.cos(b.a ?? 0), s = Math.sin(b.a ?? 0)
    if (Math.abs(dx * c + dz * s) < b.w / 2 - 0.2 && Math.abs(dz * c - dx * s) < b.d / 2 - 0.2) return true
  }
  return false
}
/** The nearest spot with room to stand, or nothing if there is none close by. */
function aside(f: { x: number; z: number }) {
  if (!L.blocked(f.x, f.z, 0.22)) return f
  for (const r of [0.5, 0.9, 1.4, 2])
    for (let i = 0; i < 8; i++) {
      const p = { x: f.x + Math.cos(i * 0.785) * r, z: f.z + Math.sin(i * 0.785) * r }
      if (!L.blocked(p.x, p.z, 0.22)) return p
    }
  return null
}

export class North {
  readonly stock: Stock
  private todo: (() => void)[] = []
  private rides: { cars: THREE.Mesh[]; at: number[]; path: THREE.Vector3[]; up?: THREE.Vector3[]; gap: number; mid: THREE.Vector3 }[] = []
  private wheels: { g: THREE.Object3D; m: THREE.Object3D; rate: number; flat: boolean; swing?: number; hung?: { m: THREE.InstancedMesh; n: number; r: number } }[] = []
  /** Turn the shop signs up as it gets dark. */
  neon: (night: number) => void = () => {}

  constructor(private stage: Stage, private look: Look, private font: string, private water: THREE.Material, private crowd: Crowd) {
    L.clearGround()
    this.stock = { lists: new Map(), signs: new Signs(look, font), folk: [], shops: [], wires: [], floors: [], water: [], turning: [], running: [] }
    const walls = new Heap(), trim = new Heap(), small = new Heap()
    DISTRICTS.forEach((build, i) =>
      this.todo.push(() => {
        const k = new Site(this.stock, 400 + i * 17)
        build(k)
        walls.add(k.b)
        trim.add(k.t)
        small.add(k.s)
      }),
    )
    // then put it all together, one material at a time
    this.todo.push(() => {
      const put = (h: Heap, far: number, side: number) => h.surfaces.map((s) => () => void stage.mesh(h.take(s), far, side))
      this.todo.unshift(...put(walls, ...WALLS), ...put(trim, ...TRIM), ...put(small, ...SMALL))
    })
    this.todo.push(() => this.shops(), () => this.copies(), () => this.extras(), () => this.trains(), () => this.people())
  }

  private all = 0
  /** How much of it is up, from 0 to 1. */
  get share() {
    return this.all / (this.all + this.todo.length)
  }
  /** Put up the next part. False once there is nothing left to do. */
  build() {
    this.todo.shift()?.()
    this.all++
    return this.todo.length > 0
  }

  private shops() {
    const t = new Blocks()
    this.neon = buildDecor(t, this.stage.scene, this.stock.shops, this.font)
    this.stage.mesh(t, ...TRIM)
  }

  private copies() {
    for (const [kind, all] of this.stock.lists) {
      const { levels, dye, shadow } = THINGS[kind]
      const list = LOOSE.has(kind) ? all.filter((p) => (p.y ?? 0) > 1.2 || !indoors(p.x, p.z)) : all
      this.stage.plant(new Grove(this.look, levels(), list, dye, shadow))
    }
  }

  private extras() {
    const { stock, stage, look } = this
    stock.signs.map.needsUpdate = true
    const line = new THREE.BufferGeometry()
    line.setAttribute('position', new THREE.Float32BufferAttribute(stock.wires, 3))
    stage.scene.add(new THREE.LineSegments(line, new THREE.LineBasicMaterial({ color: '#1b1a1d' })))
    const pools = new Blocks('paint')
    for (const { p, y } of stock.water) pools.floor(p, y, '#ffffff')
    if (stock.water.length) stage.scene.add(new THREE.Mesh(pools.geometry('paint'), this.water))
    for (const w of stock.turning) {
      const m = new THREE.Mesh(w.b.geometry(), look.m.paint)
      const g = new THREE.Group().add(m)
      g.position.set(w.x, w.y, w.z)
      g.rotation.y = -w.a
      stage.scene.add(g)
      const one = { g, m, rate: (w.rate * Math.PI * 2) / 60, flat: !!w.flat, swing: w.swing }
      if (!w.hung) this.wheels.push(one)
      else {
        const c = new THREE.InstancedMesh(w.hung.b.geometry(), look.m.paint, w.hung.n)
        c.frustumCulled = false
        const tone = new THREE.Color()
        for (let i = 0; i < w.hung.n; i++) c.setColorAt(i, tone.set(['#e8432f', '#f1b21c', '#2b8fc0', '#3f9a58'][i % 4]))
        g.add(c)
        this.wheels.push({ ...one, hung: { m: c, n: w.hung.n, r: w.hung.r } })
      }
    }
  }

  /** The little trains. When they are where is worked out once, so slow climbs and fast drops cost nothing. */
  private trains() {
    for (const { cars, path, up, gap, pace } of this.stock.running) {
      const line = path.map((p) => new THREE.Vector3(p.x, p.y, p.z))
      const at = [0]
      line.forEach((p, i) => at.push(at[i] + p.distanceTo(line[(i + 1) % line.length]) / Math.max(0.5, pace(i))))
      this.rides.push({
        at, path: line, up, gap, mid: line.reduce((a, p) => a.add(p), new THREE.Vector3()).divideScalar(line.length),
        cars: cars.map((b) => {
          const m = new THREE.Mesh(b.geometry(), this.look.m.paint)
          m.castShadow = false
          m.matrixAutoUpdate = false
          this.stage.scene.add(m)
          return m
        }),
      })
    }
  }

  private people() {
    for (const [i, f] of this.stock.folk.entries()) {
      if (PHONE && i % 5 > 1 && f.act !== 'serve') continue
      const p = f.up || f.high || f.act === 'serve' ? f : aside(f)
      if (p) this.crowd.keeper(p.x, p.z, f.a, f.act, f.body, f.high, f.up || L.lift(p.x, p.z))
    }
  }

  draw(clock: number, eye: THREE.Vector3) {
    for (const { cars, at, path, up, gap, mid } of this.rides) {
      const shown = mid.distanceToSquared(eye) < RIDE * RIDE
      if (cars[0].visible !== shown) for (const m of cars) m.visible = shown
      if (!shown) continue
      const n = path.length
      const t = clock % at[n]
      let [lo, hi] = [0, n]
      while (hi - lo > 1) {
        const mid = (lo + hi) >> 1
        if (at[mid] <= t) lo = mid
        else hi = mid
      }
      // points are a metre apart, near enough, so one car is so many points behind the next
      const front = lo + (t - at[lo]) / (at[lo + 1] - at[lo])
      cars.forEach((m, k) => {
        const f = (((front - k * gap) % n) + n) % n
        const i = Math.floor(f)
        const a = path[i], b = path[(i + 1) % n]
        along.subVectors(b, a).normalize()
        over.copy(up ? up[i] : UP)
        side.crossVectors(along, over).normalize()
        over.crossVectors(side, along)
        m.matrix.makeBasis(along, over, side).setPosition(spot.lerpVectors(a, b, f - i))
        m.matrixWorldNeedsUpdate = true
      })
    }
    for (const { g, m, rate, flat, swing, hung } of this.wheels) {
      g.visible = g.position.distanceToSquared(eye) < RIDE * RIDE
      if (!g.visible) continue
      const a = swing ? Math.sin(clock * rate) * swing : clock * rate
      if (flat) m.rotation.y = a
      else m.rotation.x = a
      if (!hung) continue
      for (let i = 0; i < hung.n; i++) {
        const q = a + (i * Math.PI * 2) / hung.n
        hung.m.setMatrixAt(i, place(0, Math.cos(q) * hung.r, Math.sin(q) * hung.r, Math.sin(clock * 1.3 + i) * 0.06))
      }
      hung.m.instanceMatrix.needsUpdate = true
    }
  }
}
