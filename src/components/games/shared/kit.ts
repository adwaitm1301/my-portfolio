import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import type { Grove } from './grove'
import { PHONE } from './phone'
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

/** The corners of one material's shapes, in lists that double in size whenever they are full. */
class Pile {
  /** How many corners there are, and how many of them the triangles have used. */
  n = 0
  used = 0
  pos = new Float32Array(192)
  nor = new Float32Array(192)
  uv = new Float32Array(128)
  col = new Float32Array(192)
  surf = new Float32Array(192)
  idx = new Uint32Array(96)

  grow() {
    for (const k of ['pos', 'nor', 'uv', 'col', 'surf'] as const) this[k] = twice(this[k])
  }
  face(a: number, b: number, c: number) {
    if (this.used + 3 > this.idx.length) {
      const more = new Uint32Array(this.idx.length * 2)
      more.set(this.idx)
      this.idx = more
    }
    this.idx[this.used++] = a
    this.idx[this.used++] = b
    this.idx[this.used++] = c
  }
}
const twice = (a: Float32Array<ArrayBuffer>) => {
  const more = new Float32Array(a.length * 2)
  more.set(a)
  return more
}
/** Reading a colour from its name is slow, and the same few hundred come up again and again. */
const TONES = new Map<string, THREE.Color>()
const dip = (color: string) => {
  let c = TONES.get(color)
  if (!c) TONES.set(color, (c = new THREE.Color(color)))
  tint.copy(c)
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
    if (!p) this.piles.set(s, (p = new Pile()))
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
    if ((p.n + 1) * 3 > p.pos.length) p.grow()
    const i = p.n * 3
    const { pos, nor, uv, col, surf } = p
    pos[i] = x
    pos[i + 1] = y
    pos[i + 2] = z
    nor[i] = nx
    nor[i + 1] = ny
    nor[i + 2] = nz
    uv[p.n * 2] = u
    uv[p.n * 2 + 1] = v
    col[i] = tint.r
    col[i + 1] = tint.g
    col[i + 2] = tint.b
    surf[i] = this.rough
    surf[i + 1] = this.metal
    surf[i + 2] = this.glow
    p.n++
  }

  /** `x, z` is the middle of the box and `y` is its foot. */
  box(x: number, y: number, z: number, w: number, h: number, d: number, color: string, yaw = 0) {
    dip(color)
    const c = Math.cos(yaw)
    const s = Math.sin(yaw)
    for (const f of FACES) {
      if (f.n[1] < 0 && y <= 0.01) continue
      const at = this.at.n
      const [nx, ny, nz] = f.n
      for (const v of f.v) {
        const a = (v[0] - 0.5) * w
        const b = (v[2] - 0.5) * d
        const px = x + a * c - b * s
        const pz = z + a * s + b * c
        const flat = ny !== 0
        this.put(px, y + v[1] * h, pz, nx * c - nz * s, ny, nx * s + nz * c, flat ? px : nx ? b + z : a + x, flat ? pz : y + v[1] * h)
      }
      this.at.face(at, at + 1, at + 2)
      this.at.face(at, at + 2, at + 3)
    }
    return this
  }

  /** Four corners in order. Flat ones always face up. */
  quad(p: number[][], color: string, uv?: number[][]) {
    dip(color)
    const [a, b, c] = p
    let n = [
      (b[1] - a[1]) * (c[2] - a[2]) - (b[2] - a[2]) * (c[1] - a[1]),
      (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]),
      (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]),
    ]
    const l = Math.hypot(...n) || 1
    const flip = n[1] / l < -0.3
    n = n.map((v) => (flip ? -v : v) / l)
    const at = this.at.n
    p.forEach((v, i) => {
      const [u, w] = uv ? uv[i] : Math.abs(n[1]) > 0.5 ? [v[0], v[2]] : [v[0] + v[2], v[1]]
      this.put(v[0], v[1], v[2], n[0], n[1], n[2], u, w)
    })
    this.at.face(at, at + (flip ? 2 : 1), at + (flip ? 1 : 2))
    this.at.face(at, at + (flip ? 3 : 2), at + (flip ? 2 : 3))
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
    dip(color)
    const at = this.at.n
    for (const v of p) this.put(v.x, y, v.z, 0, 1, 0, v.x, v.z)
    for (const [i, j, k] of THREE.ShapeUtils.triangulateShape(p.map((v) => new THREE.Vector2(v.x, v.z)), [])) {
      const up = (p[j].x - p[i].x) * (p[k].z - p[i].z) < (p[j].z - p[i].z) * (p[k].x - p[i].x)
      this.at.face(at + i, at + (up ? j : k), at + (up ? k : j))
    }
    return this
  }

  /** Any three.js shape, moved into place. `bend` can reshape it on the way, and the colour can depend on where a corner ends up. */
  add(g: THREE.BufferGeometry, color: string | ((v: THREE.Vector3) => string), m?: THREE.Matrix4, bend?: (v: THREE.Vector3) => void) {
    if (typeof color === 'string') dip(color)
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
    const at = this.at.n
    for (let i = 0; i < p.count; i++) {
      if (typeof color !== 'string') dip(color(vec.fromBufferAttribute(p, i)))
      this.put(p.getX(i), p.getY(i), p.getZ(i), n.getX(i), n.getY(i), n.getZ(i), uv ? uv.getX(i) : 0, uv ? uv.getY(i) : 0)
    }
    const i3 = g.index?.array
    for (let i = 0; i < (i3?.length ?? p.count); i += 3) this.at.face(at + (i3 ? i3[i] : i), at + (i3 ? i3[i + 1] : i + 1), at + (i3 ? i3[i + 2] : i + 2))
    g.dispose()
    return this
  }

  geometry(s: Surface = 'paint') {
    const p = this.piles.get(s)!
    const g = new THREE.BufferGeometry()
    const list = (a: Float32Array, wide: number) => new THREE.BufferAttribute(a.slice(0, p.n * wide), wide)
    g.setAttribute('position', list(p.pos, 3))
    g.setAttribute('normal', list(p.nor, 3))
    g.setAttribute('uv', list(p.uv, 2))
    g.setAttribute('color', list(p.col, 3))
    if (s === 'paint') g.setAttribute('surf', list(p.surf, 3))
    const idx = p.idx.subarray(0, p.used)
    g.setIndex(new THREE.BufferAttribute(p.n > 65535 ? idx.slice() : new Uint16Array(idx), 1))
    return g
  }

  each(f: (s: Surface, g: THREE.BufferGeometry) => void) {
    for (const [s, p] of this.piles) if (p.used) f(s, this.geometry(s))
  }
}
export const merge = (g: THREE.BufferGeometry[]) => mergeGeometries(g)

