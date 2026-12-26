import * as THREE from 'three'
import { spot, type Hour, type Look } from '../shared/look'
import { place } from '../shared/models'
import { AXLES, flap, formula, HINGE, SHUT, slick, underside } from './formula'

/** How a car sits on the road, and what its moving parts are doing. */
export interface Pose {
  x: number
  y: number
  z: number
  yaw: number
  /** Nose up, and right side down, in radians. */
  pitch: number
  lean: number
  steer: number
  /** How far the wheels have rolled round. */
  roll: number
  /** Rear wing open, from 0 to 1. */
  wing: number
  /** Brakes, from 0 to 1. */
  stop: number
  scale: number
}

/** Cars nearer than this get every part. */
const CLOSE = 46
const body = new THREE.Matrix4()
const part = new THREE.Matrix4()
const q4 = new THREE.Quaternion()
const turn = new THREE.Euler()
const at = new THREE.Vector3()
const size = new THREE.Vector3()
const tint = new THREE.Color()
const wheelAt = AXLES.map(([x, z, r]) => new THREE.Vector3(x, r, z))
const signTurn = place(0, 0, 0, 0, -Math.PI / 2)

/** Draws every car on the circuit in a handful of calls. */
export class Fleet {
  readonly group = new THREE.Group()
  private whole: THREE.InstancedMesh
  private plain: THREE.InstancedMesh
  private wheels: THREE.InstancedMesh[]
  private flaps: THREE.InstancedMesh
  private shade: THREE.InstancedMesh
  private glow: THREE.InstancedMesh
  private signs: THREE.Mesh[] = []
  private names: THREE.CanvasTexture
  private own: (THREE.Material | THREE.Texture)[] = []
  private count = [0, 0, 0]
  private drift = new THREE.Vector3()

  /** `most` cars in all, `full` of them close up. */
  constructor(look: Look, most: number, private full: number, private font: string) {
    const paint = look.m.paint
    const many = (g: THREE.BufferGeometry, m: THREE.Material, n: number) => {
      const k = new THREE.InstancedMesh(g, m, n)
      k.instanceMatrix.setUsage(THREE.DynamicDrawUsage)
      k.frustumCulled = false
      k.count = 0
      this.group.add(k)
      return k
    }
    this.whole = many(formula('#ffffff').geometry(), paint, full)
    this.plain = many(formula('#ffffff', true).geometry(), paint, most)
    this.flaps = many(flap().geometry(), paint, full)
    // fronts are narrower than rears
    this.wheels = [0, 2].map((k) => many(slick(AXLES[k][2], AXLES[k][3], '#e9c21a').geometry(), paint, full * 2))
    for (const m of [this.whole, this.plain, this.flaps, ...this.wheels]) m.receiveShadow = true
    const map = underside()
    const dark = new THREE.MeshBasicMaterial({ color: '#000000', map, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 })
    this.shade = many(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), dark, most)
    this.shade.renderOrder = 1
    const halo = spot('rgba(255,255,255,1)', 'rgba(255,60,30,0.3)')
    const hot = new THREE.MeshBasicMaterial({ map: halo, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })
    this.glow = many(new THREE.PlaneGeometry(1, 1).rotateY(-Math.PI / 2), hot, full)
    this.glow.renderOrder = 3

