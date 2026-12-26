import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { heaven, spot, type Heaven, type Hour, type Look, type Surface } from './look'

const FACES = [
  { n: [1, 0, 0], v: [[1, 0, 1], [1, 0, 0], [1, 1, 0], [1, 1, 1]] },
  { n: [-1, 0, 0], v: [[0, 0, 0], [0, 0, 1], [0, 1, 1], [0, 1, 0]] },
  { n: [0, 1, 0], v: [[0, 1, 1], [1, 1, 1], [1, 1, 0], [0, 1, 0]] },
  { n: [0, -1, 0], v: [[0, 0, 0], [1, 0, 0], [1, 0, 1], [0, 0, 1]] },
  { n: [0, 0, 1], v: [[0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1]] },
  { n: [0, 0, -1], v: [[1, 0, 0], [0, 0, 0], [0, 1, 0], [1, 1, 0]] },
]
const tint = new THREE.Color()
const vec = new THREE.Vector3()

interface Pile {
  pos: number[]
  nor: number[]
  uv: number[]
  col: number[]
  surf: number[]
  idx: number[]
}

/** Collects shapes by material, so a whole city is a handful of draw calls. */
export class Blocks {
  private piles = new Map<Surface, Pile>()
  private at!: Pile
  private rough = 0.85
  private metal = 0
  private glow = 0

  constructor(surface: Surface = 'paint') {
    this.on(surface)
  }

  on(s: Surface) {
    let p = this.piles.get(s)
    if (!p) this.piles.set(s, (p = { pos: [], nor: [], uv: [], col: [], surf: [], idx: [] }))
    this.at = p
    return this
  }

  /** `glow` of -1 keeps a part's own colour when the whole thing is tinted. */
  finish(rough: number, metal = 0, glow = 0) {
    this.rough = rough
    this.metal = metal
    this.glow = glow
    return this
  }

  private put(x: number, y: number, z: number, nx: number, ny: number, nz: number, u: number, v: number) {
    const p = this.at
    p.pos.push(x, y, z)
    p.nor.push(nx, ny, nz)
    p.uv.push(u, v)
    p.col.push(tint.r, tint.g, tint.b)
    p.surf.push(this.rough, this.metal, this.glow)
  }

  /** `x, z` is the middle of the box and `y` is its foot. */
  box(x: number, y: number, z: number, w: number, h: number, d: number, color: string, yaw = 0) {
    tint.set(color)
    const c = Math.cos(yaw)
    const s = Math.sin(yaw)
    for (const f of FACES) {
      if (f.n[1] < 0 && y <= 0.01) continue
      const at = this.at.pos.length / 3
      const [nx, ny, nz] = f.n
      for (const v of f.v) {
        const a = (v[0] - 0.5) * w
        const b = (v[2] - 0.5) * d
        const px = x + a * c - b * s
        const pz = z + a * s + b * c
        const flat = ny !== 0
        this.put(px, y + v[1] * h, pz, nx * c - nz * s, ny, nx * s + nz * c, flat ? px : nx ? b + z : a + x, flat ? pz : y + v[1] * h)
      }
      this.at.idx.push(at, at + 1, at + 2, at, at + 2, at + 3)
    }
    return this
  }