const lay = new THREE.Matrix4()
const turn = new THREE.Quaternion()
const size = new THREE.Vector3()
const UP = new THREE.Vector3(0, 1, 0)
const ACROSS = new THREE.Vector3(0, 0, 1)
const tip = new THREE.Quaternion()

/** What to give up on a slow machine, a little at a time: how sharp the picture is, and which of `SPARE` applies.
    Far-off detail goes first, since it costs the most and is missed the least. */
const RUNGS = [[1, 0], [1, 1], [0.82, 1], [0.82, 2], [0.66, 2], [0.52, 2]]

/** Where this machine settled last time, so that it does not have to stutter its way down again. */
const KEPT = 'games-ease'
function kept() {
  try {
    return Math.min(RUNGS.length - 1, Math.max(0, Math.floor(Number(localStorage.getItem(KEPT)) || 0)))
  } catch {
    return 0
  }
}

/** Scenery is cut into squares this many metres across, and only the squares in view are drawn. */
const PATCH = 140

/** A square with fewer triangles than this joins up with the ones around it: drawing ten costs as much as drawing a thousand. */
const FEW = 900

/** One big shape as several, by square. They share the same corners, so it takes no more memory. */
function split(g: THREE.BufferGeometry, side: number) {
  const idx = g.index!
  if (idx.count < 6000 && side >= PATCH) return [g]
  const p = g.getAttribute('position').array
  const i3 = idx.array
  type Square = { i: number; j: number; n: number; l: Uint32Array[] }
  // which square each triangle is in, then how many there are in each, then the triangles themselves
  const squares: Square[] = []
  const own = new Uint16Array(i3.length / 3)
  let [last, was] = [NaN, 0]
  const known = new Map<number, number>()
  for (let i = 0; i < i3.length; i += 3) {
    const a = i3[i] * 3
    const [x, z] = [Math.floor(p[a] / side), Math.floor(p[a + 2] / side)]
    const k = x * 4096 + z
    if (k !== last) {
      last = k
      was = known.get(k) ?? squares.length
      if (was === squares.length) {
        known.set(k, was)
        squares.push({ i: x, j: z, n: 0, l: [] })
      }
    }
    own[i / 3] = was
    squares[was].n += 3
  }
  for (const q of squares) {
    q.l.push(new Uint32Array(q.n))
    q.n = 0
  }
  for (let i = 0; i < i3.length; i += 3) {
    const q = squares[own[i / 3]]
    const l = q.l[0]
    l[q.n++] = i3[i]
    l[q.n++] = i3[i + 1]
    l[q.n++] = i3[i + 2]
  }
  const done: Square[] = []
  let small: Square[] = []
  const sort = (q: Square) => void (q.n < FEW * 3 ? small.push(q) : done.push(q))
  squares.forEach(sort)
  for (const wide of [2, 4]) {
    const into = new Map<string, Square>()
    for (const q of small) {
      const key = `${Math.floor(q.i / wide)},${Math.floor(q.j / wide)}`
      const to = into.get(key)
      if (to) {
        to.l.push(...q.l)
        to.n += q.n
      } else into.set(key, q)
    }
    small = []
    into.forEach(sort)
  }
  const box = new THREE.Box3()
  const wide = g.getAttribute('position').count > 65535
  return [...done, ...small].map(({ l, n }) => {
    const q = new THREE.BufferGeometry()
    for (const [name, a] of Object.entries(g.attributes)) q.setAttribute(name, a)
    const all = wide ? new Uint32Array(n) : new Uint16Array(n)
    let at = 0
    for (const part of l) {
      all.set(part, at)
      at += part.length
    }
    q.setIndex(new THREE.BufferAttribute(all, 1))
    const { min, max } = box.makeEmpty()
    for (let i = 0; i < n; i++) {
      const a = all[i] * 3
      if (p[a] < min.x) min.x = p[a]
      if (p[a] > max.x) max.x = p[a]
      if (p[a + 1] < min.y) min.y = p[a + 1]
      if (p[a + 1] > max.y) max.y = p[a + 1]
      if (p[a + 2] < min.z) min.z = p[a + 2]
      if (p[a + 2] > max.z) max.z = p[a + 2]
    }
    q.boundingBox = box.clone()
    q.boundingSphere = box.getBoundingSphere(new THREE.Sphere())
    return q
  })
}

