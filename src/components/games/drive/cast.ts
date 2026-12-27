import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { Shade } from '../shared/kit'
import { painted, spot } from '../shared/look'
import { clamp } from '../shared/rand'
import { mirror, sink, strike, type Act } from './acts'
import * as C from './city'
import * as L from './land'
import { AUNTY, BALLOONS, BATTER, BOSS, CALLER, CLERK, COP, COURIER, DOG, GIRL, LAD, MAN, RIDER, STUDENT, TIFFIN, UNCLE, WOMAN, type Crowd, type Person } from './crowd'
import { BULK, HOOPS, LAMPS, LOOKS, motto, PAINTS, PLAIN, SHAPES, WHEELS, type Hoop, type Shape } from './fleet'
import type { Flock, Herd, Match } from './life'
import { ARM_L, ARM_R, beast, cast, distant, ELBOW_L, ELBOW_R, HIP_L, HIP_R, human, KNEE_L, KNEE_R, LEAN, NOD, OUT_L, OUT_R, pigeon, speck, Troupe, TURN, TWIST, type Dress, type Tones } from './puppets'
import type { Rig, Traffic } from './traffic'

/* Draws the people and the traffic: only what is in view, everything of one kind in one go. */

const DRESS: Record<number, Dress> = {
  [MAN]: { top: 'shirt', hair: 'short', moustache: true },
  [STUDENT]: { top: 'tee', hair: 'short', bag: 'pack' },
  [CLERK]: { top: 'office', hair: 'short', bag: 'sling' },
  [UNCLE]: { top: 'kurta', hair: 'topi', moustache: true },
  [AUNTY]: { top: 'saree', hair: 'bun', bag: 'purse' },
  [WOMAN]: { top: 'kurti', hair: 'plait' },
  [CALLER]: { top: 'shirt', hair: 'short', hold: 'phone' },
  [GIRL]: { top: 'kurti', hair: 'plait', hold: 'phone' },
  [BOSS]: { top: 'office', hair: 'short', hold: 'phone' },
  [LAD]: { top: 'tee', hair: 'cap' },
  [BATTER]: { top: 'tee', hair: 'cap', hold: 'bat' },
  [BALLOONS]: { top: 'shirt', hair: 'cap', hold: 'balloons' },
  [TIFFIN]: { top: 'shirt', hair: 'topi', hold: 'tiffin' },
  [COP]: { top: 'shirt', hair: 'cap', moustache: true },
  [RIDER]: { top: 'shirt', hair: 'helmet' },
  [COURIER]: { top: 'tee', hair: 'helmet', bag: 'crate' },
}
const SHIRTS = ['#7d9bb5', '#ded6c6', '#a94a3b', '#47745f', '#cdb55e', '#ece7dc', '#5b6a86', '#6f7f3f', '#a5b5a4', '#7f4354', '#d98d5f', '#3f5f8a']
const TROUSERS = ['#2b2e38', '#3f3c37', '#4d453b', '#22304a', '#5f574c', '#33373a']
const BRIGHT = ['#b3264f', '#d97b1c', '#1f7a6b', '#7a3a8c', '#cfa52c', '#2f63a8', '#b03a34', '#de6480', '#3f8a55', '#4aa3a8']
const LIGHT = ['#efe9dc', '#e8dcc0', '#dfe4ea', '#f2f0e8', '#d9cfe0']
const SKINS = ['#a06b48', '#8a5a3c', '#b27c57', '#9a6643', '#7d4f36', '#c08d66', '#6f4630']
const BIRD: Tones = { top: new THREE.Color('#ffffff'), bottom: new THREE.Color('#ffffff'), skin: new THREE.Color('#ffffff') }
const cache = new Map<string, THREE.Color>()
const ink = (c: string) => {
  let k = cache.get(c)
  if (!k) cache.set(c, (k = new THREE.Color(c)))
  return k
}
const pick = (l: string[], n: number) => ink(l[Math.abs(n) % l.length])

function tones(body: number, dye: number): Tones {
  const skin = pick(SKINS, dye >> 3)
  const [a, b] = [dye, dye >> 5]
  switch (body) {
    case STUDENT:
    case LAD:
      return { top: pick(BRIGHT, a), bottom: pick(['#2c3a55', '#3a4a68', '#27282e', '#6b6a62'], b), skin }
    case CLERK:
    case BOSS:
      return { top: pick(LIGHT, a), bottom: pick(TROUSERS, b), skin }
    case UNCLE:
      return { top: pick(['#efe9dc', '#e9dfc6', '#f3f1ea', '#cfd8dc'], a), bottom: ink('#efe9dc'), skin }
    case AUNTY:
      return { top: pick(BRIGHT, a), bottom: pick(BRIGHT, a + 3 + (b % 4)), skin }
    case WOMAN:
    case GIRL:
      return { top: pick(BRIGHT, a), bottom: pick(LIGHT, b), skin }
    case BATTER:
      return { top: ink('#f2efe6'), bottom: ink('#f2efe6'), skin }
    case TIFFIN:
      return { top: ink('#f0ede2'), bottom: ink('#cbc1aa'), skin }
    case COP:
      return { top: ink('#f4f3ee'), bottom: ink('#8a7347'), skin }
    default:
      return { top: pick(SHIRTS, a), bottom: pick(TROUSERS, b), skin }
  }
}