  /** Four corners in order. Flat ones always face up. */
  quad(p: number[][], color: string, uv?: number[][]) {
    tint.set(color)
    const [a, b, c] = p
    let n = [
      (b[1] - a[1]) * (c[2] - a[2]) - (b[2] - a[2]) * (c[1] - a[1]),
      (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]),
      (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]),
    ]
    const l = Math.hypot(...n) || 1
    const flip = n[1] / l < -0.3
    n = n.map((v) => (flip ? -v : v) / l)
    const at = this.at.pos.length / 3
    p.forEach((v, i) => {
      const [u, w] = uv ? uv[i] : Math.abs(n[1]) > 0.5 ? [v[0], v[2]] : [v[0] + v[2], v[1]]
      this.put(v[0], v[1], v[2], n[0], n[1], n[2], u, w)
    })
    if (flip) this.at.idx.push(at, at + 2, at + 1, at, at + 3, at + 2)
    else this.at.idx.push(at, at + 1, at + 2, at, at + 2, at + 3)
    return this
  }

  /** A strip along a line of points, `from` to `to` metres to its right, with an optional height at each side. */
  strip(p: { x: number; z: number }[], from: number, to: number, y: number, color: string | ((i: number) => string | null), loop = false, y2 = y) {
    const n = p.length
    const side = (i: number) => {
      const a = p[loop ? (i + n - 1) % n : Math.max(0, i - 1)]
      const b = p[loop ? (i + 1) % n : Math.min(n - 1, i + 1)]
      const l = Math.hypot(b.x - a.x, b.z - a.z) || 1
      return [-(b.z - a.z) / l, (b.x - a.x) / l]
    }
    for (let i = 0; i < (loop ? n : n - 1); i++) {
      const paint = typeof color === 'string' ? color : color(i)
      if (!paint) continue
      const j = (i + 1) % n
      const s = side(i)
      const t = side(j)
      this.quad(
        [
          [p[i].x + s[0] * from, y, p[i].z + s[1] * from],
          [p[j].x + t[0] * from, y, p[j].z + t[1] * from],
          [p[j].x + t[0] * to, y2, p[j].z + t[1] * to],
          [p[i].x + s[0] * to, y2, p[i].z + s[1] * to],
        ],
        paint,
      )
    }
    return this
  }

  /** A flat floor inside an outline, seen from above. */
  floor(p: { x: number; z: number }[], y: number, color: string) {
    tint.set(color)
    const at = this.at.pos.length / 3
    for (const v of p) this.put(v.x, y, v.z, 0, 1, 0, v.x, v.z)
    for (const [i, j, k] of THREE.ShapeUtils.triangulateShape(p.map((v) => new THREE.Vector2(v.x, v.z)), [])) {
      const up = (p[j].x - p[i].x) * (p[k].z - p[i].z) < (p[j].z - p[i].z) * (p[k].x - p[i].x)
      this.at.idx.push(at + i, at + (up ? j : k), at + (up ? k : j))
    }
    return this
  }

  /** Any three.js shape, moved into place. `bend` can reshape it on the way. */
  add(g: THREE.BufferGeometry, color: string, m?: THREE.Matrix4, bend?: (v: THREE.Vector3) => void) {
    tint.set(color)
    if (bend) {
      const p = g.getAttribute('position')
      for (let i = 0; i < p.count; i++) {
        bend(vec.fromBufferAttribute(p, i))
        p.setXYZ(i, vec.x, vec.y, vec.z)
      }
    }
    if (m) g.applyMatrix4(m)
    const p = g.getAttribute('position')
    const n = g.getAttribute('normal')
    const uv = g.getAttribute('uv')
    const at = this.at.pos.length / 3
    for (let i = 0; i < p.count; i++)
      this.put(p.getX(i), p.getY(i), p.getZ(i), n.getX(i), n.getY(i), n.getZ(i), uv ? uv.getX(i) : 0, uv ? uv.getY(i) : 0)
    if (g.index) for (const i of Array.from(g.index.array)) this.at.idx.push(at + i)
    else for (let i = 0; i < p.count; i++) this.at.idx.push(at + i)
    g.dispose()
    return this
  }

  geometry(s: Surface = 'paint') {
    const p = this.piles.get(s)!
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.Float32BufferAttribute(p.pos, 3))
    g.setAttribute('normal', new THREE.Float32BufferAttribute(p.nor, 3))
    g.setAttribute('uv', new THREE.Float32BufferAttribute(p.uv, 2))
    g.setAttribute('color', new THREE.Float32BufferAttribute(p.col, 3))
    if (s === 'paint') g.setAttribute('surf', new THREE.Float32BufferAttribute(p.surf, 3))
    g.setIndex(p.idx)
    return g
  }

  each(f: (s: Surface, g: THREE.BufferGeometry) => void) {
    for (const [s, p] of this.piles) if (p.idx.length) f(s, this.geometry(s))
  }
}
export const merge = (g: THREE.BufferGeometry[]) => mergeGeometries(g)

const lay = new THREE.Matrix4()
const turn = new THREE.Quaternion()
const size = new THREE.Vector3()
const UP = new THREE.Vector3(0, 1, 0)

/** Scenery is cut into squares this many metres across, and only the squares in view are drawn. */
const PATCH = 140

/** One big shape as several, by square. They share the same corners, so it takes no more memory. */
function split(g: THREE.BufferGeometry) {
  const idx = g.index!
  if (idx.count < 6000) return [g]
  const p = g.getAttribute('position')
  const areas = new Map<string, number[]>()
  for (let i = 0; i < idx.count; i += 3) {
    const [a, b, c] = [idx.getX(i), idx.getX(i + 1), idx.getX(i + 2)]
    const k = `${Math.floor(p.getX(a) / PATCH)},${Math.floor(p.getZ(a) / PATCH)}`
    let l = areas.get(k)
    if (!l) areas.set(k, (l = []))
    l.push(a, b, c)
  }
  const box = new THREE.Box3()
  return [...areas.values()].map((l) => {
    const q = new THREE.BufferGeometry()
    for (const [name, a] of Object.entries(g.attributes)) q.setAttribute(name, a)
    q.setIndex(l)
    box.makeEmpty()
    for (const i of l) box.expandByPoint(vec.fromBufferAttribute(p, i))
    q.boundingSphere = box.getBoundingSphere(new THREE.Sphere())
    return q
  })
}

