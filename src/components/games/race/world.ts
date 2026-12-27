import * as THREE from 'three'
import { Blocks } from '../shared/kit'
import { spot, type Heaven, type Look, type Surface } from '../shared/look'
import { palmShape, personShape, place } from '../shared/models'
import { clamp, rng } from '../shared/rand'
import type { Place } from './circuits'
import { airship, balloon, banks, camper, campTent, farms, feather, marquee, painted, parkedCar, weekend } from './country'
import { corners, dress, frame, room, type Site, type Spot } from './dress'
import type { Flood } from './flood'
import { formula } from './formula'
import { field, fields, hedgerows, streets } from './ground'
import { cut, ease, noise, Raised, skins, Terrain, type Band } from './land'
import type { Line } from './line'
import type { Setting } from './places'
import { crowdLook, PIC } from './sheet'
import type { Shelf } from './shelf'
import { hotel, sights } from './sights'
import { barrio, block, city, kerbside } from './town'
import { mirror, water, yacht } from './water'
import { HALF, KERB, SIDES, STEP, type Track } from './track'
import { copse, farPalm, fir, foliage, hedge, leaves, needles, tree } from './woods'

/** Lies flat, so it throws no shadow and is drawn after everything that stands on it. */
const FLAT = new Set<Surface>(['asphalt', 'grass', 'paving', 'sand'])
/** The harbour wall is this far from the middle of the road. */
const QUAY = 12.5

const m4 = new THREE.Matrix4()
const q4 = new THREE.Quaternion()
const at = new THREE.Vector3()
const size = new THREE.Vector3()
const tint = new THREE.Color()
const UP = new THREE.Vector3(0, 1, 0)

/** Tells whether a spot is inside an outline. The edges are sorted into strips, so each spot is held against a few of them only. */
function inside(line: number[][]) {
  const wide = 16
  const strips = new Map<number, [number[], number[]][]>()
  line.forEach((q, i) => {
    const w = line[(i || line.length) - 1]
    for (let k = Math.floor(Math.min(q[1], w[1]) / wide); k <= Math.floor(Math.max(q[1], w[1]) / wide); k++) {
      if (!strips.has(k)) strips.set(k, [])
      strips.get(k)!.push([q, w])
    }
  })
  return (x: number, z: number) => {
    let is = false
    const near = strips.get(Math.floor(z / wide))
    if (near) for (const [q, w] of near) if (q[1] > z !== w[1] > z && x < ((w[0] - q[0]) * (z - q[1])) / (w[1] - q[1]) + q[0]) is = !is
    return is
  }
}

/** Light that runs along the wires of a net, or sits in its knots. */
const net = (clock: { value: number }, points: boolean) => ({
  uniforms: { clock },
  transparent: true,
  depthWrite: false,
  vertexShader: `uniform float clock; varying vec3 c; varying float far;
    void main(){
      vec4 p = modelViewMatrix * vec4(position, 1.);
      far = -p.z;
      float w = position.x * .011 + position.z * .017 + position.y * .034 - clock * .11;
      c = mix(vec3(.1,.34,1.), mix(vec3(.66,.12,1.), vec3(.04,.8,.86), .5 + .5 * sin(w * 2.3 + 1.7)), .5 + .5 * sin(w * 6.283));
      gl_Position = projectionMatrix * p;
      ${points ? 'gl_PointSize = clamp(560. / far, 2.2, 13.);' : ''}
    }`,
  fragmentShader: `varying vec3 c; varying float far;
    void main(){
      ${points ? 'float a = smoothstep(1., .35, length(gl_PointCoord - .5) * 2.); vec3 q = mix(c * 1.25, vec3(1.), a * a * .6);' : 'float a = .72 - smoothstep(200., 900., far) * .4; vec3 q = c * 1.15;'}
      gl_FragColor = vec4(q, a);
      #include <colorspace_fragment>
    }`,
})

interface Plant {
  x: number
  y: number
  z: number
  yaw: number
  s: number
  tall?: number
  tone?: string
}

/** One circuit and the country around it. Built once with `raise`, then only drawn. */
export class World {
  readonly group = new THREE.Group()
  readonly land: Terrain
  readonly site: Site
  /** What comes off when you look from above, such as the roof of a tunnel. */
  private roof = new THREE.Group()
  private fans: THREE.Mesh[] = []
  private crowd: ReturnType<typeof crowdLook>
  private water: THREE.ShaderMaterial | null = null
  private bulbs!: THREE.InstancedMesh
  private panels: THREE.InstancedMesh | null = null
  private copter = new THREE.Group()
  private rotor!: THREE.Object3D
  private film!: { mat: THREE.Material; map: THREE.CanvasTexture; paper: CanvasRenderingContext2D }
  /** Materials this circuit uses in place of the usual ones. */
  private skin: Partial<Record<Surface, THREE.Material>> = {}
  private country: THREE.Material | null = null
  /** How leaves look from the sun, for their shadows. */
  private shade: THREE.Material
  /** Everything that moves by the clock alone: water, traffic, crowds, lights. */
  private clocks: { value: number }[] = []
  private air = new THREE.Group()
  private ship: THREE.Object3D | null = null
  /** The blaze round the sun. */
  private blaze: THREE.Sprite | null = null
  /** The edge of the sea. The first `quay` points of it run along the harbour wall. */
  private coast: number[][] = []
  private quay = 0

