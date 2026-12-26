import * as THREE from 'three'
import { Blocks, Shade, Stage, Wheel } from '../shared/kit'
import { house } from '../shared/house'
import { sea, spot, type Look } from '../shared/look'
import { palmShape, path, place, slab, treeShape } from '../shared/models'
import { clamp, rng } from '../shared/rand'
import { Sound } from '../shared/sound'
import { Brain, Car, CROWD, DT, EYES, School, TOP, type Score } from './brain'
import { LINES, type Place } from './circuits'
import { dress, props, WALL, type Site } from './dress'
import { AXLES, formula, slick, underside } from './formula'
import { SETTINGS } from './places'
import { HALF, Track } from './track'

export type Phase = 'intro' | 'learn' | 'count' | 'race' | 'done'
export interface Finish {
  you: number
  bot: number
  gen: number
}
interface Events {
  phase(p: Phase): void
  score(history: Score[]): void
  count(n: number): void
  finish(f: Finish): void
  frame(f: { brain: Brain | null; clock: number; gap: number; running: number }): void
}

/** One of the real circuits, or a made-up one. */
export type Where = Place | number
const road = (w: Where) => (typeof w === 'number' ? new Track(w) : new Track(3, LINES[w]))

type Rig = { g: THREE.Group; wheels: THREE.Mesh[]; roll: number; write(s: string): void }

const CRASHES = 1800
const STACK = 6
const m4 = new THREE.Matrix4()
const spin = new THREE.Quaternion()
const at = new THREE.Vector3()
const size = new THREE.Vector3()
const UP = new THREE.Vector3(0, 1, 0)
const paint = new THREE.Color()