/** Soft patches of shade under everything that moves. */
export class Shade {
  readonly mesh: THREE.InstancedMesh
  constructor(n: number, dark = 0.62, shape?: THREE.Texture) {
    const g = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2)
    const map = shape ?? spot(`rgba(255,255,255,${dark})`, `rgba(255,255,255,${dark * 0.85})`)
    this.mesh = new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial({ color: '#000000', map, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }), n)
    this.mesh.frustumCulled = false
    this.mesh.renderOrder = 1
  }
  set(i: number, x: number, y: number, z: number, yaw: number, l: number, w: number) {
    this.mesh.setMatrixAt(i, lay.compose(vec.set(x, y, z), turn.setFromAxisAngle(UP, yaw), size.set(l, 1, w)))
    this.mesh.instanceMatrix.needsUpdate = true
  }
}

/** Canvas, light, steady 60 Hz steps and a picture that gets coarser before it gets slower. */
export abstract class Stage {
  readonly scene = new THREE.Scene()
  readonly camera = new THREE.PerspectiveCamera(60, 1, 0.5, 1600)
  protected clock = 0
  protected heaven!: Heaven
  protected hour!: Hour
  protected sun: THREE.DirectionalLight
  readonly renderer: THREE.WebGLRenderer
  private raf = 0
  private last = 0
  private owed = 0
  private late = 0
  private pace = 1 / 60
  private trial = { left: 0, was: 0 }
  private settled = false
  private sharp = 0
  private ratios: number[]
  private watch: ResizeObserver

  constructor(readonly canvas: HTMLCanvasElement, readonly look: Look, hour: Hour, private haze: number) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, stencil: true, powerPreference: 'high-performance' })
    const r = this.renderer
    r.toneMapping = THREE.ACESFilmicToneMapping
    r.shadowMap.enabled = true
    r.shadowMap.type = THREE.PCFShadowMap
    // nothing that casts a long shadow moves, so they are drawn once
    r.shadowMap.autoUpdate = false
    const top = Math.min(1.25, window.devicePixelRatio || 1)
    this.ratios = [top, top * 0.82, top * 0.66, top * 0.52]
    r.setPixelRatio(top)

    this.sun = new THREE.DirectionalLight()
    this.scene.add(this.sun, this.sun.target)
    this.light(hour)

    this.watch = new ResizeObserver(() => this.resize())
    this.watch.observe(canvas)
    this.resize()
  }

  /** Set the time of day. */
  protected light(hour: Hour) {
    if (hour === this.hour) return
    this.hour = hour
    this.heaven?.dispose()
    this.heaven = heaven(this.renderer, hour)
    this.renderer.toneMappingExposure = hour.exposure
    this.scene.background = this.heaven.view
    this.scene.environment = this.heaven.light
    this.scene.environmentIntensity = hour.air
    this.scene.fog = new THREE.FogExp2(hour.haze, this.haze)
    this.sun.color.set(hour.light)
    this.sun.intensity = hour.power
  }

  /** Point the shadow camera at a patch of ground `half` metres across each way. */
  protected shade(x: number, z: number, half: number) {
    const { sun } = this
    sun.target.position.set(x, 0, z)
    sun.position.set(x, 0, z).addScaledVector(this.hour.sun, 600)
    sun.castShadow = true
    const c = sun.shadow.camera
    c.left = c.bottom = -half
    c.right = c.top = half
    const squash = Math.max(0.42, this.hour.sun.y) + 0.24
    c.top = half * squash
    c.bottom = -half * squash
    c.near = 50
    c.far = 1200
    c.updateProjectionMatrix()
    sun.shadow.mapSize.set(4096, 4096)
    sun.shadow.bias = -0.0006
    sun.shadow.normalBias = 0.12
    sun.shadow.radius = 2.4
    this.renderer.shadowMap.needsUpdate = true
  }

  protected run() {
    this.raf = requestAnimationFrame(this.loop)
  }
  protected abstract step(): void
  protected abstract draw(dt: number, mix: number): void

  protected mesh(b: Blocks) {
    const g = new THREE.Group()
    b.each((s, whole) => {
      for (const geo of split(whole)) {
        const m = new THREE.Mesh(geo, this.look.m[s])
        m.castShadow = s !== 'asphalt' && s !== 'grass' && s !== 'paving' && s !== 'sand' && s !== 'fence'
        m.receiveShadow = true
        // the ground goes last, so nothing hidden behind a wall is ever shaded
        if (!m.castShadow) m.renderOrder = 1
        g.add(m)
      }
    })
    this.scene.add(g)
    return g
  }

  /** Many copies of one thing, standing still. */
  /** Many of one thing, in neighbourhoods so those out of sight cost nothing. `dye` is the surface that takes each one's tone. */
  protected copies(b: Blocks, at: { x: number; y?: number; z: number; yaw: number; s: number; tall?: number; tone?: string }[], dye: Surface = 'leaf') {
    const g = new THREE.Group()
    const areas = new Map<string, typeof at>()
    for (const p of at) {
      const k = at.length < 12 ? '' : `${Math.floor(p.x / PATCH)},${Math.floor(p.z / PATCH)}`
      if (!areas.has(k)) areas.set(k, [])
      areas.get(k)!.push(p)
    }
    b.each((s, geo) => {
      for (const area of areas.values()) {
        const m = new THREE.InstancedMesh(geo, this.look.m[s], area.length)
        area.forEach((p, i) => {
          m.setMatrixAt(i, lay.compose(vec.set(p.x, p.y ?? 0, p.z), turn.setFromAxisAngle(UP, p.yaw), size.set(p.s, p.s * (p.tall ?? 1), p.s)))
          if (p.tone && s === dye) m.setColorAt(i, tint.set(p.tone))
        })
        m.castShadow = m.receiveShadow = true
        m.computeBoundingSphere()
        g.add(m)
      }
    })
    this.scene.add(g)
    return g
  }

  private resize() {
    const w = this.canvas.clientWidth || 1
    const h = this.canvas.clientHeight || 1
    this.renderer.setSize(w, h, false)
    this.camera.aspect = w / h
    this.camera.updateProjectionMatrix()
  }

  private loop = (now: number) => {
    this.raf = requestAnimationFrame(this.loop)
    const raw = (now - (this.last || now)) / 1000
    this.last = now
    const dt = Math.min(raw, 0.1)
    this.clock += dt
    this.owed += dt
    while (this.owed >= 1 / 60) {
      this.owed -= 1 / 60
      this.step()
    }
    this.draw(dt, this.owed * 60)
    this.renderer.render(this.scene, this.camera)
    if (this.settled || this.clock < 2 || raw > 0.25) return
    this.pace += (raw - this.pace) * 0.05
    if (this.trial.left && !--this.trial.left && this.pace > this.trial.was * 0.88) {
      // a coarser picture did not help, so something else sets the pace, such as a battery saver
      this.settled = true
      this.renderer.setPixelRatio(this.ratios[--this.sharp])
      this.resize()
      return
    }
    if (this.trial.left) return
    this.late = raw > 0.021 && raw < 0.25 ? this.late + 1 : Math.max(0, this.late - 0.4)
    if (this.late > 24 && this.sharp < this.ratios.length - 1) {
      this.late = 0
      this.trial = { left: 100, was: this.pace }
      this.renderer.setPixelRatio(this.ratios[++this.sharp])
      this.resize()
    }
  }

  dispose() {
    cancelAnimationFrame(this.raf)
    this.watch.disconnect()
    this.scene.traverse((o) => {
      const m = o as THREE.Mesh
      m.geometry?.dispose()
      for (const k of [m.material].flat()) {
        ;(k as THREE.MeshBasicMaterial | undefined)?.map?.dispose()
        k?.dispose()
      }
    })
    this.look.dispose()
    this.heaven.dispose()
    this.sun.dispose()
    this.renderer.dispose()
  }
}