/** Scenery from several places in one, a material at a time, so that whatever stands side by side is drawn together. */
export class Heap {
  private all = new Map<Surface, THREE.BufferGeometry[]>()
  add(b: Blocks) {
    b.each((s, g) => {
      const l = this.all.get(s)
      if (l) l.push(pack(g))
      else this.all.set(s, [pack(g)])
    })
  }
  get surfaces() {
    return [...this.all.keys()]
  }
  /** Everything of one material. It can only be taken once. */
  take(s: Surface): { each(f: (s: Surface, g: THREE.BufferGeometry) => void): void } {
    const l = this.all.get(s)!
    this.all.delete(s)
    return { each: (f) => f(s, l.length > 1 ? join(l) : l[0]) }
  }
}
type Numbers = Float32Array | Int8Array | Uint8Array | Uint16Array
function join(l: THREE.BufferGeometry[]) {
  const g = new THREE.BufferGeometry()
  for (const [name, first] of Object.entries(l[0].attributes) as [string, THREE.BufferAttribute][]) {
    const parts = l.map((q) => q.getAttribute(name).array as Numbers)
    const all = new (first.array.constructor as new (n: number) => Numbers)(parts.reduce((n, p) => n + p.length, 0))
    let at = 0
    for (const p of parts) {
      all.set(p, at)
      at += p.length
    }
    const a = first.clone()
    a.array = all
    ;(a as { count: number }).count = all.length / first.itemSize
    g.setAttribute(name, a)
  }
  const idx = new Uint32Array(l.reduce((n, q) => n + q.index!.count, 0))
  let [at, from] = [0, 0]
  for (const q of l) {
    const { array, count } = q.index!
    for (let i = 0; i < count; i++) idx[at++] = array[i] + from
    from += q.getAttribute('position').count
  }
  return g.setIndex(new THREE.BufferAttribute(idx, 1))
}