  constructor(private look: Look, private shelf: Shelf, flood: Flood, private heaven: Heaven, readonly t: Track, readonly line: Line, readonly set: Setting, readonly where: Place | 'made', private font: string) {
    const { coast } = this
    const shore = t.land.sea
    if (shore) {
      const o = QUAY * (t.land.quay ?? -1)
      for (let i = Math.round(shore[0] * t.n); i <= shore[1] * t.n; i++) coast.push([t.xs[i] - t.dz[i] * o, t.zs[i] + t.dx[i] * o])
      this.quay = coast.length
      const out = (q: number[]) => [q[0] + 2600, q[1] + 780]
      coast.push(...(t.land.bay ?? [out(coast[this.quay - 1]), out(coast[0])]))
    }
    this.land = new Terrain(t, set.hills, inside(coast), set.bank, set.barrio?.bowl, set.pond)
    this.site = { t, land: this.land, line, b: new Raised(), fans: new Raised('boards'), r: rng(t.seed * 7 + 9), set, where, taken: [], parked: [], people: [], panels: [], screens: [], lamps: [], neon: [], parks: [], beacons: [], under: [] }

    this.crowd = shelf.take('crowd', (own) => {
      const c = crowdLook()
      own(c.mat.map!)
      own(c.mat)
      return c
    })
    const map = shelf.take('foliage', (own) => own(foliage()))
    const green = shelf.take(set.flood ? 'leaves by night' : 'leaves', (own) => {
      const l = leaves(map)
      if (set.flood) flood.add(l.m)
      own(l.m)
      own(l.shade)
      return l
    })
    this.skin.leaf = green.m
    this.shade = green.shade
    this.clocks.push(this.crowd.clock, green.clock)
    const { city: town, fields: farms } = set
    if (town) {
      const { m, clock } = shelf.take(`streets ${JSON.stringify(town.paving)}`, (own) => {
        const s = streets(look, town.paving)
        flood.add(s.m)
        own(s.m)
        return s
      })
      this.clocks.push(clock)
      this.skin.sand = m
    }
    if (farms) this.country = shelf.take(`fields ${JSON.stringify(farms)}`, (own) => own(fields(look, farms)))
  }

  /** Put everything on the land, a piece at a time, so the page can breathe in between. Yields how much stands, from 0 to 1. */
  *raise(wings: [number, number][]): Generator<number, void> {
    const { site: s, set, t, where } = this
    const roof = new Raised()
    if (where === 'abudhabi') hotel(s, roof)
    dress(s)
    yield 0.2
    sights(s, roof)
    const turns = corners(t)
    painted(s, turns)
    if (set.bank) banks(s, turns)
    yield 0.28
    this.ground()
    yield 0.48
    this.rubber()
    this.wings(wings)
    if (t.land.sea) this.harbour()
    if (set.pond) this.lake()
    yield 0.56
    if (set.town) this.town()
    if (set.barrio) barrio(s)
    if (set.city) city(s, set.city)
    yield 0.72
    if (set.lamps) this.masts()
    if (set.fair) this.fair()
    yield 0.78
    this.plants()
    yield 0.84
    this.hang(s.b, this.group)
    this.hang(roof, this.roof)
    yield 0.94
    s.fans.each((_, g) => {
      for (const part of cut(g)) this.fans.push(this.put(part, this.crowd.mat, false))
    })
    this.people()
    this.bulbs = this.lights()
    this.panels = this.posts()
    this.screens()
    this.show('ADWAIT.SITE', [])
    if (!set.hour.night) this.blaze = this.sunlight()
    this.rotor = this.fly()
    this.group.traverse((o) => {
      o.updateMatrix()
      o.matrixAutoUpdate = false
    })
    this.roof.updateMatrix()
    this.roof.matrixAutoUpdate = false
    this.group.add(this.roof, this.copter, this.air)
    if (this.blaze) this.group.add(this.blaze)
  }

  private put(g: THREE.BufferGeometry, m: THREE.Material, casts = true, to: THREE.Object3D = this.group) {
    const mesh = new THREE.Mesh(g, m)
    mesh.castShadow = casts
    mesh.receiveShadow = true
    to.add(mesh)
    return mesh
  }

  private hang(b: Blocks, to: THREE.Object3D) {
    b.each((s, whole) => {
      for (const g of cut(whole)) this.put(g, this.skin[s] ?? this.look.m[s], !FLAT.has(s) && s !== 'fence', to)
    })
  }