/** Keyboard and on-screen buttons, read the same way by both driving games. */
export class Wheel {
  private keys = new Set<string>()
  readonly touch = { left: false, right: false, gas: false, brake: false }
  onKey: ((code: string) => void) | null = null

  constructor() {
    addEventListener('keydown', this.down)
    addEventListener('keyup', this.up)
    addEventListener('blur', this.clear)
  }
  private down = (e: KeyboardEvent) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return
    const el = e.target as HTMLElement
    const control = el.closest?.('button, a')
    if (control && (e.code === 'Space' || e.code === 'Enter')) return
    if (e.code.startsWith('Arrow') || e.code === 'Space') e.preventDefault()
    if (!e.repeat) this.onKey?.(e.code)
    this.keys.add(e.code)
  }
  private up = (e: KeyboardEvent) => void this.keys.delete(e.code)
  clear = () => {
    this.keys.clear()
    this.touch.left = this.touch.right = this.touch.gas = this.touch.brake = false
  }
  private has(...k: string[]) {
    return k.some((c) => this.keys.has(c))
  }
  /** Positive is right. */
  get turn() {
    return (this.has('KeyD', 'ArrowRight') || this.touch.right ? 1 : 0) - (this.has('KeyA', 'ArrowLeft') || this.touch.left ? 1 : 0)
  }
  get gas() {
    return (this.has('KeyW', 'ArrowUp') || this.touch.gas ? 1 : 0) - (this.has('KeyS', 'ArrowDown') || this.touch.brake ? 1 : 0)
  }
  get hand() {
    return this.has('Space')
  }
  dispose() {
    removeEventListener('keydown', this.down)
    removeEventListener('keyup', this.up)
    removeEventListener('blur', this.clear)
  }
}
