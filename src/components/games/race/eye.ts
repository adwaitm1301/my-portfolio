import * as THREE from 'three'
import { clamp, type Rand } from '../shared/rand'
import type { Pose } from './fleet'
import { ease, type Terrain } from './land'
import { HALF, STEP, type Track } from './track'

export const VIEWS = ['Behind the car', 'Further back', 'Onboard'] as const

/** Where a trackside camera has to see the car: from where it is now (counted twice, as that is the first picture) to a little past the post. */
const PATH = [0, 0.03, 0.2, 0.4, 0.6, 0.8, 1, 1.25]

const v = new THREE.Vector3()
const w = new THREE.Vector3()
const turn = new THREE.Euler()
const q = new THREE.Quaternion()
const near = (a: number, b: number) => Math.atan2(Math.sin(b - a), Math.cos(b - a))

/** Every way of looking at a race: from the car, from beside the track, from the air. */
export class Eye {
  readonly at = new THREE.Vector3()
  readonly aim = new THREE.Vector3()
  fov = 50
  /** Nearest thing it can see. Onboard needs a small number, a view from the air a big one. */
  near = 1
  view = 0
  /** Held down to look behind. */
  behind = false
  private yaw = 0
  private y = 0
  private fresh = true
  // what the TV director is showing
  private shot = -1
  private until = 0
  private post = new THREE.Vector3()
  private postAt = 0

  /** `under` lists the stretches of road with something over them, where a helicopter sees no cars. */
  constructor(private t: Track, private land: Terrain, private under: [number, number][], private r: Rand, private calm: boolean) {}

  /** Forget where it was: the next frame jumps straight to its place. */
  cut() {
    this.fresh = true
    this.shot = -1
    this.until = 0
  }

  /** Never outside the barriers, never under the ground. */
  private inside(p: THREE.Vector3, gap = 0.7) {
    const { t } = this
    const i = t.at(p.x, p.z)
    const o = (p.x - t.xs[i]) * -t.dz[i] + (p.z - t.zs[i]) * t.dx[i]
    const lim = t.wall[o < 0 ? 0 : 1][i] - gap
    if (Math.abs(o) > lim) {
      const back = Math.abs(o) - lim
      p.x += t.dz[i] * Math.sign(o) * back
      p.z -= t.dx[i] * Math.sign(o) * back
    }
  }

  /** From the car you drive. */
  follow(p: Pose, speed: number, dt: number, tall: boolean) {
    const onboard = this.view === 2 && !this.behind
    if (this.fresh) this.yaw = p.yaw
    // turn with the car a moment late, but never lag far behind it: that is what reads as jitter
    this.yaw += near(this.yaw, p.yaw) * (1 - Math.exp(-dt * 7))
    if (onboard) {
      q.setFromEuler(turn.set(p.lean * 0.6, -p.yaw, p.pitch * 0.8, 'YZX'))
      this.at.set(-0.34, 1.13, 0).applyQuaternion(q).add(v.set(p.x, p.y, p.z))
      this.aim.set(12, 0.35, 0).applyQuaternion(q).add(v)
      this.lens(76, dt)
      this.near = 0.32
      this.y = p.y
      this.fresh = false
      return
    }
    const wide = tall ? 1.35 : 1
    const [back, up] = this.view === 1 ? [9.6 * wide, 3.5 * wide] : [(5.5 + speed * 0.012) * wide, 1.72 * wide]
    const yaw = this.behind ? p.yaw + Math.PI : this.yaw
    const [c, s] = [Math.cos(yaw), Math.sin(yaw)]
    this.at.set(p.x - c * back, 0, p.z - s * back)
    this.inside(this.at)
    const ground = this.land.at(this.at.x, this.at.z)
    const y = Math.max(ground, p.y - 1.2) + up
    this.y = this.fresh ? y : this.y + (y - this.y) * (1 - Math.exp(-dt * 14))
    this.at.y = Math.max(this.y, ground + 0.8)
    const slope = Math.sin(p.pitch) * (this.behind ? -1 : 1)
    this.aim.set(p.x + c * 10, p.y + 0.85 + slope * 7, p.z + s * 10)
    this.lens((this.view === 1 ? 52 : 56) + (this.calm ? 0 : speed * 0.2), dt)
    this.near = 1
    this.fresh = false
  }

  /** Before the start: past the nose of every car on the grid, then into place behind yours. `u` runs from 0 to 1. */
  grid(p: Pose, dt: number, u: number, tall: boolean) {
    this.follow(p, 0, dt, tall)
    if (u >= 1) return
    const { t } = this
    const k = ease(0, 1, u)
    const a = t.spot(3.4, -4.6)
    const m = t.spot(-9, -HALF - 1.4)
    const b = w.copy(this.at)
    const f = (x: number, y: number, z: number) => (1 - k) ** 2 * x + 2 * k * (1 - k) * y + k * k * z
    this.at.set(f(a.x, m.x, b.x), f(a.y + 1.15, m.y + 2.6, b.y), f(a.z, m.z, b.z))
    const see = t.spot(-6 - 9 * u, 0)
    const l = ease(0.45, 1, u)
    this.aim.set(see.x + (this.aim.x - see.x) * l, see.y + 0.7 + (this.aim.y - see.y - 0.7) * l, see.z + (this.aim.z - see.z) * l)
    this.fov = 44 + (56 - 44) * k
  }