  /** Road, kerbs, run-off, and the land from the barriers to the horizon. */
  private ground() {
    const { t, set, land } = this
    const { n, bend, wall, trap, room: free } = t
    const [near, wild] = [new THREE.Color(set.land), new THREE.Color(set.wild ?? set.land)]
    const dry = new THREE.Color('#fff0b8')
    const wash = (base: THREE.Color, green: boolean) => (x: number, z: number, c: THREE.Color) => {
      const f = 0.84 + 0.24 * noise(x * 0.011 + 3, z * 0.011) + 0.1 * noise(x * 0.05, z * 0.05)
      c.copy(base)
      if (green) c.lerp(dry, 0.4 * ease(0.5, 0.85, noise(x * 0.007, z * 0.007 + 9)))
      c.multiplyScalar(f)
    }
    const open: Surface = set.ground === 'paving' ? 'grass' : set.ground
    const grown = wash(wild, open === 'grass')
    const soil = new THREE.Color(set.barrio?.soil)
    const town = (x: number, z: number, c: THREE.Color) => {
      grown(x, z, c)
      if (!land.within(x, z)) c.lerp(soil, 0.9 * ease(30, 52, land.past(x, z)))
    }
    const out = this.put(land.mesh(set.barrio ? town : grown), this.country ?? this.skin[open] ?? this.look.m[open], false)
    out.renderOrder = 2
    const far = this.put(land.horizon(set.far ?? (set.hour.day ? '#a9bd8a' : set.wild ?? set.land), set.hills * 0.7 + 0.35), this.country ?? this.look.m[open], false)
    far.renderOrder = 2

    const turning = (i: number) => {
      for (let q = -5; q <= 2; q++) if (Math.abs(bend[t.wrap(i + q)]) > 0.13) return true
      return false
    }
    const block = (i: number, piece: number) => set.kerb[(i * 2 + piece) % set.kerb.length]
    const shore = (i: number) => land.sea > -90 && i / n > t.land.sea![0] && i / n < t.land.sea![1]
    const grass = t.land.verge === 'gravel'
    const bands: Band[] = [
      { on: 'asphalt', from: -HALF - 0.2, to: HALF + 0.2, y: 0.02, tone: (i) => ['#f1edeb', '#e2dfdf', '#fbf8f5', '#ebe6e2'][Math.floor(i / 37) % 4] },
      { on: 'plaster', from: -HALF + 0.14, to: -HALF + 0.32, y: 0.036, tone: '#e4e0d6' },
      { on: 'plaster', from: HALF - 0.32, to: HALF - 0.14, y: 0.036, tone: '#e4e0d6' },
    ]
    SIDES.forEach((c, k) => {
      const rim = land.rim[k]
      const lay = (on: Surface, a: (i: number) => number, z: (i: number) => number, y: number, more: Partial<Band> & { y2?: number }) => {
        // from the road outwards, whichever side that is
        const y2 = more.y2 ?? y
        bands.push(c > 0 ? { on, from: a, to: z, y, tone: '#ffffff', ...more, y2 } : { on, from: (i) => -z(i), to: (i) => -a(i), tone: '#ffffff', ...more, y: y2, y2: y })
      }
      lay('plaster', () => HALF, () => HALF + KERB, 0.03, { y2: 0.1, tone: (i, p) => (turning(i) ? block(i, p) : null), cut: 2 })
      lay('plaster', () => HALF + KERB, () => HALF + KERB + 0.28, 0.1, { y2: 0, tone: (i, p) => (turning(i) ? block(i, p) : null), cut: 2 })
      const edge = (i: number) => wall[k][i] + 0.35
      if (grass) {
        lay('grass', () => HALF - 0.1, (i) => Math.min(trap[k][i], edge(i)), 0, { tone: (i) => set.edge[i % 12 < 6 ? 0 : 1] })
        lay('sand', (i) => Math.min(trap[k][i], edge(i)), edge, 0, { tone: (i) => (trap[k][i] < edge(i) || trap[k][t.wrap(i + 1)] < edge(t.wrap(i + 1)) ? (i % 2 ? '#e8d6ac' : '#e2cfa2') : null) })
      } else {
        lay('asphalt', () => HALF - 0.1, edge, 0, { tone: set.street ? '#d6d0ca' : (i) => (i % 40 < 20 ? '#fffaf4' : '#efe9e4') })
        // painted stripes where cars run wide
        set.stripes.forEach((tone, q) => {
          const from = HALF + KERB + 1.1 + q * 2.7
          lay('plaster', () => from, () => from + 2, 0.014, { tone: (i) => (wall[k][i] > from + 4 && wall[k][t.wrap(i + 1)] > from + 4 ? tone : null) })
        })
      }
      // the paddock is level with the road
      const yard = (i: number) => rim[i] > wall[k][i] + 0.1
      lay('asphalt', edge, (i) => rim[i] + 0.35, 0, { tone: (i) => (yard(i) || yard(t.wrap(i + 1)) ? '#e9e4e0' : null) })
      if (land.sea > -90 && c === (t.land.quay ?? -1)) lay('paving', edge, () => QUAY + 0.1, 0, { tone: (i) => (shore(i) ? '#e4d8c8' : null) })
      // then the hills begin
      const reach = (d: number) => (i: number) => Math.min(rim[i] + d, Math.max(rim[i] + 0.35, free[k][i] + 1.2))
      const steps = [0.35, 3.5, 9, 18.5, 31]
      const skip = (i: number) => c === (t.land.quay ?? -1) && (shore(i) || shore(t.wrap(i + 1)))
      for (let q = 0; q + 1 < steps.length; q++) lay(set.ground, reach(steps[q]), reach(steps[q + 1]), 0, { y2: q === 3 ? -0.5 : 0, hills: true, wash: wash(near, set.ground === 'grass'), skip })
    })
    for (const [on, g] of skins(t, land, bands)) for (const part of cut(g)) this.put(part, this.skin[on] ?? this.look.m[on], false).renderOrder = 1
  }