/** The same shape in two thirds of the memory. Once the graphics card has its copy, this one is let go. */
function pack(g: THREE.BufferGeometry) {
  if (g.getAttribute('normal').array instanceof Int8Array) return g
  const n = g.getAttribute('position').count
  const from = (name: string) => g.getAttribute(name).array
  const nor = new Int8Array(n * 4)
  const col = new Uint8Array(n * 3)
  const [a, c] = [from('normal'), from('color')]
  for (let i = 0; i < n; i++)
    for (let k = 0; k < 3; k++) {
      nor[i * 4 + k] = Math.round(a[i * 3 + k] * 127)
      col[i * 3 + k] = Math.round(Math.min(1, c[i * 3 + k]) * 255)
    }
  g.setAttribute('normal', new THREE.BufferAttribute(nor, 4, true))
  g.setAttribute('color', new THREE.BufferAttribute(col, 3, true))
  if (g.hasAttribute('surf')) {
    const s = from('surf')
    const wide = new Float32Array(n * 4)
    for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) wide[i * 4 + k] = s[i * 3 + k]
    g.setAttribute('surf', new THREE.Float16BufferAttribute(wide, 4))
  }
  return g
}
const letGo = (g: THREE.BufferGeometry) => {
  for (const a of [...Object.values(g.attributes), g.index!] as THREE.BufferAttribute[]) a.onUpload(() => void (a.array = new Uint8Array(0)))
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
  set(i: number, x: number, y: number, z: number, yaw: number, l: number, w: number, slope = 0) {
    turn.setFromAxisAngle(UP, yaw)
    if (slope) turn.multiply(tip.setFromAxisAngle(ACROSS, slope))
    this.mesh.setMatrixAt(i, lay.compose(vec.set(x, y, z), turn, size.set(l, 1, w)))
    this.mesh.instanceMatrix.needsUpdate = true
  }
}