const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a))
const m4 = new THREE.Matrix4()
const n4 = new THREE.Matrix4()
const q4 = new THREE.Quaternion()
const at = new THREE.Vector3()
const size = new THREE.Vector3()
const euler = new THREE.Euler()
const ball = new THREE.Sphere()
const set = (m: THREE.Matrix4, x: number, y: number, z: number, roll: number, yaw: number, pitch: number, s = 1) => m.compose(at.set(x, y, z), q4.setFromEuler(euler.set(roll, yaw, pitch, 'YXZ')), size.set(s, s, s))

interface Look {
  pose: Float32Array
  tones: Tones
  y: number
  seen: number
  lit: number
}
/** Every detail up to here, then simpler, then hardly more than an outline. */
const [NEAR, MID, FAR] = [40, 82, 250]

/** Can the sun reach this spot, or is something tall in the way? */
function sunny(sun: THREE.Vector3, x: number, z: number, y = 1) {
  const flat = Math.hypot(sun.x, sun.z)
  const [dx, dz, up] = [sun.x / flat, sun.z / flat, sun.y / flat]
  if (z < C.NORTH) {
    for (let t = 4; t < 90 && y + t * up < 45; t += 5) {
      const [u, v] = [x + dx * t, z + dz * t]
      for (const b of L.SOLID.at(u, v)) if (b.h > y + t * up && b.h > 4 && Math.abs(u - b.x) < b.w / 2 && Math.abs(v - b.z) < b.d / 2) return false
    }
    return true
  }
  // the railway throws a stripe of its own
  const r = (x - C.RAIL) / -dx
  if (r > 0 && y + r * up > 7.4 - 3.4 * up && y + r * up < 9.3 + 3.4 * up) return false
  for (const b of [...TALL]) {
    const [lx, lz] = [b.x - x, b.z - z]
    let [t0, t1] = [0, 400]
    for (const [d, o, h] of [[dx, lx, b.w / 2], [dz, lz, b.d / 2]]) {
      const [p, q] = [(o - h) / d, (o + h) / d]
      t0 = Math.max(t0, Math.min(p, q))
      t1 = Math.min(t1, Math.max(p, q))
    }
    if (t1 > t0 && b.h > y + t0 * up) return false
  }
  return true
}
const TALL = [...C.HOUSES, C.STATION, ...C.GATE_LEGS, { x: C.GATE.x, z: C.GATE.z, w: 9, d: 25, h: 5 }]

const BUBBLES = 4
type Slab = [number, number, number, number, number]
const HOUND: Slab[] = [[0.62, 0.17, 0.16, 0, 0.32], [0.2, 0.16, 0.1, 0.4, 0.5], [0.05, 0.32, 0.14, 0.2, 0], [0.05, 0.32, 0.14, -0.24, 0]]
const COW: Slab[] = [[1.65, 0.6, 0.55, 0, 0.66], [0.5, 0.3, 0.24, 1.1, 1.15], [0.12, 0.66, 0.4, 0.56, 0], [0.12, 0.66, 0.4, -0.62, 0]]
const GLOWS = 340

export class Cast {
  private near = new Map<number, Troupe>()
  private far: Troupe[]
  private dots: Troupe[]
  private shadows: Troupe
  private dim: Troupe
  private pigeons: Troupe
  private ball: THREE.Mesh
  private looks = new WeakMap<object, Look>()
  private shapes = new Map<Shape, THREE.InstancedMesh>()
  private plain = new Map<Shape, THREE.InstancedMesh>()
  private hoops = new Map<Hoop, THREE.InstancedMesh>()
  private boxes: THREE.InstancedMesh
  private feet: Shade
  private under: Shade
  private backs: THREE.InstancedMesh
  private glow: THREE.Points
  private spare = new Float32Array(16)
  private hands = new Float32Array(16)
  private bubbles: { s: THREE.Sprite; who: { x: number; z: number; y: number } | null; t: number }[] = []
  private words = new Map<string, THREE.Texture>()
  private frustum = new THREE.Frustum()
  private frame = 0
  /** How hard it is raining, which decides who has an umbrella up. */
  wet = 0
  private umbrellas!: THREE.InstancedMesh
  private brollies = 0
  private count = { boxes: 0, feet: 0, under: 0, glow: 0, backs: 0 }
  private n = new Map<THREE.InstancedMesh, number>()