    const cv = document.createElement('canvas')
    cv.width = 512
    cv.height = 88 * full
    this.names = new THREE.CanvasTexture(cv)
    this.names.colorSpace = THREE.SRGBColorSpace
    this.names.anisotropy = 8
    const board = new THREE.MeshStandardMaterial({ map: this.names, roughness: 0.4 })
    this.own.push(map, dark, halo, hot, this.names, board)
    for (let i = 0; i < full; i++) {
      const g = new THREE.PlaneGeometry(0.98, 0.168).translate(0, -0.015, 0.012)
      const uv = g.getAttribute('uv')
      for (let k = 0; k < 4; k++) uv.setY(k, 1 - (i + 1 - uv.getY(k)) / full)
      const m = new THREE.Mesh(g, board)
      m.matrixAutoUpdate = false
      m.frustumCulled = false
      m.visible = false
      this.signs.push(m)
      this.group.add(m)
    }
  }

  /** Where the sun is, so the shade under a car falls the right way. */
  light(hour: Hour) {
    const { sun } = hour
    this.drift.set(-sun.x, 0, -sun.z).multiplyScalar(Math.min(0.5, 0.32 / Math.max(0.2, sun.y)))
  }

  /** Paint a name on each rear wing. */
  write(names: string[]) {
    const c = (this.names.image as HTMLCanvasElement).getContext('2d')!
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    names.forEach((s, i) => {
      c.fillStyle = '#f4efe4'
      c.fillRect(0, i * 88, 512, 88)
      c.fillStyle = '#15131b'
      c.font = `800 70px ${this.font}`
      c.fillText(s, 256, i * 88 + 48, 490)
    })
    this.names.needsUpdate = true
  }

  begin() {
    this.count.fill(0)
    for (const s of this.signs) s.visible = false
  }

  /** One car. `id` picks the name on its wing. */
  add(p: Pose, tone: string, eye: THREE.Vector3, id = -1) {
    const { count } = this
    at.set(p.x, p.y, p.z)
    const far = at.distanceTo(eye)
    q4.setFromEuler(turn.set(p.lean, -p.yaw, p.pitch, 'YZX'))
    const s = p.scale
    body.compose(at, q4, size.set(s, s, s))
    tint.set(tone)

    part.compose(at.set(p.x + this.drift.x, p.y + 0.03, p.z + this.drift.z), q4, size.set(6.1 * s, 1, 3.05 * s))
    this.shade.setMatrixAt(count[0]++, part)

    if (id < 0 || far > CLOSE || count[1] >= this.full) {
      this.plain.setMatrixAt(count[2], body)
      this.plain.setColorAt(count[2]++, tint)
      return
    }
    const k = count[1]++
    this.whole.setMatrixAt(k, body)
    this.whole.setColorAt(k, tint)
    for (let w = 0; w < 4; w++) {
      const front = w < 2
      q4.setFromEuler(turn.set(0, front ? -p.steer * 0.38 : 0, -p.roll, 'YXZ'))
      part.compose(wheelAt[w], q4, size.set(1, 1, 1)).premultiply(body)
      this.wheels[front ? 0 : 1].setMatrixAt(k * 2 + (w % 2), part)
    }
    const open = SHUT + p.wing * 0.52
    q4.setFromEuler(turn.set(0, 0, open, 'XYZ'))
    part.compose(at.set(HINGE[0], HINGE[1], 0), q4, size.set(1, 1, 1)).premultiply(body)
    this.flaps.setMatrixAt(k, part)
    this.flaps.setColorAt(k, tint)
    const sign = this.signs[id]
    q4.setFromEuler(turn.set(0, 0, p.wing * 1.2, 'XYZ'))
    sign.matrix.compose(at.set(HINGE[0] - 0.022, HINGE[1], 0), q4, size.set(1, 1, 1)).multiply(signTurn).premultiply(body)
    sign.visible = true
    const b = p.stop
    q4.identity()
    part.compose(at.set(-2.36, 0.335, 0), q4, size.setScalar(0.35 + b * 0.9)).premultiply(body)
    this.glow.setMatrixAt(k, part)
    this.glow.setColorAt(k, tint.setRGB(0.5 + b * 1.6, 0.06 + b * 0.16, 0.03 + b * 0.05))
  }

  end() {
    const [all, near, far] = this.count
    this.shade.count = all
    this.plain.count = far
    this.whole.count = this.flaps.count = this.glow.count = near
    for (const w of this.wheels) w.count = near * 2
    for (const m of [this.shade, this.plain, this.whole, this.flaps, this.glow, ...this.wheels]) {
      m.instanceMatrix.needsUpdate = true
      if (m.instanceColor) m.instanceColor.needsUpdate = true
      m.visible = m.count > 0
    }
  }

  dispose() {
    for (const o of this.group.children) {
      ;(o as THREE.Mesh).geometry.dispose()
      if ((o as THREE.InstancedMesh).isInstancedMesh) (o as THREE.InstancedMesh).dispose()
    }
    for (const m of this.own) m.dispose()
  }
}