/** How far things are drawn, as a share of the usual, for each step of saving. */
const SPARE = [1, 0.8, 0.64]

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
  private smooth = 0
  private rung = 0
  private tries = 2
  private patience = 2
  private top: number
  private watch: ResizeObserver
  /** Scenery that is only drawn from so far away. */
  private veils: { m: THREE.Mesh; at: THREE.Vector3; reach: number; wide: number; top: number; lost: boolean }[] = []
  private groves: Grove[] = []
  /** New scenery, drawn once wherever it is, so that driving up to it later costs nothing. */
  private fresh: THREE.Mesh[] = []
  private turnOf = 0
  /** The patch of ground the shadows were last worked out for. */
  private lit = { x: 0, z: 0, half: 0 }
  /** How much has been given up for speed so far, once a coarser picture was no longer enough: 0, 1 or 2. */
  protected thrift = 0

  constructor(readonly canvas: HTMLCanvasElement, readonly look: Look, hour: Hour, private haze: number) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, stencil: true, powerPreference: 'high-performance' })
    const r = this.renderer
    r.toneMapping = THREE.ACESFilmicToneMapping
    r.shadowMap.enabled = true
    r.shadowMap.type = THREE.PCFShadowMap
    // nothing that casts a long shadow moves, so they are drawn once
    r.shadowMap.autoUpdate = false
    this.top = Math.min(PHONE ? 1.1 : 1.25, window.devicePixelRatio || 1)
    this.rung = kept()
    this.thrift = RUNGS[this.rung][1]
    r.setPixelRatio(this.top * RUNGS[this.rung][0])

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
    this.heaven = heaven(this.renderer, hour, PHONE ? 256 : 768)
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
    this.lit = { x, z, half }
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
    sun.shadow.mapSize.setScalar(PHONE ? 2048 : 4096)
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

  /** Scenery, cut into squares `side` metres across that are only drawn from `far` metres or nearer. */
  protected mesh(b: { each(f: (s: Surface, g: THREE.BufferGeometry) => void): void }, far = Infinity, side = PATCH) {
    const g = new THREE.Group()
    g.matrixAutoUpdate = false
    b.each((s, whole) => {
      for (const geo of split(pack(whole), side)) {
        const m = new THREE.Mesh(geo, this.look.m[s])
        if (!geo.boundingSphere) geo.computeBoundingSphere()
        letGo(geo)
        m.matrixAutoUpdate = false
        if (far < Infinity) {
          // the squares know their own already: working it out again would go through every corner of the city each time
          if (!geo.boundingBox) geo.computeBoundingBox()
          this.veils.push({ m, at: geo.boundingSphere!.center, reach: far + geo.boundingSphere!.radius, wide: geo.boundingSphere!.radius, top: geo.boundingBox!.max.y, lost: false })
        }
        m.castShadow = s !== 'asphalt' && s !== 'grass' && s !== 'paving' && s !== 'sand' && s !== 'fence'
        m.receiveShadow = true
        // the ground goes last, so nothing hidden behind a wall is ever shaded
        if (!m.castShadow) m.renderOrder = 1
        // a phone has no memory to spare for the far side of town
        if (!PHONE) this.fresh.push(m)
        g.add(m)
      }
    })
    this.scene.add(g)
    return g
  }

  /** Things that look after their own detail. */
  protected plant(...g: Grove[]) {
    for (const k of g) {
      this.groves.push(k)
      k.group.matrixAutoUpdate = false
      this.scene.add(k.group)
    }
  }

  /** Whether the ground itself hides something this wide and this tall. */
  protected behind(_eye: THREE.Vector3, _at: THREE.Vector3, _wide: number, _top: number) {
    return false
  }

  /** Put away whatever is too far off to see. When the shadows are due, bring out everything that throws one. */
  private tidy() {
    const { camera, veils, groves } = this
    camera.updateMatrixWorld()
    const sunlit = this.renderer.shadowMap.needsUpdate ? this.lit : null
    const eye = camera.position
    for (let i = 0; i < veils.length; i++) {
      const v = veils[i]
      const reach = v.reach * SPARE[this.thrift]
      const near = v.at.distanceToSquared(eye) < reach * reach
      // whether something stands in front changes slowly, so only a few are looked at each time
      if (near && (this.jumped || (this.turnOf + i) % 24 === 0)) v.lost = this.behind(eye, v.at, v.wide, v.top)
      v.m.visible = (near && !v.lost) || (!!sunlit && v.m.castShadow && Math.abs(v.at.x - sunlit.x) < sunlit.half + 60 && Math.abs(v.at.z - sunlit.z) < sunlit.half + 60)
    }
    this.turnOf++
    groves.forEach((k, i) => {
      if ((this.turnOf + i) % 3 === 0 || this.jumped) k.update(camera, SPARE[this.thrift] * (PHONE ? 0.7 : 1))
      k.shade(sunlit)
    })
    if (this.jumped) this.settle(1.5)
    this.jumped = false
    for (const m of this.fresh) {
      m.visible = true
      m.frustumCulled = false
    }
  }
  /** Set when the camera has cut to somewhere else, so that nothing turns up a few frames late. */
  protected jumped = true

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
    // a slow machine runs a little behind the clock rather than falling further back with every picture
    this.owed = Math.min(this.owed + dt, 4.5 / 60)
    while (this.owed >= 1 / 60) {
      this.owed -= 1 / 60
      this.step()
    }
    this.draw(dt, this.owed * 60)
    this.tidy()
    this.renderer.render(this.scene, this.camera)
    for (const m of this.fresh) m.frustumCulled = true
    this.fresh.length = 0
    this.keepUp(raw)
  }

  /** Give a little up when pictures keep coming late, and ask for it back after a long smooth stretch. */
  private keepUp(raw: number) {
    if (this.clock < this.patience || raw > 0.25) return
    const late = raw > 0.021
    // the worse it is, the sooner something has to go
    this.late = late ? this.late + (raw > 0.05 ? 3 : raw > 0.034 ? 2 : 1) : Math.max(0, this.late - 0.4)
    this.smooth = late ? Math.max(0, this.smooth - 20) : this.smooth + 1
    if (this.late > 24 && this.rung < RUNGS.length - 1) this.climb(1)
    else if (this.smooth > 900 && this.rung && this.tries) {
      this.tries--
      this.climb(-1)
    }
  }
  private climb(by: number) {
    this.rung += by
    this.late = this.smooth = 0
    const [ratio, thrift] = RUNGS[this.rung]
    this.thrift = thrift
    try {
      localStorage.setItem(KEPT, String(this.rung))
    } catch {}
    if (this.renderer.getPixelRatio() !== this.top * ratio) {
      this.renderer.setPixelRatio(this.top * ratio)
      this.resize()
    }
    this.settle(1)
  }
  /** Things are bound to stutter for the next few seconds, so do not judge by them. */
  protected settle(seconds: number) {
    this.patience = Math.max(this.patience, this.clock + seconds)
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