  /** Rubber where everyone drives, darker where they brake, and long black lines into the corners. */
  private rubber() {
    const { t, line } = this
    const { n } = t
    const ink: number[] = []
    const shade: number[] = []
    const index: number[] = []
    const across = [-3, -1.6, -0.75, 0.75, 1.6, 3]
    const dark = [0, 0.15, 0.36, 0.36, 0.15, 0]
    for (let i = 0; i < n; i++) {
      const brake = clamp((line.v[i] - line.v[t.wrap(i + 3)]) / 5, 0, 1)
      across.forEach((w, k) => {
        const o = line.o[i] + w
        ink.push(t.xs[i] - t.dz[i] * o, t.ys[i] + 0.03, t.zs[i] + t.dx[i] * o)
        shade.push(0.015, 0.015, 0.018, dark[k] * (0.8 + brake * 0.7) * (0.9 + 0.2 * Math.sin(i * 0.7)))
      })
      const [a, c] = [i * 6, ((i + 1) % n) * 6]
      for (let k = 0; k < 5; k++) index.push(a + k, a + k + 1, c + k, c + k, a + k + 1, c + k + 1)
    }
    for (let i = 0; i < n; i++) {
      const slows = (j: number) => line.v[t.wrap(j)] - line.v[t.wrap(j + 4)] > 2.6
      if (!slows(i) || slows(i - 1)) continue
      for (const [late, side] of [[2, -0.7], [7, 0.8], [4, 2.1]])
        for (const w of [-0.8, 0.8]) {
          const first = ink.length / 3
          for (let k = 0; k <= 16; k++) {
            const j = t.wrap(i + late + k)
            const o = line.o[j] + side * (1 - k / 20) + w + Math.sin(k * 0.3 + i) * 0.1
            for (const e of [-0.15, 0.15]) {
              ink.push(t.xs[j] - t.dz[j] * (o + e), t.ys[j] + 0.034, t.zs[j] + t.dx[j] * (o + e))
              shade.push(0.01, 0.01, 0.012, Math.sin((k / 16) * Math.PI) * 0.6)
            }
            if (k < 16) {
              const q = first + k * 2
              index.push(q, q + 1, q + 2, q + 2, q + 1, q + 3)
            }
          }
        }
    }
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.Float32BufferAttribute(ink, 3))
    g.setAttribute('color', new THREE.Float32BufferAttribute(shade, 4))
    g.setIndex(index)
    const m = this.shelf.take('rubber', (own) => own(new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })))
    for (const part of cut(g)) {
      const mesh = this.put(part, m, false)
      mesh.receiveShadow = false
    }
  }

  /** Where the wing may open: a line across the road and a board on each side. */
  private wings(zones: [number, number][]) {
    const { site: s, t } = this
    for (const [from] of zones) {
      const g = frame(s, from)
      s.b.on('paint').finish(0.55)
      g.box(0, 0.012, 0, 0.3, 0.016, HALF * 2 - 0.7, '#5fae7c')
      for (const [c, k] of [[-1, 0], [1, 1]]) {
        const o = c * Math.min(t.wall[k][t.wrap(from)] - 0.35, HALF + 3)
        s.b.finish(0.5, 0.4)
        g.box(0.06, 0, o, 0.07, 1.4, 0.07, '#8d9097')
        g.panel(0, o - 0.75, 0, o + 0.75, 1.2, 0.8, PIC.mark(3))
      }
    }
  }

  /** The sea, the harbour wall, and yachts tied up along it. */
  private harbour() {
    const { site: s, land, t, coast, quay: n } = this
    const { b, r } = s
    const side = t.land.quay ?? -1
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.Float32BufferAttribute(coast.flatMap(([x, z]) => [x, 0, z]), 3))
    g.setIndex(THREE.ShapeUtils.triangulateShape(coast.map(([x, z]) => new THREE.Vector2(x, z)), []).flat())
    this.flat(g, 0, land.sea, 0)

    const first = Math.round(t.land.sea![0] * t.n)
    b.lift = 0
    for (let i = 0; i + 1 < n; i++) {
      const [q, w] = [coast[i], coast[i + 1]]
      const [y, v] = [t.ys[first + i], t.ys[first + i + 1]]
      b.on('plaster').quad([[q[0], land.sea - 2, q[1]], [w[0], land.sea - 2, w[1]], [w[0], v + 0.02, w[1]], [q[0], y + 0.02, q[1]]], '#c2b7a5')
      b.box((q[0] + w[0]) / 2, (y + v) / 2, (q[1] + w[1]) / 2, STEP + 0.4, 0.28, 0.5, '#e6dccb', Math.atan2(w[1] - q[1], w[0] - q[0]))
      if (i % 5 === 0) b.on('paint').finish(0.4, 0.6).add(new THREE.CylinderGeometry(0.16, 0.2, 0.6, 8), '#24262c', place(q[0], y + 0.5, q[1]))
    }
    const fleet: Plant[] = []
    const moor = (x: number, z: number, yaw: number, k: number, tone: string) => void fleet.push({ x, y: land.sea - 0.35 * k, z, yaw, s: k, tone })
    // two rows moored with their sterns to the quay, then a few out at anchor
    for (let i = 3; i < n - 3; i += 2) {
      const [a, c] = [coast[i - 1], coast[i + 1]]
      const l = Math.hypot(c[0] - a[0], c[1] - a[1])
      const [ox, oz] = [(-side * (c[1] - a[1])) / l, (side * (c[0] - a[0])) / l]
      const k = 0.85 + r() * 0.75
      for (const d of [8 * k + 1.5, 26 + 9 * k]) {
        const [x, z] = [coast[i][0] + ox * d, coast[i][1] + oz * d]
        if (r() < 0.24 || [[-8, 0], [8, 0], [0, 8], [0, -8]].some(([u, v]) => !land.wet(x + u, z + v)) || s.taken.some((q) => (q[0] - x) ** 2 + (q[1] - z) ** 2 < 64)) continue
        s.taken.push([x, z, 0])
        moor(x, z, -Math.atan2(oz, ox), k, ['#f4f2ec', '#f4f2ec', '#1d2f4a', '#f4f2ec', '#26282e'][i % 5])
      }
    }
    for (let k = 0; k < 9; k++) {
      const q = coast[Math.floor(r() * n)]
      const [x, z] = t.land.bay ? [q[0] + (r() - 0.5) * 300, q[1] + 60 + r() * 160] : [q[0] + 110 + r() * 260, q[1] + 30 + r() * 120]
      if (!land.wet(x - 20, z) || !land.wet(x + 20, z) || !land.wet(x, z - 20) || !land.wet(x, z + 20)) continue
      const [yaw, big] = [r() * 6, 2.4 + r() * 1.6]
      // room to swing round the anchor without touching the next one
      if (fleet.every((f) => Math.hypot(f.x - x, f.z - z) > 8 * (f.s + big))) moor(x, z, yaw, big, k % 3 ? '#f4f2ec' : '#1d2f4a')
    }
    this.plant(yacht(), fleet, 'paint')
  }

  /** Still water inside the lap. The ground rises out of it on every side. */
  private lake() {
    const { x, z, r, y } = this.land.pond!
    this.flat(new THREE.CircleGeometry(r * 1.5, 40).rotateX(-Math.PI / 2), x, y, z)
  }

  /** A sheet of water, with this circuit's sky in it. */
  private flat(g: THREE.BufferGeometry, x: number, y: number, z: number) {
    const mat = this.shelf.take('water', (own) => {
      const w = water(this.look.tex('water_n'), 0.0005)
      own(w.city)
      return own(w.mat)
    })
    mirror(mat, this.heaven.view, this.set.hour)
    this.water = mat
    const m = this.put(g, mat, false)
    m.position.set(x, y, z)
    m.renderOrder = 3
  }

  /** Flats and houses wherever they fit, lower beside the road. */
  private town() {
    const { site: s, t, land, set } = this
    const { r } = s
    const { step, keep, tall } = set.town!
    const far = t.size + 110
    for (let x = -far; x < far; x += step)
      for (let z = -far; z < far; z += step) {
        const [hx, hz] = [x + (r() - 0.5) * step * 0.34, z + (r() - 0.5) * step * 0.34]
        const [w, d, tone, lucky, up] = [step * (0.42 + r() * 0.26), step * (0.42 + r() * 0.26), Math.floor(r() * 30), r(), r()]
        const half = Math.hypot(w, d) / 2
        const gap = land.past(hx, hz) - half
        if (lucky > keep || gap < (set.street ? 1.6 : 17) || land.wet(hx, hz) || !room(s, hx, hz, half * 0.82)) continue
        const feet = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, v]) => [hx + (u * w) / 2, hz + (v * d) / 2])
        if (feet.some(([u, v]) => land.wet(u, v))) continue
        const ys = feet.map(([u, v]) => land.at(u, v))
        const base = Math.min(...ys)
        if (Math.max(...ys) - base > 9) continue
        // lower by the road, so it stays in view from above
        block(s.b, { x: hx, z: hz, w, d, h: Math.min(tall * (0.4 + up * 0.6), 12 + Math.max(0, gap) * 0.75) + Math.max(...ys) - base, kind: 'deco', tone }, base - 0.4, gap < 34, r)
        s.taken.push([hx, hz, half * 0.9])
      }
  }

  /** Floodlights on masts, all the way round. */
  private masts() {
    const { site: s, t } = this
    const { b } = s
    const halo: number[] = []
    for (let i = 6; i < t.n; i += 11) {
      const c = i % 2 ? 1 : -1
      const w = t.wall[c < 0 ? 0 : 1][i]
      const g = frame(s, i)
      const [x, z] = g.at(0, c * (w + 2.4))
      if (!room(s, x, z, 0.5)) continue
      b.on('paint').finish(0.45, 0.7)
      g.add(new THREE.CylinderGeometry(0.1, 0.24, 17, 7), '#3a3d45', 0, 7.5, c * (w + 2.4))
      g.box(0, 15.9, c * (w + 2.1), 4.4, 0.2, 0.2, '#3a3d45')
      b.finish(0.4, 0, 9)
      for (const a of [-1.6, -0.55, 0.55, 1.6]) g.box(a, 15.2, c * (w + 1.9), 0.8, 0.62, 0.16, '#f2f6ff')
      halo.push(x, g.y + 15.5, z)
      s.taken.push([x, z, 0.8])
    }
    this.glow(halo, '#dfe8ff', 11, 0.85)

    // street lamps in the town behind
    if (!this.set.city) return
    const posts: Plant[] = []
    const warm: number[] = []
    kerbside(s, this.set.city.paving.pitch, 26, 170, (x, z) => {
      if (!room(s, x, z, 0.3)) return
      const y = s.land.at(x, z)
      posts.push({ x, y, z, yaw: 0, s: 1 })
      warm.push(x, y + 7, z)
    })
    const post = new Blocks().finish(0.5, 0.5)
    post.add(new THREE.CylinderGeometry(0.06, 0.1, 7, 4, 1, true), '#3a3d45', place(0, 3.5, 0)).finish(0.4, 0, 6).add(new THREE.OctahedronGeometry(0.28), '#ffd9a0', place(0, 7, 0))
    this.plant(post, posts, 'paint')
    if (warm.length) this.glow(warm, '#ffb45e', 7, 0.6)
  }

  /** A race weekend in the country: car parks, tents, farms, hedges, balloons. */
  private fair() {
    const { site: s, land, t, set } = this
    const { r } = s
    farms(s, 5)
    const w = weekend(s)
    this.plant(parkedCar(), w.cars, 'paint')
    this.plant(camper(), w.vans, 'paint')
    this.plant(marquee(), w.tents, 'paint')
    this.plant(campTent(), w.camps, 'paint')
    this.plant(feather(), w.flags, 'paint')
    const row: Plant[] = []
    if (set.fields)
      hedgerows(land.half * 0.96, 7, (x, z, yaw) => {
        if (r() < 0.16 || !room(s, x, z, 3) || land.past(x, z) < 31) return
        row.push({ x, y: land.at(x, z), z, yaw, s: 1, tall: 0.75 + r() * 0.6, tone: ['#c9d8a8', '#b4c795', '#dde2b0'][Math.floor(r() * 3)] })
      })
    this.plant(hedge(1), row)

    // balloons on the horizon and an airship over the middle
    const far = t.size
    ;[['#c4261c', '#f0ece2'], ['#1c4f8f', '#f2c51d'], ['#e2632a', '#2b2d34'], ['#1f7a4d', '#f0ece2']].forEach(([a, c], k) => {
      const at = k * 1.7 + t.seed
      const d = far * (0.62 + r() * 0.5)
      const m = new THREE.Mesh(balloon(a, c).geometry(), this.look.m.paint)
      m.position.set(Math.cos(at) * d, land.mean + 62 + r() * 58, Math.sin(at) * d)
      m.scale.setScalar(1.25 + r() * 0.5)
      this.air.add(m)
    })
    this.ship = new THREE.Group()
    airship().each((on, g) => this.ship!.add(new THREE.Mesh(g, this.look.m[on])))
    this.air.add(this.ship)
  }

  private plants() {
    const { site: s, t, land, set } = this
    const { r } = s
    const grows = (x: number, z: number) => Math.sin(x * 0.019 + t.seed) + Math.cos(z * 0.022 - t.seed) + 0.7 * Math.sin((x + z) * 0.047) > set.open
    const tone = () => set.tones[Math.floor(r() ** 1.6 * set.tones.length)]
    const [near, far, firs, spruce, woods, palms, fronds] = [[[], []], [[], []], [[], []], [[]], [[]], [[], []], [[]]] as Plant[][][]
    const add = (x: number, z: number, need: number, list: Plant[][], s0: number, s1: number, tall = [0.9, 0.5], dye = tone()) => {
      if (!room(s, x, z, need)) return false
      list[Math.floor(r() * list.length)].push({ x, y: land.at(x, z) - 0.15, z, yaw: r() * 6.3, s: s0 + r() * s1, tall: tall[0] + r() * tall[1], tone: dye })
      return true
    }
    const beside = (i: number, d: number) => {
      const c = r() < 0.5 ? 0 : 1
      const o = SIDES[c] * (land.rim[c][i] + d)
      return [t.xs[i] - t.dz[i] * o, t.zs[i] + t.dx[i] * o]
    }
    if (set.palms)
      for (let i = 3; i < t.n; i += 7)
        for (const [k, c] of SIDES.entries()) {
          const o = c * (land.rim[k][i] + 3.6)
          if (r() < 0.8) add(t.xs[i] - t.dz[i] * o, t.zs[i] + t.dx[i] * o, 1.5, palms, 0.95, 0.4, [1, 0.15])
        }
    const needle = () => ['#ffffff', '#e2ece0', '#f3f0d2', '#d3e0d6'][Math.floor(r() * 4)]
    if (set.city) {
      // trees along the streets and in the parks
      const { pitch } = set.city.paving
      kerbside(s, pitch, 13, set.palms ? 150 : 95, (x, z) => {
        if (r() < 0.5) add(x, z, 1.4, !set.palms ? near : land.past(x, z) < 30 ? palms : fronds, set.palms ? 0.9 : 1.15, 0.5, set.palms ? [1, 0.15] : [0.9, 0.3])
      })
      for (const [x, z, half] of s.parks)
        for (let k = 0; k < 7; k++) {
          const [u, v] = [x + (r() * 2 - 1) * half, z + (r() * 2 - 1) * half]
          if (set.palms) add(u, v, 2.5, land.past(u, v) < 30 ? palms : fronds, 0.9, 0.4, [1, 0.15])
          else add(u, v, 5, k % 3 ? near : far, k % 3 ? 1.5 : 0.8, 0.5)
        }
    } else if (set.trees) {
      // tree lines right behind the fences, then woods, then whole forests further out
      for (let k = 0; k < set.trees * 0.32; k++) {
        const [x, z] = beside(Math.floor(r() * t.n), 5 + r() * 7)
        if (!grows(x, z)) continue
        if (set.firs && r() < 0.55) add(x, z, 3.2, firs, 1, 0.75, [0.95, 0.45], needle())
        else add(x, z, 3.4, near, 1.2, 0.8)
      }
      for (let k = 0; k < set.trees * 0.5; k++) {
        const d = 14 + r() ** 1.4 * 60
        const [x, z] = beside(Math.floor(r() * t.n), d)
        if (!grows(x, z)) continue
        if (set.firs && r() < 0.68) add(x, z, 3.6, d < 52 ? spruce : woods, 1.05, 0.9, [0.95, 0.5], needle())
        else add(x, z, 7.5, far, 0.8, 0.5)
      }
      const wide = land.half * 0.97
      for (let k = 0; k < set.trees * (set.firs ? 1.1 : 0.55); k++) {
        const [x, z] = [(r() * 2 - 1) * wide, (r() * 2 - 1) * wide]
        if (land.past(x, z) < 60) continue
        // farmland keeps its trees in a few woods and along the hedges
        if (set.fields && !set.firs) {
          const f = field(x, z)
          if (f.id < 0.86 && f.edge > 9 && r() < 0.93) continue
        } else if (!grows(x, z)) continue
        if (set.firs && r() < 0.75) add(x, z, 4.5, woods, 1.2, 1, [0.95, 0.5], needle())
        else add(x, z, 9, far, 1.05, 0.75)
      }
    }
    near.forEach((p, i) => this.plant(tree(i + 20), p))
    far.forEach((p, i) => this.plant(copse(i + 3), p))
    palms.forEach((p, i) => this.plant(palmShape(i + 1), p))
    this.plant(farPalm(3), fronds[0])
    if (!set.firs) return
    const m = this.shelf.take('needles', (own) => {
      const n = needles()
      own(n.map)
      return own(n.m)
    })
    firs.forEach((p, i) => this.plant(fir(i + 1, 2), p, 'leaf', m))
    this.plant(fir(4, 1), spruce[0], 'leaf', m)
    this.plant(fir(5, 0), woods[0], 'leaf', m)
  }

  /** Many copies of one thing, in neighbourhoods, so those out of sight cost nothing. */
  private plant(b: Blocks, list: Plant[], dye: Surface = 'leaf', skin?: THREE.Material) {
    if (!list.length) return
    const parts: [Surface, THREE.BufferGeometry][] = []
    b.each((s, g) => parts.push([s, g]))
    // light things in a few big neighbourhoods, heavy ones in more: every one costs a call
    const load = parts.reduce((n, [, g]) => n + g.index!.count / 3, 0) * list.length
    const [xs, zs] = [list.map((p) => p.x), list.map((p) => p.z)]
    const area = (Math.max(...xs) - Math.min(...xs)) * (Math.max(...zs) - Math.min(...zs))
    const block = Math.max(170, Math.sqrt(area / clamp(load / 15000, 1, 24)))
    const areas = new Map<string, Plant[]>()
    for (const p of list) {
      const k = load < 14000 ? '' : `${Math.floor(p.x / block)},${Math.floor(p.z / block)}`
      if (!areas.has(k)) areas.set(k, [])
      areas.get(k)!.push(p)
    }
    for (const [s, g] of parts)
      for (const area of areas.values()) {
        const m = new THREE.InstancedMesh(g, skin ?? this.skin[s] ?? this.look.m[s], area.length)
        if (s === 'leaf' && !skin) m.customDepthMaterial = this.shade
        area.forEach((p, i) => {
          m.setMatrixAt(i, m4.compose(at.set(p.x, p.y, p.z), q4.setFromAxisAngle(UP, p.yaw), size.set(p.s, p.s * (p.tall ?? 1), p.s)))
          if (p.tone && s === dye) m.setColorAt(i, tint.set(p.tone))
        })
        m.castShadow = m.receiveShadow = true
        m.computeBoundingSphere()
        this.group.add(m)
      }
  }

  private people() {
    const { parked, people, neon, beacons } = this.site
    this.plant(formula('#ffffff', true), parked, 'paint')
    this.plant(personShape(), people, 'paint')
    if (beacons.length) this.glow(beacons, '#ff2a14', 9, 0.9)
    if (!neon.length) return
    // light that runs through the net, one colour into the next
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.Float32BufferAttribute(neon, 3))
    const { wire, dots, clock } = this.shelf.take('net', (own) => {
      const clock = { value: 0 }
      return { wire: own(new THREE.ShaderMaterial(net(clock, false))), dots: own(new THREE.ShaderMaterial(net(clock, true))), clock }
    })
    this.clocks.push(clock)
    this.group.add(new THREE.LineSegments(g, wire), new THREE.Points(g, dots))
  }

  private sunlight() {
    const { day, sun } = this.set.hour
    const m = this.shelf.take(day ? 'high sun' : 'low sun', (own) => {
      const map = own(spot(day ? 'rgba(255,250,236,0.55)' : 'rgba(255,214,150,0.8)', day ? 'rgba(255,240,205,0.12)' : 'rgba(255,150,80,0.26)'))
      return own(new THREE.SpriteMaterial({ map, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }))
    })
    const s = new THREE.Sprite(m)
    s.scale.setScalar(day ? 700 : 900)
    s.userData.way = sun.clone().multiplyScalar(1900)
    return s
  }

  /** Soft halos round lamps. */
  private glow(at: number[], tone: string, size: number, strength: number) {
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3))
    const m = this.shelf.take(`glow ${tone} ${size} ${strength}`, (own) => {
      const map = own(spot(`rgba(255,255,255,${strength})`, `rgba(255,255,255,${strength * 0.24})`))
      return own(new THREE.PointsMaterial({ size, map, color: tone, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }))
    })
    this.group.add(new THREE.Points(g, m))
  }

  /** A lamp that is as bright as its colour says, whatever the light. */
  private get bulb() {
    return this.shelf.take('bulb', (own) => own(new THREE.MeshBasicMaterial({ toneMapped: false })))
  }

  /** Five pairs of red lamps over the grid. */
  private lights() {
    const { t } = this
    const g = frame(this.site, 0.6)
    const mid = (t.wall[1][0] - t.wall[0][0]) / 2
    const m = new THREE.InstancedMesh(new THREE.CircleGeometry(0.2, 18), this.bulb, 10)
    // facing the cars that wait under them
    q4.setFromAxisAngle(UP, Math.atan2(-Math.cos(g.yaw), -Math.sin(g.yaw)))
    for (let k = 0; k < 10; k++) {
      const [x, z] = g.at(-1.12, mid + ((k % 5) - 2) * 0.95)
      m.setMatrixAt(k, m4.compose(at.set(x, g.y + (k < 5 ? 5.75 : 5.22), z), q4, size.set(1, 1, 1)))
      m.setColorAt(k, tint.set('#2a0d0b'))
    }
    m.computeBoundingSphere()
    this.group.add(m)
    return m
  }

  lamps(lit: number) {
    for (let k = 0; k < 10; k++) this.bulbs.setColorAt(k, tint.set(k % 5 < lit ? '#ff1c0a' : '#2a0d0b'))
    this.bulbs.instanceColor!.needsUpdate = true
  }

  /** The marshals' light panels. */
  private posts() {
    const { panels } = this.site
    if (!panels.length) return null
    const m = new THREE.InstancedMesh(new THREE.PlaneGeometry(1.3, 0.96), this.bulb, panels.length)
    panels.forEach((p, i) => {
      q4.setFromAxisAngle(UP, Math.atan2(-Math.cos(p.yaw), -Math.sin(p.yaw)))
      m.setMatrixAt(i, m4.compose(at.set(p.x, p.y + 0.47, p.z), q4, size.set(1, 1, 1)))
      m.setColorAt(i, tint.set('#101510'))
    })
    m.computeBoundingSphere()
    this.group.add(m)
    return m
  }

  /** Colour the panels: `tone` gets each one's place along the lap, from 0 to 1. */
  wave(tone: (f: number) => string) {
    const m = this.panels
    if (!m) return
    for (let i = 0; i < m.count; i++) m.setColorAt(i, tint.set(tone((i + 0.5) / m.count)))
    m.instanceColor!.needsUpdate = true
  }

  /** Big screens by the grandstands, all showing the same picture. */
  private screens() {
    this.film = this.shelf.take('film', (own) => {
      const cv = document.createElement('canvas')
      cv.width = 512
      cv.height = 288
      const map = own(new THREE.CanvasTexture(cv))
      map.colorSpace = THREE.SRGBColorSpace
      map.generateMipmaps = false
      map.minFilter = THREE.LinearFilter
      return { mat: own(new THREE.MeshBasicMaterial({ map, toneMapped: false })), map, paper: cv.getContext('2d')! }
    })
    for (const p of this.site.screens as Spot[]) {
      const m = this.put(new THREE.PlaneGeometry(9, 5.06), this.film.mat, false)
      m.position.set(p.x, p.y, p.z)
      m.rotation.y = p.yaw
    }
  }

  /** Print the running order on the big screens. */
  show(title: string, rows: { name: string; note: string; tone: string }[]) {
    if (!this.site.screens.length) return
    const g = this.film.paper
    g.fillStyle = '#15131b'
    g.fillRect(0, 0, 512, 288)
    g.fillStyle = '#ff6f4a'
    g.fillRect(0, 0, 512, 44)
    g.fillStyle = '#15131b'
    g.textBaseline = 'middle'
    g.textAlign = 'left'
    g.font = `800 29px ${this.font}`
    g.fillText(title, 16, 24)
    rows.slice(0, 7).forEach((q, i) => {
      const y = 62 + i * 33
      g.fillStyle = q.tone
      g.fillRect(16, y - 11, 7, 23)
      g.fillStyle = '#fff5e2'
      g.textAlign = 'left'
      g.font = `700 24px ${this.font}`
      g.fillText(String(i + 1), 36, y + 1)
      g.fillText(q.name, 72, y + 1, 270)
      g.textAlign = 'right'
      g.fillText(q.note, 496, y + 1)
    })
    this.film.map.needsUpdate = true
  }

  /** The TV helicopter. */
  private fly() {
    const b = new Blocks().finish(0.25, 0.2)
    b.add(new THREE.SphereGeometry(1, 16, 12), '#b3201a', place(0.3, 0, 0, 0, 0, 0, 2.2, 1.15, 1.05))
    b.finish(0.06, 0.2).add(new THREE.SphereGeometry(1, 14, 10), '#101a24', place(1.05, 0.12, 0, 0, 0, 0, 1.5, 0.92, 0.95))
    b.finish(0.3, 0.2).add(new THREE.CylinderGeometry(0.16, 0.42, 4.6, 10), '#efece6', place(-3.6, 0.35, 0, 0, 0, Math.PI / 2))
    b.box(-5.8, 0.3, 0, 0.8, 1.5, 0.1, '#b3201a').box(0.2, 1.05, 0, 0.9, 0.35, 0.5, '#efece6')
    b.finish(0.4, 0.6)
    for (const s of [-1, 1]) b.box(0.2, -1.55, s * 0.95, 3.4, 0.09, 0.09, '#3a3d45').box(-0.6, -1.5, s * 0.8, 0.07, 0.7, 0.07, '#3a3d45').box(0.9, -1.5, s * 0.8, 0.07, 0.7, 0.07, '#3a3d45')
    b.finish(0.2, 0.3).add(new THREE.SphereGeometry(0.34, 10, 8), '#17181c', place(2.1, -1, 0))
    this.copter.add(new THREE.Mesh(b.geometry(), this.look.m.paint))
    const blade = new Blocks().finish(0.6)
    for (const a of [0, Math.PI / 2]) blade.add(new THREE.BoxGeometry(9.4, 0.05, 0.3).rotateY(a), '#26282e', place(0.2, 1.5, 0))
    const spin = new THREE.Mesh(blade.geometry(), this.look.m.paint)
    this.copter.add(spin)
    this.copter.visible = false
    return spin
  }

  /** `eye` is the camera, `watch` what the helicopter films, `above` whether we look down on the whole circuit. */
  draw(clock: number, eye: THREE.Vector3, above: boolean, watch: THREE.Vector3 | null) {
    if (this.water) this.water.uniforms.t.value = clock
    for (const c of this.clocks) c.value = clock
    this.air.visible = !above
    this.blaze?.position.copy(eye).add(this.blaze.userData.way)
    if (this.ship) {
      const a = clock * 0.012 + this.t.seed
      const d = this.t.size * 0.34
      this.ship.position.set(Math.cos(a) * d, this.land.mean + 88, Math.sin(a) * d)
      this.ship.rotation.y = -a - Math.PI / 2
    }
    this.roof.visible = !above
    // past this a face in the crowd is smaller than a pixel
    for (const m of this.fans) {
      const ball = m.geometry.boundingSphere ?? (m.geometry.computeBoundingSphere(), m.geometry.boundingSphere!)
      m.visible = above || ball.center.distanceTo(eye) < ball.radius + 330
    }
    const { copter } = this
    copter.visible = !!watch && !above
    if (!watch) return
    const a = clock * 0.11
    at.set(watch.x + Math.cos(a) * 95, watch.y + 52 + Math.sin(clock * 0.4) * 3, watch.z + Math.sin(a) * 95)
    if (copter.position.lengthSq() < 1) copter.position.copy(at)
    copter.position.lerp(at, 0.012)
    copter.rotation.set(0.1 * Math.sin(clock * 0.7), -a - Math.PI / 2, -0.12)
    this.rotor.rotation.y = clock * 31
  }

  dispose() {
    this.group.removeFromParent()
    this.group.traverse((o) => {
      ;(o as THREE.Mesh).geometry?.dispose()
      if ((o as THREE.InstancedMesh).isInstancedMesh) (o as THREE.InstancedMesh).dispose()
    })
  }
}