  /** What you would see on television: posts beside the track, the helicopter, a camera on the nose. Cuts on its own. */
  tv(p: Pose, speed: number, i: number, dt: number, now: number, tall: boolean) {
    const { t } = this
    const covered = this.under.some(([a, b]) => i > a - 3 && i < b)
    const gone = this.shot >= 0 && (this.kind === 'post' ? ((i - this.postAt + t.n * 1.5) % t.n) - t.n / 2 > 16 : this.kind === 'air' && covered)
    if (this.shot < 0 || now > this.until || gone) {
      this.shot++
      if (this.kind === 'air' && covered) this.shot++
      this.until = now + (this.kind === 'post' ? 9 : 6.5)
      if (this.kind === 'post') this.stand(i, 12 + Math.round((speed * 1.7) / STEP))
      this.fresh = true
    }
    const [c, s] = [Math.cos(p.yaw), Math.sin(p.yaw)]
    const lead = 0.1 * speed
    v.set(p.x + c * lead, p.y + 0.6, p.z + s * lead)
    const see = this.fresh ? 1 : 1 - Math.exp(-dt * 10)
    if (this.fresh) this.yaw = p.yaw
    this.yaw += near(this.yaw, p.yaw) * (1 - Math.exp(-dt * 2.5))
    this.near = 1
    if (this.kind === 'post') {
      this.at.copy(this.post)
      this.aim.lerp(v, see)
      const far = this.at.distanceTo(v)
      const fov = clamp((Math.atan((tall ? 9 : 5.4) / far) * 360) / Math.PI, 7, 56)
      this.fov = this.fresh ? fov : this.fov + (fov - this.fov) * (1 - Math.exp(-dt * 5))
    } else if (this.kind === 'air') {
      // over the road behind the car, where no roof or tree gets in the way
      const a = this.yaw + Math.PI + Math.sin(now * 0.2) * 0.42
      this.at.set(p.x + Math.cos(a) * 34, p.y + 23, p.z + Math.sin(a) * 34)
      this.aim.lerp(v, see)
      this.fov = tall ? 48 : 34
      this.near = 4
    } else {
      // on the nose of the car, looking back at whoever is behind
      const [a, b] = [Math.cos(this.yaw + 0.22), Math.sin(this.yaw + 0.22)]
      this.at.set(p.x + a * 7.4, 0, p.z + b * 7.4)
      this.inside(this.at)
      this.at.y = Math.max(this.land.at(this.at.x, this.at.z), p.y - 0.5) + 1.25
      this.aim.set(p.x - c * 3, p.y + 0.7, p.z - s * 3)
      this.fov = tall ? 64 : 46
    }
    this.fresh = false
  }

  /** Put the next trackside camera about `gap` points past `i`, outside the bend, where nothing blocks the car on its way there. */
  private stand(i: number, gap: number) {
    const { t } = this
    let most = -1
    for (let k = 0; k < 14 && most < PATH.length; k++) {
      const on = Math.max(8, gap + [0, 5, -6, 10, -12, 16, -18][k >> 1])
      const at = t.wrap(i + on)
      const c = (Math.abs(t.bend[at]) > 0.08 ? -Math.sign(t.bend[at]) : this.r() < 0.5 ? -1 : 1) * (k % 2 ? -1 : 1)
      const s = t.spot(at, c * (t.wall[c < 0 ? 0 : 1][at] - 0.9))
      const seen = PATH.filter((u) => this.sees(s.x, s.z, t.wrap(i + Math.round(on * u)))).length
      if (seen <= most) continue
      most = seen
      this.postAt = at
      this.post.set(s.x, s.y + 1.5 + this.r() * 2.6, s.z)
    }
  }

  /** Is the straight line from (x, z) to the road at point `i` free of barriers? */
  private sees(x: number, z: number, i: number) {
    const { t } = this
    for (let k = 1; k < 8; k++) {
      const [px, pz] = [x + ((t.xs[i] - x) * k) / 8, z + ((t.zs[i] - z) * k) / 8]
      const j = t.at(px, pz)
      const o = (px - t.xs[j]) * -t.dz[j] + (pz - t.zs[j]) * t.dx[j]
      if (Math.abs(o) > t.wall[o < 0 ? 0 : 1][j]) return false
    }
    return true
  }

  private get kind() {
    return (['post', 'air', 'post', 'nose', 'post'] as const)[Math.max(0, this.shot) % 5]
  }

  /** The whole circuit from the air, turning slowly. `far` is how high it stands. */
  over(now: number, far: number, dt: number, wide: boolean) {
    const a = this.calm ? 0.5 : 0.5 + Math.sin(now * 0.05) * 0.35
    const y = this.land.mean
    v.set(Math.sin(a) * far * 0.62, y + far * 0.84, Math.cos(a) * far * 0.62)
    const k = this.fresh ? 1 : 1 - Math.exp(-dt * 2)
    this.at.lerp(v, k)
    this.aim.lerp(w.set(0, y, wide ? 20 : 30), k)
    this.lens(wide ? 50 : 64, this.fresh ? 9 : dt)
    this.near = clamp(this.at.y * 0.12, 1, 60)
    this.fresh = false
  }

  private lens(fov: number, dt: number) {
    this.fov += (fov - this.fov) * clamp(dt * 4, 0, 1)
  }
}