export class TrainScene extends Stage {
  readonly wheel = new Wheel()
  speed = 1
  phase: Phase = 'intro'
  school: School
  track: Track
  private set: THREE.Object3D[] = []
  private rubber = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })
  private banner: THREE.MeshBasicMaterial
  private halo = new THREE.PointsMaterial({ map: spot('rgba(240,246,255,0.95)', 'rgba(170,200,255,0.16)'), size: 9, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })
  private water: THREE.ShaderMaterial | null = null
  private shades = new Shade(CROWD + 2, 0.62, underside())
  private glow = new THREE.LineBasicMaterial({ color: '#a58bff', transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })
  private puffs: { m: THREE.Sprite; t: number; v: THREE.Vector3 }[] = []
  private sparks: { p: THREE.Vector3; v: THREE.Vector3; t: number }[] = []
  private flecks: THREE.LineSegments
  readonly sound = new Sound()
  private crowd: THREE.InstancedMesh
  private marks: THREE.InstancedMesh
  private piles = new Map<number, number>()
  private wasOut = new Uint8Array(CROWD)
  private rays: THREE.LineSegments
  private me: Rig
  private rival: Rig
  private you: Car | null = null
  private bot: Car | null = null
  private botBrain: Brain | null = null
  private botGen = 0
  private lost = 0
  private ticks = 0
  /** Milliseconds left for training in this frame. */
  private purse = 0
  private wait = 0
  private lastCount = 0
  private was = { x: 0, z: 0, a: 0, bx: 0, bz: 0, ba: 0 }
  private eye = new THREE.Vector3(0, 230, 190)
  private aim = new THREE.Vector3()
  private from = new THREE.Vector3()
  private saw = new THREE.Vector3()
  private near = 1
  private yaw = 0
  /** How far back the overview camera stands. */
  private far = 0
  private stands: THREE.Group | null = null

  constructor(canvas: HTMLCanvasElement, look: Look, private where: Where, private on: Events, private calm: boolean) {
    super(canvas, look, SETTINGS[typeof where === 'number' ? 'made' : where].hour, 0.0011)
    this.camera.near = 1
    this.camera.far = 2600
    const cv = document.createElement('canvas')
    cv.width = 1024
    cv.height = 96
    const c = cv.getContext('2d')!
    c.fillStyle = '#8f1c14'
    c.fillRect(0, 0, 1024, 96)
    c.fillStyle = '#f6efe2'
    c.font = `700 60px ${getComputedStyle(canvas).fontFamily}`
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.fillText('START', 512, 51)
    for (let k = 0; k < 24; k++) if (k < 7 || k > 16) for (const y of [0, 1]) if ((k + y) % 2) c.fillRect(k * 43, y * 48, 43, 48)
    const map = new THREE.CanvasTexture(cv)
    map.colorSpace = THREE.SRGBColorSpace
    map.anisotropy = 8
    this.banner = new THREE.MeshBasicMaterial({ map })
    props(look, getComputedStyle(canvas).fontFamily)
    this.track = road(where)
    this.school = new School(this.track, rng(Math.floor(Math.random() * 1e6)))
    this.lay()

    this.crowd = new THREE.InstancedMesh(formula('#ffffff', true).geometry(), look.m.paint, CROWD)
    this.crowd.frustumCulled = false
    const tyre = new Blocks().finish(0.85).add(new THREE.LatheGeometry([[0.44, 0.02], [0.62, 0], [0.84, 0.03], [0.93, 0.12], [0.93, 0.36], [0.84, 0.45], [0.62, 0.48], [0.44, 0.46], [0.4, 0.24], [0.44, 0.02]].map(([x, y]) => new THREE.Vector2(x, y - 0.24)), 16), '#ffffff').geometry()
    this.marks = new THREE.InstancedMesh(tyre, look.m.paint, CRASHES)
    this.marks.receiveShadow = true
    this.marks.frustumCulled = false
    this.marks.count = 0
    this.rays = new THREE.LineSegments(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: '#ffe9a8', transparent: true, opacity: 0.85, toneMapped: false }))
    this.rays.geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(EYES.length * 6), 3))
    this.rays.frustumCulled = false
    this.me = this.racer('#0f5f9c', '#e9c21a', 'ADWAIT.SITE')
    this.rival = this.racer('#b81c10', '#d8281c', 'THE BOT')
    this.scene.add(this.crowd, this.marks, this.rays, this.shades.mesh)
    const cloud = spot('rgba(236,236,238,0.5)', 'rgba(222,222,226,0.26)')
    for (let i = 0; i < 26; i++) {
      const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: cloud, transparent: true, depthWrite: false }))
      m.visible = false
      this.scene.add(m)
      this.puffs.push({ m, t: 0, v: new THREE.Vector3() })
    }
    for (let i = 0; i < 60; i++) this.sparks.push({ p: new THREE.Vector3(), v: new THREE.Vector3(), t: 0 })
    const trail = new THREE.BufferGeometry()
    trail.setAttribute('position', new THREE.BufferAttribute(new Float32Array(60 * 6), 3))
    this.flecks = new THREE.LineSegments(trail, new THREE.LineBasicMaterial({ color: '#ffc46a', toneMapped: false }))
    this.flecks.frustumCulled = false
    this.scene.add(this.flecks)
    this.wheel.onKey = (k) => {
      if (k === 'KeyR' && this.phase === 'race') this.you?.rescue()
    }
    this.run()
  }

  private lay() {
    for (const o of this.set) {
      this.scene.remove(o)
      o.traverse((m) => {
        ;(m as THREE.Mesh).geometry?.dispose()
        if ((m as THREE.InstancedMesh).isInstancedMesh) (m as THREE.InstancedMesh).dispose()
      })
    }
    this.set = []
    this.stands = null
    this.water?.dispose()
    this.water = null
    const set = SETTINGS[typeof this.where === 'number' ? 'made' : this.where]
    this.light(set.hour)
    const t = this.track
    const n = t.n
    const p = Array.from({ length: n }, (_, i) => ({ x: t.xs[i], z: t.zs[i] }))
    // how hard the road bends at each point, smoothed: right is positive
    const raw = p.map((_, i) => {
      const [a, b] = [(i + n - 4) % n, (i + 4) % n]
      return t.dx[a] * t.dz[b] - t.dz[a] * t.dx[b]
    })
    const bend = raw.map((_, i) => {
      let s = 0
      for (let k = -8; k <= 8; k++) s += raw[(i + k + n) % n]
      return s / 17
    })
    const b = new Blocks(set.ground)
    const g = 1500
    // the shore: the road's edge for part of the lap, then straight out to the horizon
    const coast: number[][] = []
    if (set.sea) {
      for (let i = Math.round(set.sea[0] * n); i <= set.sea[1] * n; i++) coast.push([p[i].x + t.dz[i] * (HALF + 5.5), p[i].z - t.dx[i] * (HALF + 5.5)])
      const out = (q: number[]) => [q[0] + 1400, q[1] + 420]
      const shape = new THREE.BufferGeometry()
      shape.setAttribute('position', new THREE.Float32BufferAttribute(coast.flatMap((q) => [q[0], -0.04, q[1], out(q)[0], -0.04, out(q)[1]]), 3))
      shape.setIndex(coast.slice(1).flatMap((_, i) => [i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 2, i * 2 + 1, i * 2 + 3]))
      this.water = sea(this.look.tex('water_n'), this.heaven.view, 0.0011, set.hour)
      this.water.side = THREE.DoubleSide
      const m = new THREE.Mesh(shape, this.water)
      m.renderOrder = 2
      this.add(m)
      coast.push(out(coast[coast.length - 1]), out(coast[0]))
    }
    const wet = (x: number, z: number) => {
      let is = false
      for (let i = 0, j = coast.length - 1; i < coast.length; j = i++) {
        const [q, w] = [coast[i], coast[j]]
        if (q[1] > z !== w[1] > z && x < ((w[0] - q[0]) * (z - q[1])) / (w[1] - q[1]) + q[0]) is = !is
      }
      return is
    }
    b.quad([[-g, -0.2, -g], [g, -0.2, -g], [g, -0.2, g], [-g, -0.2, g]], set.land)
    const wide = set.street ? 3 : set.ground === 'sand' ? 5 : 11
    b.strip(p, -HALF - wide, HALF + wide, -0.12, (i) => set.edge[i % 12 < 6 ? 0 : 1], true)
    // hills on the horizon
    const rim = t.size * 1.2 + 190
    const tall = (k: number) => (16 + 13 * Math.sin((k * Math.PI) / 12 + t.seed) + 9 * Math.sin((k * Math.PI) / 5)) * set.hills
    b.on(set.ground === 'sand' ? 'sand' : 'grass')
    for (let k = 0; k < 120; k++) {
      const [u, v] = [(k / 120) * Math.PI * 2, ((k + 1) / 120) * Math.PI * 2]
      const q = (a: number, d: number, y: number) => [Math.cos(a) * d, y, Math.sin(a) * d]
      if ([u, v].some((a) => wet(Math.cos(a) * rim, Math.sin(a) * rim) || wet(Math.cos(a) * rim * 1.6, Math.sin(a) * rim * 1.6))) continue
      b.quad([q(u, rim, -0.5), q(v, rim, -0.5), q(v, rim * 1.6, tall(k + 1)), q(u, rim * 1.6, tall(k))], set.hour.day ? '#b9bd8c' : set.land)
    }
    b.on('asphalt').strip(p, -HALF - 0.2, HALF + 0.2, 0.02, '#f4f0ee', true)
    b.on('paint').finish(0.55)
    for (const s of [-1, 1]) {
      const on = (i: number) => Math.abs(bend[i]) > 0.13
      b.strip(p, s * (HALF - 0.32), s * (HALF - 0.14), 0.05, '#dedad0', true)
      b.strip(p, s * HALF, s * (HALF + 1.15), 0.045, (i) => (on(i) ? (i % 2 ? '#e4ded2' : '#b3221a') : null), true, 0.11)
    }
    for (let r = 0; r < 2; r++)
      for (let k = 0; k < 10; k++) {
        const s = -HALF + k * 1.4
        b.strip([p[r], p[r + 1]], s, s + 1.4, 0.055, (k + r) % 2 ? '#e8e4da' : '#141416')
      }

    const yaw = -Math.atan2(t.dz[0], t.dx[0])
    const spotAt = (along: number, side: number) => [p[0].x + t.dx[0] * along - t.dz[0] * side, p[0].z + t.dz[0] * along + t.dx[0] * side]
    const clear = (x: number, z: number, room: number) => {
      const j = t.at(x, z)
      return Math.hypot(x - t.xs[j], z - t.zs[j]) > HALF + room
    }
    const r = rng(t.seed + 9)
    const site: Site = { t, b, r, set, where: this.where, bend, wet, taken: [], fans: [], parked: [], neon: [] }
    dress(site)
    const { taken, fans, parked, neon } = site
    const free = (x: number, z: number, room: number) => !taken.some((q) => Math.hypot(q[0] - x, q[1] - z) < room + (q[2] ?? 0))

    if (set.town) {
      const { kind, step, keep, tall: top } = set.town
      const far = t.size + 70
      for (let x = -far; x < far; x += step)
        for (let z = -far; z < far; z += step) {
          const [hx, hz] = [x + (r() - 0.5) * step * 0.3, z + (r() - 0.5) * step * 0.3]
          const [w, d, tone, lucky] = [step * (0.42 + r() * 0.24), step * (0.42 + r() * 0.24), Math.floor(r() * 30), r()]
          const j = t.at(hx, hz)
          const gap = Math.hypot(hx - t.xs[j], hz - t.zs[j]) - Math.hypot(w, d) / 2 - HALF
          if (lucky > keep || gap < (set.street ? 5.5 : 16) || wet(hx - 14, hz) || wet(hx + 14, hz) || !free(hx, hz, 14)) continue
          // low by the road, so the track stays visible from above
          house(b, { x: hx, z: hz, w, d, h: Math.min(top * (0.45 + r() * 0.55), 9 + gap * 0.8), kind, tone }, r, false)
          taken.push([hx, hz])
        }
    }
    const lights: number[] = []
    if (set.lamps)
      for (let i = 0; i < n; i += 13) {
        const s = i % 2 ? 1 : -1
        const [x, z] = [p[i].x - t.dz[i] * s * (HALF + 5), p[i].z + t.dx[i] * s * (HALF + 5)]
        if (!clear(x, z, 4.4)) continue
        b.on('paint').finish(0.45, 0.7).add(new THREE.CylinderGeometry(0.08, 0.16, 11, 6), '#3a3d45', place(x, 5.5, z))
        b.finish(0.4, 0, 9).box(x, 11, z, 1.9, 0.5, 0.3, '#f2f6ff', Math.atan2(t.dx[i], -t.dz[i]))
        lights.push(x, 11.2, z)
      }
    if (lights.length) {
      const q = new THREE.BufferGeometry()
      q.setAttribute('position', new THREE.Float32BufferAttribute(lights, 3))
      const m = new THREE.Points(q, this.halo)
      this.scene.add(m)
      this.set.push(m)
    }
    if (set.sea) {
      // the harbour wall, and yachts tied up beyond it
      for (let i = 0; i + 3 < coast.length; i++) {
        const [q, w] = [coast[i], coast[i + 1]]
        b.on('plaster').box((q[0] + w[0]) / 2, -1, (q[1] + w[1]) / 2, Math.hypot(w[0] - q[0], w[1] - q[1]) + 0.3, 1.15, 0.6, '#cfc6b8', Math.atan2(w[1] - q[1], w[0] - q[0]))
      }
      for (let i = 0; i < 46; i++) {
        const q = coast[Math.floor(r() * (coast.length - 3))]
        const [x, z] = [q[0] + 18 + r() * 120, q[1] + r() * 40]
        const s = 1 + r() * 1.7
        const ok = [[-9, 0], [9, 0], [0, -9], [0, 9]].every(([u, v]) => wet(x + u * s, z + v * s)) && clear(x, z, 12 + 5 * s)
        if (!ok || !free(x, z, 20)) continue
        taken.push([x, z])
        const at = place(x, -0.35, z, 0, (r() - 0.5) * 0.5, 0, s, s, s)
        const hull = slab(path([[-6, 1.7], [-5.8, 0], [4, 0], [7.2, 1.9], [4, 1.8]]), 3.4, 0.3, (v) => void (v.z *= 1 - Math.max(0, v.x) * 0.12))
        b.on('paint').finish(0.25).add(hull, ['#f4f2ec', '#f4f2ec', '#1d2f4a'][i % 3], at)
        b.add(slab(path([[-4.6, 1.7], [2.4, 1.7], [0.9, 2.9], [-4.4, 2.9]]), 2.7, 0.15), '#f4f2ec', at).add(slab(path([[-3.6, 2.9], [0.2, 2.9], [-0.8, 3.8], [-3.5, 3.8]]), 2.1, 0.12), '#f4f2ec', at)
        b.finish(0.08).add(new THREE.BoxGeometry(5.2, 0.5, 2.78).translate(-1.6, 2.35, 0), '#10151d', at)
      }
    }
    this.set.push(this.mesh(b))

    // rubber laid down along the line the cars take
    const ink: number[] = []
    const shade: number[] = []
    const index: number[] = []
    for (let i = 0; i < n; i++) {
      const o = clamp(bend[i] * 9, -3.4, 3.4)
      ;[-2.6, -0.9, 0.9, 2.6].forEach((w, k) => {
        ink.push(p[i].x - t.dz[i] * (o + w), 0.035, p[i].z + t.dx[i] * (o + w))
        shade.push(0.02, 0.02, 0.025, k === 1 || k === 2 ? 0.34 + Math.min(0.2, Math.abs(bend[i])) : 0)
      })
      const [a, c] = [i * 4, ((i + 1) % n) * 4]
      for (let k = 0; k < 3; k++) index.push(a + k, a + k + 1, c + k, c + k, a + k + 1, c + k + 1)
    }
    // two black lines into every corner, where people brake too late
    for (let i = 0; i < n; i++) {
      if (Math.abs(bend[i]) < 0.26 || Math.abs(bend[(i + n - 1) % n]) >= 0.26) continue
      for (const [late, side] of [[0, -0.6], [5, 0.9]])
        for (const w of [-0.8, 0.8]) {
          const first = ink.length / 3
          for (let k = 0; k <= 20; k++) {
            const j = (i + n - 18 + late + k) % n
            const o = clamp(bend[j] * 9, -3.4, 3.4) * (k / 20) + side + w + Math.sin(k * 0.3 + i) * 0.12
            for (const e of [-0.15, 0.15]) {
              ink.push(p[j].x - t.dz[j] * (o + e), 0.038, p[j].z + t.dx[j] * (o + e))
              shade.push(0.01, 0.01, 0.012, Math.sin((k / 20) * Math.PI) * 0.6)
            }
            if (k < 20) {
              const q = first + k * 2
              index.push(q, q + 1, q + 2, q + 2, q + 1, q + 3)
            }
          }
        }
    }
    const line = new THREE.BufferGeometry()
    line.setAttribute('position', new THREE.Float32BufferAttribute(ink, 3))
    line.setAttribute('color', new THREE.Float32BufferAttribute(shade, 4))
    line.setIndex(index)
    this.add(new THREE.Mesh(line, this.rubber))

    const sign = new THREE.PlaneGeometry(16, 1.7)
    for (const f of [0, 1]) {
      const m = new THREE.Mesh(sign.clone(), this.banner)
      const [x, z] = spotAt(f ? 0.66 : -0.66, 0)
      m.position.set(x, 7.1, z)
      m.rotation.y = yaw + (f ? Math.PI / 2 : -Math.PI / 2)
      this.add(m)
    }
    sign.dispose()

    if (neon.length) {
      const q = new THREE.BufferGeometry()
      q.setAttribute('position', new THREE.Float32BufferAttribute(neon, 3))
      const m = new THREE.LineSegments(q, this.glow)
      this.scene.add(m)
      this.set.push(m)
    }
    if (parked.length) this.set.push(this.copies(formula('#d9dce2'), parked))
    if (fans.length) {
      const fan = new Blocks().finish(0.9).add(new THREE.CapsuleGeometry(0.21, 0.5, 1, 6), '#ffffff', place(0, 0.62, 0, 0, 0, 0, 0.8, 1, 1.1))
      fan.finish(0.7, 0, -1).add(new THREE.SphereGeometry(0.13, 6, 5), '#8a5a3d', place(0, 1.2, 0)).add(new THREE.SphereGeometry(0.14, 6, 3, 0, 6.3, 0, 1.6), '#140e0b', place(-0.02, 1.22, 0))
      const tones = ['#b5402c', '#d9a63a', '#e9e4da', '#35628c', '#3f7a5c', '#25304a', '#a65a86']
      this.stands = this.copies(fan, fans.map((f) => ({ ...f, tone: tones[Math.floor(r() * 7)] })), 'paint')
      this.set.push(this.stands)
    }

    const woods = [0, 1, 2].map(() => [] as { x: number; z: number; yaw: number; s: number; tall: number; tone: string }[])
    const palms = [0, 1].map(() => [] as { x: number; z: number; yaw: number; s: number }[])
    if (set.palms)
      for (let i = 4; i < n; i += 9) {
        const s = i % 2 ? 1 : -1
        const [x, z] = [p[i].x - t.dz[i] * s * (HALF + 5.9), p[i].z + t.dx[i] * s * (HALF + 5.9)]
        if (clear(x, z, 5.6) && !wet(x, z) && free(x, z, 6)) palms[i % 2].push({ x, z, yaw: r() * 6, s: 0.8 + r() * 0.35 })
      }
    palms.forEach((w, i) => w.length && this.set.push(this.copies(palmShape(i + 1), w)))
    for (let i = 0; i < set.trees; i++) {
      const a = r() * Math.PI * 2
      const d = Math.sqrt(r()) * (t.size * 1.15 + 90)
      const [x, z] = [Math.cos(a) * d, Math.sin(a) * d]
      // trees gather in woods, with open field between them
      if (Math.sin(x * 0.031 + t.seed) + Math.cos(z * 0.036 - t.seed) < set.open) continue
      if (!clear(x, z, set.street ? 6 : 13) || wet(x, z) || !free(x, z, 6)) continue
      woods[i % 3].push({ x, z, yaw: r() * 6, s: 1.25 + r() * 0.95, tall: 0.9 + r() * 0.5, tone: set.tones[Math.floor(r() ** 1.6 * set.tones.length)] })
    }
    woods.forEach((w, i) => w.length && this.set.push(this.copies(treeShape(i + 20, 18), w)))
    this.shade(0, 0, t.size + 26)
    // thinner air over a bigger circuit, so its far side stays clear
    ;(this.scene.fog as THREE.FogExp2).density = 0.2 / t.size
    this.far = 0
  }

  private add(m: THREE.Mesh) {
    this.scene.add(m)
    this.set.push(m)
  }

  /** A car whose wheels really turn, with a line of text on its rear wing. */
  private racer(color: string, band: string, text: string) {
    const g = new THREE.Group()
    const body = new THREE.Mesh(formula(color).geometry(), this.look.m.paint)
    g.add(body)
    const wheels = AXLES.map(([x, z, r, w], i) => {
      const m = new THREE.Mesh(slick(r, w, band).geometry(), this.look.m.paint)
      m.rotation.order = 'YXZ'
      m.position.set(x, r, z)
      g.add(m)
      return Object.assign(m, { front: i < 2 })
    })
    const cv = document.createElement('canvas')
    cv.width = 512
    cv.height = 88
    const map = new THREE.CanvasTexture(cv)
    map.colorSpace = THREE.SRGBColorSpace
    map.anisotropy = 8
    const write = (s: string) => {
      const c = cv.getContext('2d')!
      c.fillStyle = '#f4efe4'
      c.fillRect(0, 0, 512, 88)
      c.fillStyle = '#15131b'
      c.font = `800 70px ${getComputedStyle(this.canvas).fontFamily}`
      c.textAlign = 'center'
      c.textBaseline = 'middle'
      c.fillText(s, 256, 48, 490)
      map.needsUpdate = true
    }
    write(text)
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(0.98, 0.168), new THREE.MeshStandardMaterial({ map, roughness: 0.4 }))
    sign.position.set(-2.553, 0.945, 0)
    sign.rotation.set(0, -Math.PI / 2, 0)
    g.add(sign)
    this.scene.add(g)
    return { g, wheels, roll: 0, write }
  }

  start() {
    this.sound.wake()
    this.go('learn')
  }

  private go(p: Phase) {
    this.phase = p
    this.on.phase(p)
  }

  race() {
    if (!this.school.champion) return
    this.you = new Car(this.track)
    this.bot = new Car(this.track)
    for (const [c, side] of [[this.you, 3], [this.bot, -3]] as const) {
      c.x -= this.track.dz[0] * side
      c.z += this.track.dx[0] * side
    }
    this.botBrain = new Brain(this.school.champion.slice())
    this.botGen = this.school.gen - 1
    this.rival.write(`GENERATION ${this.botGen}`)
    this.sound.wake()
    this.wait = 3.4
    this.lastCount = 0
    this.lost = this.ticks = 0
    this.remember()
    this.from.copy(this.eye)
    this.saw.copy(this.aim)
    this.near = 0
    this.yaw = this.you.a
    this.wheel.clear()
    this.go('count')
  }

  back() {
    this.go('learn')
  }

  newRoad(where: Where) {
    this.where = where
    this.track = road(where)
    this.school.move(this.track)
    this.piles.clear()
    this.marks.count = 0
    this.wasOut.fill(0)
    this.lay()
    if (this.phase !== 'intro') this.go('learn')
  }

  private remember() {
    const { you, bot, was } = this
    if (!you || !bot) return
    Object.assign(was, { x: you.x, z: you.z, a: you.a, bx: bot.x, bz: bot.z, ba: bot.a })
  }

  protected step() {
    if (this.phase === 'learn' || this.phase === 'intro') {
      const began = performance.now()
      const n = this.phase === 'intro' ? 1 : this.speed
      for (let i = 0; i < n && performance.now() - began < this.purse; i++) {
        const s = this.school.step()
        this.school.cars.forEach((c, k) => {
          if (c.out && !this.wasOut[k]) this.crash(c)
          this.wasOut[k] = c.out ? 1 : 0
        })
        if (s) this.on.score([...this.school.history])
      }
      this.purse -= performance.now() - began
      return
    }
    const { you, bot, botBrain } = this
    if (!you || !bot || !botBrain) return
    this.remember()
    if (this.phase === 'count') {
      this.wait -= DT
      const n = Math.ceil(this.wait)
      if (n !== this.lastCount) this.on.count((this.lastCount = n))
      if (this.wait <= 0) this.go('race')
      return
    }
    if (this.phase === 'race' || this.phase === 'done') {
      if (this.ticks++ % 3 === 0) {
        botBrain.look(bot, this.track)
        botBrain.think()
      }
      bot.step(bot.lap ? 0 : botBrain.act[0], bot.lap ? -1 : botBrain.act[1], false)
      // an early bot will park itself in a field, so someone carries it back
      this.lost = !bot.lap && (bot.grass || bot.v < 2) ? this.lost + DT : 0
      if (this.lost > 2.2) {
        bot.rescue()
        this.lost = 0
      }
      this.bump(bot)
      const mine = this.phase === 'race'
      you.step(mine ? this.wheel.turn : 0, mine ? this.wheel.gas : -1, false)
      this.bump(you)
      if (mine && you.lap) {
        this.go('done')
        this.on.finish({ you: you.lap, bot: bot.lap, gen: this.botGen })
      }
    }
  }

  /** Slide along the wall, losing speed for as long as you lean on it. */
  private bump(c: Car) {
    if (typeof this.where === 'number' || !SETTINGS[this.where].street) return
    const t = this.track
    const i = t.at(c.x, c.z)
    const o = (c.x - t.xs[i]) * -t.dz[i] + (c.z - t.zs[i]) * t.dx[i]
    const over = Math.abs(o) - WALL
    if (over <= 0) return
    c.x += t.dz[i] * Math.sign(o) * over
    c.z -= t.dx[i] * Math.sign(o) * over
    c.v *= 0.965
  }

  /** Every crash leaves a tyre where it happened, so the hardest corners grow the tallest stacks. */
  private crash(c: Car) {
    if (!c.grass || this.marks.count >= CRASHES) return
    // it stops against the edge, never on the road itself
    const t = this.track
    const k = t.at(c.x, c.z)
    const side = Math.sign((c.x - t.xs[k]) * -t.dz[k] + (c.z - t.zs[k]) * t.dx[k]) * (HALF + 1.75)
    const cx = Math.round((t.xs[k] - t.dz[k] * side) / 1.9)
    const cz = Math.round((t.zs[k] + t.dx[k] * side) / 1.9)
    if (t.off(cx * 1.9, cz * 1.9) < HALF + 0.95) return
    const key = cx * 1000 + cz
    const n = this.piles.get(key) ?? 0
    if (n >= STACK) return
    this.piles.set(key, n + 1)
    const i = this.marks.count++
    m4.makeTranslation(cx * 1.9 + Math.sin(i * 7) * 0.05, 0.2 + n * 0.5, cz * 1.9 + Math.cos(i * 5) * 0.05)
    this.marks.setMatrixAt(i, m4)
    this.marks.setColorAt(i, paint.set(n % 4 === 2 ? '#a81d13' : n % 4 === 3 ? '#cfcac0' : '#1d1d20'))
    this.marks.instanceMatrix.needsUpdate = true
    if (this.marks.instanceColor) this.marks.instanceColor.needsUpdate = true
  }

  private drive(r: Rig, i: number, x: number, z: number, a: number, v: number, steer: number, dt: number) {
    r.g.position.set(x, 0.05, z)
    r.g.rotation.y = -a - steer * 0.08
    r.roll -= (v * dt) / 0.35
    r.wheels.forEach((w, k) => w.rotation.set(0, k < 2 ? -steer * 0.4 : 0, r.roll))
    this.shades.set(i, x, 0.075, z, -a, 6.1, 3.05)
  }

  /** Smoke off locked or sliding tyres, sparks where the floor touches down. */
  private weather(c: Car, x: number, z: number, a: number, dt: number) {
    const slide = c.v > 9 && (Math.abs(c.steer) * c.v > 22 || (c === this.you && this.wheel.gas < 0) || c.grass)
    if (slide && Math.random() < dt * 34) {
      const p = this.puffs.find((q) => q.t <= 0)
      if (p) {
        const o = Math.random() < 0.5 ? -0.8 : 0.8
        p.t = 1
        p.m.position.set(x - Math.cos(a) * 1.8 - Math.sin(a) * o, 0.3, z - Math.sin(a) * 1.8 + Math.cos(a) * o)
        p.v.set(Math.cos(a) * c.v * 0.18, 0.9, Math.sin(a) * c.v * 0.18)
        p.m.material.color.set(c.grass ? '#b59a72' : '#ffffff')
        p.m.visible = true
      }
    }
    if (c.v > 27 && !this.calm && Math.sin(this.clock * 2.3 + (c === this.you ? 0 : 2)) > 0.72)
      for (let k = 0; k < 2; k++) {
        const s = this.sparks.find((q) => q.t <= 0)
        if (!s) break
        s.t = 0.25 + Math.random() * 0.35
        s.p.set(x - Math.cos(a) * 2, 0.08, z - Math.sin(a) * 2)
        s.v.set(Math.cos(a) * c.v * 0.55 + (Math.random() - 0.5) * 5, 1 + Math.random() * 3.4, Math.sin(a) * c.v * 0.55 + (Math.random() - 0.5) * 5)
      }
  }

  private drift(dt: number) {
    for (const p of this.puffs) {
      if (p.t <= 0) continue
      p.t -= dt * 1.1
      p.m.visible = p.t > 0
      p.m.position.addScaledVector(p.v, dt)
      p.m.scale.setScalar(0.7 + (1 - p.t) * 3.4)
      p.m.material.opacity = Math.max(0, p.t) * 0.75
    }
    const q = this.flecks.geometry.getAttribute('position') as THREE.BufferAttribute
    this.sparks.forEach((s, i) => {
      if (s.t > 0) {
        s.t -= dt
        s.v.y -= 9.8 * dt
        s.p.addScaledVector(s.v, dt)
        if (s.p.y < 0.05) s.v.y = Math.abs(s.v.y) * 0.4
      }
      const on = s.t > 0 ? 0.022 : 0
      q.setXYZ(i * 2, s.p.x, s.t > 0 ? s.p.y : -9, s.p.z)
      q.setXYZ(i * 2 + 1, s.p.x - s.v.x * on, s.t > 0 ? s.p.y - s.v.y * on : -9, s.p.z - s.v.z * on)
    })
    q.needsUpdate = true
  }

  protected draw(dt: number, mix: number) {
    this.purse = 10
    if (this.water) this.water.uniforms.t.value = this.clock
    const learning = this.phase === 'learn' || this.phase === 'intro'
    this.crowd.visible = learning
    this.me.g.visible = this.rival.g.visible = !learning
    let brain: Brain | null = null
    let running = 0
    if (learning) {
      for (const i of [0, 1]) this.shades.set(CROWD + i, 0, -9, 0, 0, 0.01, 0.01)
      let lead = -1
      const { cars, brains } = this.school
      cars.forEach((c, i) => {
        if (!c.out && !c.lap) running++
        if (!c.out && (lead < 0 || c.gone > cars[lead].gone)) lead = i
      })
      cars.forEach((c, i) => {
        // seen from high up, so a little larger than life
        const s = (c.out ? 0.001 : i === lead ? 2.1 : 1.5) * Math.max(1, this.track.size / 190)
        m4.compose(at.set(c.x, 0.05, c.z), spin.setFromAxisAngle(UP, -c.a), size.set(s, s, s))
        this.crowd.setMatrixAt(i, m4)
        this.shades.set(i, c.x, c.out ? -9 : 0.09, c.z, -c.a, 6.1 * s, 3.05 * s)
        this.crowd.setColorAt(i, paint.set(i === lead ? '#d8330f' : i < 4 && this.school.gen > 1 ? '#e0a020' : '#c4c8d0'))
      })
      this.crowd.instanceMatrix.needsUpdate = true
      if (this.crowd.instanceColor) this.crowd.instanceColor.needsUpdate = true
      if (lead >= 0) {
        brain = brains[lead]
        this.beams(cars[lead], brain)
      }
      this.rays.visible = lead >= 0
      // the whole circuit, with room for the panels
      const wide = this.camera.aspect > 1.1
      const turn = this.calm ? 0.5 : 0.5 + Math.sin(this.clock * 0.05) * 0.35
      this.frame(wide, dt)
      const far = this.far
      at.set(Math.sin(turn) * far * 0.62, far * 0.84, Math.cos(turn) * far * 0.62)
      this.eye.lerp(at, 1 - Math.exp(-dt * 2))
      this.aim.lerp(at.set(this.phase === 'intro' && wide ? -58 : 0, 0, wide ? 20 : 30), 1 - Math.exp(-dt * 3))
      this.lens(50, dt)
    } else if (this.you && this.bot) {
      const { you, bot, was } = this
      const mid = (a: number, b: number) => a + (b - a) * mix
      const swing = (a: number, b: number) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * mix
      const a = swing(was.a, you.a)
      const x = mid(was.x, you.x)
      const z = mid(was.z, you.z)
      for (let i = 0; i < CROWD; i++) this.shades.set(i, 0, -9, 0, 0, 0.01, 0.01)
      this.drive(this.me, CROWD, x, z, a, you.v, you.steer, dt)
      this.drive(this.rival, CROWD + 1, mid(was.bx, bot.x), mid(was.bz, bot.z), swing(was.ba, bot.a), bot.v, bot.steer, dt)
      this.weather(you, x, z, a, dt)
      this.weather(bot, mid(was.bx, bot.x), mid(was.bz, bot.z), bot.a, dt)
      if (this.phase === 'race') this.sound.engine(you.v / TOP, this.wheel.gas > 0)
      else if (this.phase === 'count') this.sound.engine(this.wheel.gas > 0 ? 0.11 : 0.02, this.wheel.gas > 0)
      else this.sound.quiet()
      brain = this.botBrain
      this.rays.visible = false
      // turn with the car a moment late, but never lag behind it: that is what reads as jitter
      this.yaw += Math.atan2(Math.sin(a - this.yaw), Math.cos(a - this.yaw)) * (1 - Math.exp(-dt * 6))
      this.near = Math.min(1, this.near + dt / 2.4)
      const ease = 1 - (1 - this.near) ** 3
      const back = (5.9 + you.v * 0.06) * (this.camera.aspect < 1 ? 1.5 : 1)
      this.eye.lerpVectors(this.from, at.set(x - Math.cos(this.yaw) * back, 1.95, z - Math.sin(this.yaw) * back), ease)
      this.aim.lerpVectors(this.saw, at.set(x + Math.cos(this.yaw) * 9, 0.85, z + Math.sin(this.yaw) * 9), ease)
      this.lens(58 + (this.calm ? 0 : you.v * 0.35), dt)
    }
    if (learning) this.sound.quiet()
    this.drift(dt)
    this.camera.position.copy(this.eye)
    // a tall phone screen needs the camera further back, which should not mean more haze
    ;(this.scene.fog as THREE.FogExp2).density = (0.2 / this.track.size) * Math.min(1, (1.9 * this.track.size) / this.eye.length())
    // past a couple of hundred metres a face in the crowd is smaller than a pixel
    for (const m of this.stands?.children ?? []) {
      const ball = (m as THREE.InstancedMesh).boundingSphere!
      m.visible = learning || ball.center.distanceTo(this.eye) < ball.radius + 170
    }
    if (this.phase === 'race' && this.you && !this.calm) {
      // the faster it goes, the more the road comes through
      const k = (this.you.v / TOP) ** 3 * 0.022 + (this.you.grass ? 0.05 : 0)
      this.camera.position.y += Math.sin(this.clock * 61) * k
      this.camera.position.x += Math.sin(this.clock * 47) * k * 0.6
    }
    this.camera.lookAt(this.aim)
    const { you, bot } = this
    this.on.frame({ brain, running, clock: you?.time ?? 0, gap: you && bot ? (you.gone - bot.gone) * 2 : 0 })
  }

  /** Step back or closer until the whole circuit just fits between the panels. */
  private frame(wide: boolean, dt: number) {
    const t = this.track
    if (!this.far) this.far = t.size * (wide ? 2.4 : 3.4)
    let most = 0
    for (let i = 0; i < t.n; i += 12) {
      at.set(t.xs[i], 0, t.zs[i]).project(this.camera)
      most = Math.max(most, Math.abs(at.x) / (wide ? 0.8 : 0.92), Math.abs(at.y) / 0.76)
    }
    this.far = clamp(this.far * (1 + clamp(most - 1, -0.3, 0.3) * Math.min(1, dt * 2.5)), t.size * 1.1, t.size * 4)
  }

  private lens(fov: number, dt: number) {
    this.camera.fov += (fov - this.camera.fov) * clamp(dt * 4, 0, 1)
    this.camera.updateProjectionMatrix()
  }

  private beams(c: Car, b: Brain) {
    const p = this.rays.geometry.getAttribute('position') as THREE.BufferAttribute
    EYES.forEach((e, i) => {
      const d = b.seen[i] * 60
      p.setXYZ(i * 2, c.x, 1.2, c.z)
      p.setXYZ(i * 2 + 1, c.x + Math.cos(c.a + e) * d, 0.5, c.z + Math.sin(c.a + e) * d)
    })
    p.needsUpdate = true
  }

  dispose() {
    this.wheel.dispose()
    this.sound.close()
    this.glow.dispose()
    this.rubber.dispose()
    this.halo.map?.dispose()
    this.halo.dispose()
    this.banner.dispose()
    super.dispose()
  }
}