  constructor(private scene: THREE.Scene, private crowd: Crowd, private traffic: Traffic, private life: { match: Match; flock: Flock; herd: Herd }, private sun: THREE.Vector3, haze: number, private font: string) {
    const shadow = { sun, haze }
    const people = (body: THREE.BufferGeometry, most: number, dark = false) => {
      const t = new Troupe(body, most, dark ? shadow : undefined)
      // these are also seen inside a train in a tunnel, where nothing else is drawn
      if (!dark) t.mesh.layers.enable(1)
      scene.add(t.mesh)
      return t
    }
    for (const [k, d] of Object.entries(DRESS)) this.near.set(+k, people(human(d), 48))
    this.near.set(DOG, people(beast('dog', '#b98a58', '#8a6238'), 16))
    this.near.set(-1, people(beast('cow', '#e8e0d2', '#8d6a4c'), 6))
    this.far = [people(distant(false), 170), people(distant(true), 130)]
    this.dots = [people(speck(false), 330), people(speck(true), 230)]
    this.shadows = people(distant(false), 110, true)
    this.dim = people(speck(false), 200, true)
    this.pigeons = people(pigeon(), life.flock.birds.length)
    this.ball = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 8), new THREE.MeshStandardMaterial({ color: '#b3201a', roughness: 0.5 }))
    scene.add(this.ball)
    const canopy = new THREE.ConeGeometry(0.62, 0.3, 8, 1, true).translate(0, 2.02, 0)
    const stick = new THREE.CylinderGeometry(0.014, 0.014, 0.85, 5).translate(0, 1.6, 0)
    this.umbrellas = new THREE.InstancedMesh(mergeGeometries([canopy, stick]), new THREE.MeshStandardMaterial({ roughness: 0.55, side: THREE.DoubleSide }), 260)
    const hues = ['#20232b', '#20232b', '#c4332b', '#2c5c8f', '#2f7a68', '#e0932f', '#20232b', '#8a3a72']
    const hue = new THREE.Color()
    for (let i = 0; i < 260; i++) this.umbrellas.setColorAt(i, hue.set(hues[(i * 5) % hues.length]))
    this.umbrellas.frustumCulled = false
    this.umbrellas.count = 0
    scene.add(this.umbrellas)

    // lamps keep their own colour whatever the car is painted
    const paint = painted((s) => {
      s.vertexShader = s.vertexShader.replace('vSurf = surf;', 'vSurf = surf;\n#ifdef USE_INSTANCING_COLOR\nif (surf.z > .5) vColor.rgb = color.rgb;\n#endif')
    })
    const many = (g: THREE.BufferGeometry, n: number, tint: boolean) => {
      const m = new THREE.InstancedMesh(g, paint, n)
      m.frustumCulled = false
      m.receiveShadow = true
      if (tint) m.setColorAt(0, ink('#ffffff'))
      m.count = 0
      scene.add(m)
      return m
    }
    for (const [k, f] of Object.entries(SHAPES) as [Shape, () => THREE.BufferGeometry][]) this.shapes.set(k, many(f(), 20, true))
    for (const [k, f] of Object.entries(PLAIN) as [Shape, () => THREE.BufferGeometry][]) this.plain.set(k, many(f(), 26, true))
    for (const [k, f] of Object.entries(HOOPS) as [Hoop, () => THREE.BufferGeometry][]) this.hoops.set(k, many(f(), k === 'car' ? 120 : 80, true))
    this.backs = new THREE.InstancedMesh(new THREE.PlaneGeometry(1.9, 0.44).rotateY(-Math.PI / 2), motto(font), 4)
    this.backs.frustumCulled = false
    scene.add(this.backs)

    this.boxes = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0), cast(sun, haze), 150)
    this.boxes.frustumCulled = false
    this.boxes.renderOrder = 2
    this.boxes.setColorAt(0, ink('#ffffff'))
    scene.add(this.boxes)
    this.feet = new Shade(210, 0.42)
    this.under = new Shade(90)
    scene.add(this.feet.mesh, this.under.mesh)

    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(GLOWS * 3), 3).setUsage(THREE.DynamicDrawUsage))
    g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(GLOWS * 3), 3).setUsage(THREE.DynamicDrawUsage))
    this.glow = new THREE.Points(g, new THREE.PointsMaterial({ map: spot('rgba(255,255,255,0.95)', 'rgba(255,255,255,0.16)'), size: 1.5, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }))
    this.glow.frustumCulled = false
    scene.add(this.glow)

    for (let i = 0; i < BUBBLES; i++) {
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ transparent: true, fog: false, toneMapped: false, depthWrite: false }))
      s.visible = false
      s.renderOrder = 6
      scene.add(s)
      this.bubbles.push({ s, who: null, t: 0 })
    }
  }

  /** A few words over somebody's head. */
  say(who: { x: number; z: number; y: number }, text: string) {
    let t = this.words.get(text)
    if (!t) {
      const cv = document.createElement('canvas')
      cv.width = 384
      cv.height = 112
      const c = cv.getContext('2d')!
      c.font = `600 44px ${this.font}, sans-serif`
      const w = Math.min(372, c.measureText(text).width + 48)
      const x = (384 - w) / 2
      c.fillStyle = '#fffaf0'
      c.beginPath()
      c.roundRect(x, 6, w, 74, 30)
      c.moveTo(180, 78)
      c.lineTo(192, 106)
      c.lineTo(210, 78)
      c.fill()
      c.fillStyle = '#1c1720'
      c.textAlign = 'center'
      c.textBaseline = 'middle'
      c.fillText(text, 192, 45, 340)
      t = new THREE.CanvasTexture(cv)
      t.colorSpace = THREE.SRGBColorSpace
      this.words.set(text, t)
    }
    const b = this.bubbles.reduce((a, c) => (a.t < c.t ? a : c))
    b.who = who
    b.t = 1.9
    b.s.material.map = t
    b.s.material.needsUpdate = true
  }

  private look(o: object, body: number, dye: number) {
    let l = this.looks.get(o)
    if (!l) this.looks.set(o, (l = { pose: new Float32Array(16), tones: tones(body, dye), y: 0, seen: -9, lit: 0 }))
    return l
  }

  private visible(x: number, y: number, z: number, r: number) {
    return this.frustum.intersectsSphere(ball.set(at.set(x, y, z), r))
  }

  draw(dt: number, mix: number, camera: THREE.PerspectiveCamera, player: { x: number; y: number; z: number; a: number }) {
    this.frame++
    camera.updateMatrixWorld()
    this.frustum.setFromProjectionMatrix(m4.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse))
    const eye = camera.position
    this.count = { boxes: 0, feet: 0, under: 0, glow: 0, backs: 0 }
    this.n.clear()
    this.brollies = 0

    for (const p of this.crowd.awake) {
      if (p.mode === 'away') continue
      const x = p.was.x + (p.x - p.was.x) * mix
      const z = p.was.z + (p.z - p.was.z) * mix
      const d = Math.hypot(x - eye.x, z - eye.z)
      if (d > FAR || !this.visible(x, p.y + 0.9, z, 3.2)) continue
      this.person(p, x, z, d, dt, mix)
    }
    for (const { who: p } of this.life.herd.cows) {
      const [x, z] = [p.was.x + (p.x - p.was.x) * mix, p.was.z + (p.z - p.was.z) * mix]
      const d = Math.hypot(x - eye.x, z - eye.z)
      if (d < FAR && this.visible(x, 1, z, 2.4)) this.person(p, x, z, d, dt, mix)
    }
    for (const b of this.life.flock.birds) {
      const [x, y, z] = [b.was.x + (b.x - b.was.x) * mix, b.was.y + (b.y - b.was.y) * mix, b.was.z + (b.z - b.was.z) * mix]
      if (Math.hypot(x - eye.x, z - eye.z) > 120 || !this.visible(x, y, z, 0.4)) continue
      const { spare } = this
      spare.fill(0)
      // wings up on one beat, down on the next, and a glide now and then
      if (b.up && b.t > 0) spare[OUT_L] = spare[OUT_R] = b.vy < 1 && (b.t + b.own * 3) % 2.2 < 0.6 ? 1.75 : 1.5 + Math.sin((b.t + b.own) * 44) * 0.95
      set(m4, x, y, z, 0, -(b.was.a + wrap(b.a - b.was.a) * mix), b.up ? clamp(b.vy * 0.07, -0.3, 0.5) : -b.nod, 1.12)
      this.pigeons.put(m4, spare, BIRD)
      if (y < 0.5 && this.count.feet < 200) this.feet.set(this.count.feet++, x, 0.13, z, 0, 0.3, 0.26)
    }
    const { ball } = this.life.match
    this.ball.visible = ball.y > 0
    this.ball.position.set(ball.x, ball.y, ball.z)
    for (const g of this.traffic.rigs) this.rig(g, dt, mix, eye)

    // the taxi itself
    const [ground, slope] = this.stands(player.x, player.z, player.a)
    if (!ground) for (const b of BULK.taxi) this.box(player.x, player.z, -player.a, b, player.y + 0.05, 1)
    this.under.set(this.count.under++, player.x, player.y < -0.3 ? -9 : ground + 0.13, player.z, -player.a, 5.2, 2.7, slope)

    for (const t of [...this.near.values(), ...this.far, ...this.dots, this.shadows, this.dim, this.pigeons]) t.show()
    for (const m of [...this.shapes.values(), ...this.plain.values(), ...this.hoops.values()]) {
      m.count = this.n.get(m) ?? 0
      m.visible = m.count > 0
      m.instanceMatrix.needsUpdate = true
      if (m.instanceColor) m.instanceColor.needsUpdate = true
    }
    const { count } = this
    this.boxes.count = count.boxes
    this.boxes.instanceMatrix.needsUpdate = true
    this.boxes.instanceColor!.needsUpdate = true
    this.umbrellas.count = this.brollies
    this.umbrellas.instanceMatrix.needsUpdate = true
    this.backs.count = count.backs
    this.backs.instanceMatrix.needsUpdate = true
    this.feet.mesh.count = count.feet
    this.under.mesh.count = count.under
    this.glow.geometry.setDrawRange(0, count.glow)
    this.glow.geometry.getAttribute('position').needsUpdate = true
    this.glow.geometry.getAttribute('color').needsUpdate = true

    for (const p of this.crowd.awake) {
      if (!p.shout) continue
      if (Math.hypot(p.x - eye.x, p.z - eye.z) < 45) this.say(p, p.shout)
      p.shout = ''
    }
    for (const b of this.bubbles) {
      b.t = Math.max(0, b.t - dt)
      b.s.visible = b.t > 0 && !!b.who
      if (!b.who || !b.t) continue
      const pop = Math.min(1, (1.9 - b.t) * 9, b.t * 5)
      const far = clamp(Math.hypot(b.who.x - eye.x, b.who.z - eye.z) / 9, 0.55, 2.2)
      b.s.position.set(b.who.x, b.who.y + 2.1 + far * 0.2, b.who.z)
      b.s.scale.set(1.75 * pop * far, 0.51 * pop * far, 1)
    }
  }

  /** How high the road is under a car, and how steep. */
  private stands(x: number, z: number, a: number) {
    if (z > C.NORTH) return [0, 0]
    const y = L.lift(x, z)
    return [y, Math.atan2(L.lift(x + Math.cos(a) * 1.3, z + Math.sin(a) * 1.3) - y, 1.3)]
  }

  /** Ease a body into a pose, look at whatever it is looking at, and put it on the ground. */
  private person(p: Person, x: number, z: number, d: number, dt: number, mix: number) {
    const l = this.look(p, p.body, p.dye)
    const { spare, hands } = this
    const a = p.was.a + wrap(p.a - p.was.a) * mix
    const fresh = this.frame - l.seen > 1
    l.seen = this.frame
    // far away, a third of them take a new pose each frame
    const still = !fresh && d > MID && (this.frame + p.id) % 3 !== 0
    const legs = p.body === DOG || p.body < 0
    if (!still) {
      strike(spare, p.act, p.t, p.phase, p.v, p.own)
      if (p.act === 'halt' && p.flip) mirror(spare)
      if (p.hands && (p.act === 'walk' || p.act === 'stand' || p.act === 'sit')) {
        strike(hands, p.hands, p.t, p.phase, p.v, p.own)
        for (const k of [ARM_L, ARM_R, ELBOW_L, ELBOW_R, OUT_L, OUT_R, NOD]) spare[k] = hands[k]
      }
      if (p.look && !legs) {
        const turn = wrap(Math.atan2(p.look.z - z, p.look.x - x) - a)
        if (Math.abs(turn) < 2.3) {
          spare[TURN] = clamp(turn, -1.15, 1.15)
          spare[TWIST] += clamp(turn * 0.22, -0.3, 0.3)
        }
      }
      const k = fresh ? 1 : 1 - Math.exp(-dt * (d > MID ? 3 : 1) * (p.act === 'walk' || p.act === 'trot' || p.act === 'jump' ? 20 : 9))
      for (let i = 0; i < 14; i++) l.pose[i] += (spare[i] - l.pose[i]) * k
    }
    const high = p.mode === 'rest' && p.seat?.high ? p.seat.high : 0
    const want = high ? (p.seat?.base ?? 0) + high + 0.08 - 0.9 * p.size : legs ? p.y : p.y - sink(l.pose) * p.size
    l.y += (want - l.y) * (fresh || Math.abs(want - l.y) > 2 ? 1 : 1 - Math.exp(-dt * (high ? 7 : 16)))
    const y = l.y + p.lift
    set(m4, x, y, z, 0, -a, 0, p.size)
    const she = p.body === AUNTY || p.body === WOMAN || p.body === GIRL
    if (d < NEAR || legs || p.body === BALLOONS) this.near.get(p.body)!.put(m4, l.pose, l.tones)
    else (d < MID ? this.far : this.dots)[she ? 1 : 0].put(m4, l.pose, l.tones)
    // most people carry one in July
    if (this.wet > 0.35 && !p.roof && !legs && !high && d < 100 && this.brollies < 260 && p.act !== 'jump' && (Math.round(p.phase * 10) % 4)) {
      const open = Math.min(1, (this.wet - 0.35) * 3) * p.size
      set(m4, x, y, z, 0, -a, 0, open)
      this.umbrellas.setMatrixAt(this.brollies++, m4)
    }
    if (d < 90 && p.y < 0.5) this.shadow(l, x, z, d, dt, fresh, legs ? (p.body === DOG ? HOUND : COW) : null, a)
    if (d < 70 && !high && this.count.feet < 200) this.feet.set(this.count.feet++, x, p.y + 0.025, z, legs ? -a : 0, p.body < 0 ? 2.6 : legs ? 1 : 0.85, p.body < 0 ? 1.2 : legs ? 0.5 : 0.75)
  }

  private shadow(l: Look, x: number, z: number, d: number, dt: number, fresh: boolean, boxes: Slab[] | null, a: number) {
    // look for the sun now and then, and fade over a step or two
    if (fresh || (this.frame + ((x * 7) | 0)) % 24 === 0) l.tones.lit = sunny(this.sun, x, z) ? 1 : 0
    l.lit += ((l.tones.lit ?? 0) - l.lit) * (fresh ? 1 : Math.min(1, dt * 6))
    if (l.lit < 0.03) return
    if (boxes) for (const b of boxes) this.box(x, z, -a, b, 0.05, l.lit)
    else (d < 30 ? this.shadows : this.dim).put(m4, l.pose, l.tones, l.lit)
  }

  private box(x: number, z: number, yaw: number, b: Slab, y: number, lit: number, roll = 0) {
    const i = this.count.boxes
    if (i >= 150) return
    this.count.boxes++
    n4.compose(at.set(0, 0, 0), q4.setFromEuler(euler.set(roll, yaw, 0, 'YXZ')), size.set(b[0], b[1], b[2]))
    const [c, s] = [Math.cos(yaw), Math.sin(yaw)]
    n4.setPosition(x + c * b[3] + s * Math.sin(roll) * b[4], y + b[4], z - s * b[3] + c * Math.sin(roll) * b[4])
    this.boxes.setMatrixAt(i, n4)
    this.boxes.setColorAt(i, this.shade.setRGB(lit, lit, lit))
  }
  private shade = new THREE.Color()

  private add(m: THREE.InstancedMesh, at: THREE.Matrix4, tint?: THREE.Color) {
    const i = this.n.get(m) ?? 0
    if (i >= m.instanceMatrix.count) return
    this.n.set(m, i + 1)
    m.setMatrixAt(i, at)
    m.setColorAt(i, tint ?? ink('#ffffff'))
  }

  private light(x: number, y: number, z: number, r: number, g: number, b: number) {
    const i = this.count.glow
    if (i >= GLOWS) return
    this.count.glow++
    this.glow.geometry.getAttribute('position').setXYZ(i, x, y, z)
    this.glow.geometry.getAttribute('color').setXYZ(i, r, g, b)
  }

  private rig(g: Rig, dt: number, mix: number, eye: THREE.Vector3) {
    const x = g.was.x + (g.x - g.was.x) * mix
    const z = g.was.z + (g.z - g.was.z) * mix
    const d = Math.hypot(x - eye.x, z - eye.z)
    if (d > 330) return
    const a = g.was.a + wrap(g.a - g.was.a) * mix
    const [ground, slope] = this.stands(x, z, a)
    if (!this.visible(x, ground + 1.4, z, g.long + 2.6)) return
    const shape = LOOKS[g.ride]
    const thin = shape === 'scooter' || shape === 'bike' || shape === 'cycle'
    // right up against the lens it would only be a wall in front of the taxi
    if (d < (thin ? 5.5 : 4.8)) return
    const l = this.look(g, RIDER, Math.floor(g.tone * 1e6))
    const fresh = this.frame - l.seen > 1
    l.seen = this.frame
    // two wheels lean into a bend, four lean out of it, and everything nods under the brakes
    const roll = thin ? g.lean * 1.5 : -g.lean * 0.12
    const pitch = thin ? 0 : -g.brake * Math.min(1, Math.abs(g.v) / 4) * 0.018
    const jolt = Math.min(1, Math.abs(g.v) / 6) * (Math.sin(g.roll * 1.9 + g.tone * 40) + Math.sin(g.roll * 3.1)) * 0.006
    const lap = shape === 'cart' ? 0.0 : jolt
    set(m4, x, ground + 0.08 + lap, z, roll, -a, pitch + slope)
    const body = m4.clone()
    const tint = g.calm ? ink('#6fae1c') : shape === 'car' || shape === 'hatch' ? pick(PAINTS, Math.floor(g.tone * 97)) : shape === 'scooter' ? pick(['#d9d6cf', '#b8241b', '#2f5f94', '#e0b23a', '#8fb5b0'], Math.floor(g.tone * 97)) : shape === 'bike' ? pick(['#17181c', '#9c1f18', '#1f3f7a', '#2a2b30'], Math.floor(g.tone * 97)) : undefined
    const close = d < (thin ? 40 : 54)
    this.add((close ? this.shapes : this.plain).get(shape)!, body, tint)
    const w = WHEELS[shape]
    if (close) w.at.forEach((p, i) => {
      set(n4, p[0], p[1], p[2], 0, i < w.steer ? -g.steer * (thin ? 0.7 : 1) : 0, -g.roll / w.r, w.size ?? 1)
      if (shape === 'bike') n4.scale(size.set(1, 1, 0.9))
      this.add(this.hoops.get(w.hoop)!, n4.premultiply(body))
    })
    if (shape === 'truck' && close) {
      set(n4, -3.032, 1.2, 0, 0, 0, 0)
      this.backs.setMatrixAt(this.count.backs++, n4.premultiply(body))
    }
    this.crew(g, body, x, z, d, dt, fresh)

    this.under.set(this.count.under++, x, ground + 0.125, z, -a, g.long * (thin ? 2.1 : 2.42), thin ? 0.75 : g.wide * 2.95, slope)
    if (fresh || (this.frame + ((x * 5) | 0)) % 20 === 0) l.tones.lit = sunny(this.sun, x, z) ? 1 : 0
    l.lit += ((l.tones.lit ?? 0) - l.lit) * (fresh ? 1 : Math.min(1, dt * 5))
    if (l.lit > 0.03 && d < 150 && !ground) for (const b of BULK[shape]) this.box(x, z, -a, b, 0.05, l.lit, roll)

    // headlights if it is coming, tail lights if it is going, brighter when it brakes
    const lamps = LAMPS[shape]
    if (!lamps || d > 260) return
    const [c, s] = [Math.cos(a), Math.sin(a)]
    const facing = ((eye.x - x) * c + (eye.z - z) * s) / (d || 1)
    const [p, k] = facing > 0 ? [lamps.front, facing * 0.55] : [lamps.back, -facing * (0.1 + 0.75 * g.brake)]
    if (k < 0.05) return
    for (const o of p[2] ? [-p[2], p[2]] : [0]) {
      const [lx, lz] = [x + c * p[0] - s * o, z + s * p[0] + c * o]
      if (facing > 0) this.light(lx, ground + p[1] + 0.08, lz, k, k * 0.86, k * 0.62)
      else this.light(lx, ground + p[1] + 0.08, lz, k, k * 0.08, k * 0.04)
    }
  }

  /** Whoever is on board and can be seen. */
  private crew(g: Rig, body: THREE.Matrix4, x: number, z: number, d: number, dt: number, fresh: boolean) {
    if (d > 130) return
    const t = g.roll
    const stopped = Math.abs(g.v) < 0.4
    const old = Math.floor(g.tone * 9000)
    const seat = (n: number, who: number, dx: number, dy: number, dz: number, s: number, yaw: number, pose: (p: Float32Array) => void) => {
      const key = this.riders(g, n)
      const l = this.look(key, who, old + n * 377)
      pose(this.spare.fill(0) as Float32Array)
      const k = fresh ? 1 : 1 - Math.exp(-dt * 12)
      for (let i = 0; i < 14; i++) l.pose[i] += (this.spare[i] - l.pose[i]) * k
      set(m4, dx, dy - 0.9 * s, dz, 0, yaw, 0, s)
      m4.premultiply(body)
      const she = who === AUNTY || who === WOMAN || who === GIRL
      if (d < NEAR) this.near.get(who)!.put(m4, l.pose, l.tones)
      else (d < MID ? this.far : this.dots)[she ? 1 : 0].put(m4, l.pose, l.tones)
      const own = this.looks.get(g)!
      if (own.lit > 0.03 && g.ride !== 'auto' && g.ride !== 'share' && d < 90) (d < 30 ? this.shadows : this.dim).put(m4, l.pose, l.tones, own.lit)
    }
    const peer = Math.sin(t * 0.13 + g.tone * 20) * 0.4 + g.steer * 0.8
    const ride = (hip: number, knee: number, arm: number, elbow: number, lean: number) => (p: Float32Array) => {
      p[HIP_L] = p[HIP_R] = hip
      p[KNEE_L] = p[KNEE_R] = knee
      p[ARM_L] = arm + g.steer * 0.3
      p[ARM_R] = arm - g.steer * 0.3
      p[ELBOW_L] = p[ELBOW_R] = elbow
      p[OUT_L] = p[OUT_R] = 0.14
      p[LEAN] = lean
      p[NOD] = -lean * 0.8
      p[TURN] = peer
      // a foot goes down at every stop
      if (stopped) {
        p[HIP_L] = 0.35
        p[KNEE_L] = -0.35
      }
    }
    const behind = (hip: number, knee: number, n: number) => (p: Float32Array) => {
      p[HIP_L] = hip
      p[HIP_R] = hip
      p[KNEE_L] = p[KNEE_R] = knee
      p[ARM_L] = p[ARM_R] = 0.75
      p[ELBOW_L] = p[ELBOW_R] = 0.95
      p[LEAN] = 0.05
      p[TURN] = Math.sin(t * 0.07 + g.tone * 50 + n) * 0.9
    }
    switch (g.ride) {
      case 'scooter':
        seat(0, g.tone < 0.45 ? RIDER : g.tone < 0.75 ? MAN : LAD, -0.2, 0.9, 0, 0.94, 0, ride(1.3, -1.3, 1.0, 0.3, 0.06))
        break
      case 'couple':
        seat(0, g.tone < 0.5 ? RIDER : MAN, -0.12, 0.9, 0, 0.94, 0, ride(1.3, -1.3, 1.0, 0.3, 0.06))
        // side-saddle, as if it were a sofa
        seat(1, AUNTY, -0.56, 0.95, -0.02, 0.86, Math.PI / 2, (p) => {
          p[HIP_L] = p[HIP_R] = 1.2
          p[KNEE_L] = p[KNEE_R] = -1.15
          p[ARM_L] = 0.35
          p[ELBOW_L] = 0.8
          p[ARM_R] = 0.5
          p[ELBOW_R] = 0.7
          p[OUT_R] = 0.5
          p[TURN] = -0.8 + Math.sin(t * 0.06) * 0.6
        })
        break
      case 'bike':
        seat(0, g.tone < 0.7 ? RIDER : STUDENT, -0.24, 0.95, 0, 0.96, 0, ride(1.12, -1.62, 1.12, 0.25, 0.2))
        break
      case 'courier':
        seat(0, COURIER, -0.2, 0.95, 0, 0.95, 0, ride(1.12, -1.62, 1.12, 0.25, 0.22))
        break
      case 'pair':
        seat(0, RIDER, -0.12, 0.95, 0, 0.95, 0, ride(1.15, -1.6, 1.05, 0.3, 0.15))
        seat(1, g.tone < 0.5 ? LAD : CLERK, -0.56, 1.0, 0, 0.94, 0, behind(1.15, -1.45, 1))
        break
      case 'cycle': {
        const turn = t * 1.15
        seat(0, g.tone < 0.6 ? TIFFIN : UNCLE, -0.2, 1.04, 0, 0.94, 0, (p) => {
          ride(0, 0, 1.0, 0.25, 0.24)(p)
          for (const [h, n, o] of [[HIP_L, KNEE_L, 0], [HIP_R, KNEE_R, Math.PI]]) {
            p[h] = 0.86 + 0.36 * Math.sin(turn + o)
            p[n] = -1.0 - 0.42 * Math.sin(turn + o + 0.7)
          }
          if (stopped) {
            p[HIP_L] = 0.12
            p[KNEE_L] = -0.1
          }
        })
        break
      }
      case 'cart':
        // somebody has to push it
        seat(0, UNCLE, -2.42, 0.86, 0, 0.95, 0, (p) => void strike(p, 'push' as Act, t, (t * Math.PI * 2) / 1.15, Math.abs(g.v), g.tone))
        break
      case 'auto':
      case 'share':
        seat(0, g.tone < 0.5 ? MAN : UNCLE, 0.24, 0.92, 0, 0.88, 0, ride(1.35, -1.25, 0.92, 0.5, 0.1))
        if (g.ride === 'share') {
          seat(1, g.tone < 0.5 ? AUNTY : CLERK, -0.55, 0.96, -0.27, 0.86, 0, behind(1.35, -1.3, 2))
          if (g.tone > 0.3) seat(2, g.tone < 0.6 ? WOMAN : STUDENT, -0.55, 0.96, 0.27, 0.85, 0, behind(1.35, -1.3, 5))
        }
    }
  }
  /** A stable name for each seat, so that nobody changes clothes on the way. */
  private seats = new WeakMap<object, object[]>()
  private riders(g: object, n: number) {
    let l = this.seats.get(g)
    if (!l) this.seats.set(g, (l = [{}, {}, {}]))
    return l[n]
  }

  dispose() {
    for (const t of [...this.near.values(), ...this.far, ...this.dots, this.shadows, this.dim, this.pigeons]) t.dispose()
    for (const t of this.words.values()) t.dispose()
  }
}
