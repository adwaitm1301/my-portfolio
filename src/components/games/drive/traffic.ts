import { onLand } from './city'
import { collide, inertia, solids, touching, type Mass } from './crash'
import { busy, inside } from './land'
import { find, LANES, type Lane, type Spot } from './lanes'
import { PHONE } from '../shared/phone'
import { clamp, rng } from '../shared/rand'

/* Mumbai traffic. Lanes are a suggestion, any gap is an invitation, and the horn does the talking.
   Every driver tries out a few lines and speeds a couple of seconds ahead and takes the best one. */

export type Ride = 'taxi' | 'auto' | 'share' | 'car' | 'hatch' | 'bus' | 'truck' | 'scooter' | 'couple' | 'bike' | 'pair' | 'courier' | 'cycle' | 'cart'

interface Habit {
  /** Half the length and half the width. */
  long: number
  wide: number
  top: number
  pull: number
  /** Bigger and bolder goes first. */
  rank: number
  /** Tightest turn it can make, as a radius. */
  tight: number
  /** How far it drifts to the right and left of its line. */
  roam: [number, number]
  /** Willingness to use the wrong side of the road. */
  nerve: number
  many: number
}
export const HABITS: Record<Ride, Habit> = {
  taxi: { long: 2.1, wide: 0.88, top: 12, pull: 3, rank: 0.7, tight: 4.6, roam: [-1, 1.5], nerve: 0.6, many: 13 },
  auto: { long: 1.42, wide: 0.7, top: 9.5, pull: 3.2, rank: 0.62, tight: 2.8, roam: [-1.5, 2.2], nerve: 0.9, many: 12 },
  share: { long: 1.42, wide: 0.7, top: 9, pull: 2.8, rank: 0.63, tight: 2.8, roam: [-1.5, 2.2], nerve: 0.9, many: 7 },
  car: { long: 2.1, wide: 0.88, top: 13, pull: 3.2, rank: 0.55, tight: 4.8, roam: [-0.8, 1.2], nerve: 0.35, many: 10 },
  hatch: { long: 1.78, wide: 0.82, top: 12.5, pull: 3.2, rank: 0.5, tight: 4.3, roam: [-0.9, 1.4], nerve: 0.45, many: 8 },
  bus: { long: 4.62, wide: 1.28, top: 8.5, pull: 1.6, rank: 0.96, tight: 7.5, roam: [-0.4, 0.3], nerve: 0.4, many: 4 },
  truck: { long: 3.1, wide: 1.1, top: 8.5, pull: 1.8, rank: 0.9, tight: 6, roam: [-0.6, 0.6], nerve: 0.4, many: 4 },
  scooter: { long: 0.92, wide: 0.38, top: 10.5, pull: 3.6, rank: 0.4, tight: 2, roam: [-2.4, 2.7], nerve: 1, many: 10 },
  couple: { long: 0.92, wide: 0.4, top: 9.5, pull: 3, rank: 0.42, tight: 2.1, roam: [-2, 2.6], nerve: 0.8, many: 6 },
  bike: { long: 1.02, wide: 0.4, top: 14, pull: 4.6, rank: 0.48, tight: 2.4, roam: [-2.5, 2.6], nerve: 1.15, many: 9 },
  pair: { long: 1.02, wide: 0.4, top: 12, pull: 4, rank: 0.46, tight: 2.4, roam: [-2.5, 2.6], nerve: 1, many: 5 },
  courier: { long: 1.02, wide: 0.42, top: 13.5, pull: 4.4, rank: 0.47, tight: 2.3, roam: [-2.6, 2.7], nerve: 1.2, many: 5 },
  cycle: { long: 0.9, wide: 0.32, top: 4.4, pull: 1.2, rank: 0.25, tight: 1.8, roam: [1.6, 2.9], nerve: 0.3, many: 4 },
  cart: { long: 1.95, wide: 0.62, top: 1.25, pull: 0.6, rank: 0.2, tight: 2.4, roam: [2.2, 2.9], nerve: 0, many: 3 },
}
const LIGHT = new Set<Ride>(['scooter', 'couple', 'bike', 'pair', 'courier', 'cycle'])
/** What they weigh with somebody in them, in kilos. */
const KG: Record<Ride, number> = { taxi: 1150, auto: 480, share: 560, car: 1300, hatch: 980, bus: 9500, truck: 7200, scooter: 190, couple: 260, bike: 230, pair: 300, courier: 240, cycle: 95, cart: 240 }
/** No two-wheelers, rickshaws or handcarts on the bridge, same as the real one. */
const SEA = new Set<Ride>(['taxi', 'car', 'hatch', 'bus'])

const BEAT = 0.28
const BEATS = 8
/** And hardly any behind their back. */
const BACK = 62

/** Anything solid with a front and a back. */
export interface Body {
  x: number
  z: number
  a: number
  v: number
  long: number
  wide: number
  rank: number
  /** Where it expects to be over the next beats: x, z, cos, sin. */
  plan: Float32Array
}
/** Somebody or something on foot. */
export interface Walker {
  x: number
  z: number
  vx: number
  vz: number
  /** Half their width. */
  fat: number
}
export interface Rig extends Body {
  ride: Ride
  habit: Habit
  way: Lane[]
  s: number
  /** Metres to the left of the lane, and heading against it. */
  u: number
  psi: number
  y: number
  was: { x: number; z: number; a: number }
  top: number
  /** The line it feels like holding, and when it changes its mind. */
  mood: number
  fickle: number
  aim: number
  acc: number
  wish: number
  near: Body[]
  feet: Walker[]
  held: number
  /** Seconds spent nose to nose with something. */
  jam: number
  cross: number
  /** Riding against the traffic along the far kerb. */
  ghost: number
  /** Pulling over for somebody: where, and for how long. */
  stop: { s: number; wait: number; out?: boolean } | null
  errand: number
  brake: number
  steer: number
  roll: number
  lean: number
  tone: number
  calm: boolean
  /** Knocked off its line: sliding, or sitting there wondering what happened. */
  loose: (Mass & { t: number; still: number; honked: boolean }) | null
  /** How much it has been leant on lately. */
  shove: number
}

/** Do two boxes come within `room` of each other? */
export function touch(p: { x: number; z: number; a: number; long: number; wide: number }, q: { x: number; z: number; a: number; long: number; wide: number }, room: number) {
  const dx = q.x - p.x
  const dz = q.z - p.z
  const far = p.long + p.wide + q.long + q.wide + room
  if (dx * dx + dz * dz > far * far) return false
  const cp = Math.cos(p.a), sp = Math.sin(p.a), cq = Math.cos(q.a), sq = Math.sin(q.a)
  const c = Math.abs(cp * cq + sp * sq)
  const s = Math.abs(cp * sq - sp * cq)
  return (
    Math.abs(dx * cp + dz * sp) < p.long + q.long * c + q.wide * s + room &&
    Math.abs(dz * cp - dx * sp) < p.wide + q.long * s + q.wide * c + room &&
    Math.abs(dx * cq + dz * sq) < q.long + p.long * c + p.wide * s + room &&
    Math.abs(dz * cq - dx * sq) < q.wide + p.long * s + p.wide * c + room
  )
}
/** How to get `p` out of `q` by the shortest way, or nothing if they are clear of each other. */
export function clash(p: Body, q: Body) {
  const dx = p.x - q.x, dz = p.z - q.z
  const cp = Math.cos(p.a), sp = Math.sin(p.a), cq = Math.cos(q.a), sq = Math.sin(q.a)
  const c = Math.abs(cp * cq + sp * sq)
  const s = Math.abs(cp * sq - sp * cq)
  let best = { x: 0, z: 0, deep: 1e9 }
  for (const [x, z, room] of [
    [cp, sp, p.long + q.long * c + q.wide * s],
    [-sp, cp, p.wide + q.long * s + q.wide * c],
    [cq, sq, q.long + p.long * c + p.wide * s],
    [-sq, cq, q.wide + p.long * s + p.wide * c],
  ]) {
    const d = dx * x + dz * z
    const deep = room - Math.abs(d)
    if (deep <= 0) return null
    if (deep < best.deep) best = { x: x * (Math.sign(d) || 1), z: z * (Math.sign(d) || 1), deep }
  }
  return best
}
/** The same for somebody on foot. */
export function bump(p: { x: number; z: number; a: number; long: number; wide: number }, w: { x: number; z: number }, fat: number) {
  const c = Math.cos(p.a), s = Math.sin(p.a)
  const dx = w.x - p.x, dz = w.z - p.z
  const f = Math.max(0, Math.abs(dx * c + dz * s) - p.long)
  const l = Math.max(0, Math.abs(dz * c - dx * s) - p.wide)
  return f * f + l * l < fat * fat
}
/** Clear space between two boxes, negative once they overlap. The same sum `touch` does. */
function gap(ax: number, az: number, ac: number, as: number, al: number, aw: number, bx: number, bz: number, bc: number, bs: number, bl: number, bw: number) {
  const dx = bx - ax
  const dz = bz - az
  const c = Math.abs(ac * bc + as * bs)
  const s = Math.abs(ac * bs - as * bc)
  return Math.max(
    Math.abs(dx * ac + dz * as) - al - bl * c - bw * s,
    Math.abs(dz * ac - dx * as) - aw - bl * s - bw * c,
    Math.abs(dx * bc + dz * bs) - bl - al * c - aw * s,
    Math.abs(dz * bc - dx * bs) - bw - al * s - aw * c,
  )
}

const here: Spot = { x: 0, z: 0, a: 0, k: 0, lane: LANES[0] }
const there: Spot = { x: 0, z: 0, a: 0, k: 0, lane: LANES[0] }

export class Traffic {
  readonly rigs: Rig[] = []
  /** Vehicles that nobody needs just now: a quiet road has only a few. */
  private spare: Rig[] = []
  /** How many there is room for around the player. */
  private room = 95
  /** The taxi with you in it, a cow, anything else that is big and in the way. */
  readonly others: Body[] = []
  walkers: Walker[] = []
  honks: { rig: Rig; long: boolean }[] = []
  /** Out of the player's sight? */
  hidden: (x: number, z: number) => boolean = () => true
  eye: { x: number; z: number; a?: number } = { x: 0, z: 0 }
  /** The city only needs traffic where somebody can see it, which is further on an open road. */
  reach = 158
  /** The roads around the player, and which part of each is close enough. */
  private close: { l: Lane; from: number; to: number; upto: number }[] = []
  private seen = { x: 1e9, z: 1e9, reach: 0 }
  private r = rng(21)
  private tick = 0
  private draft = new Float32Array(BEATS * 4)

  constructor() {
    for (const [ride, h] of Object.entries(HABITS) as [Ride, Habit][]) for (let i = 0; i < h.many; i++) this.add(ride)
  }

  add(ride: Ride) {
    const { r } = this
    const h = HABITS[ride]
    const rig: Rig = {
      ride, habit: h, x: 0, z: 0, a: 0, v: 0, y: 0, long: h.long, wide: h.wide, rank: h.rank + r() * 0.06, plan: new Float32Array(BEATS * 4),
      way: [], s: 0, u: 0, psi: 0, was: { x: 0, z: 0, a: 0 }, top: h.top * (0.88 + r() * 0.24), mood: 0, fickle: 0, aim: 0, acc: 0, wish: h.top,
      near: [], feet: [], held: 0, jam: 0, cross: -r() * 4, ghost: 0, stop: null, errand: 6 + r() * 30, brake: 0, steer: 0, roll: 0, lean: 0, tone: r(), calm: false, loose: null, shove: 0,
    }
    this.rigs.push(rig)
    for (let k = 0; k < 400 && !this.settle(rig, () => true); k++);
    return rig
  }

  private around() {
    const { eye, seen, reach, close } = this
    if (Math.abs(eye.x - seen.x) < 20 && Math.abs(eye.z - seen.z) < 20 && seen.reach === reach) return close
    Object.assign(seen, { x: eye.x, z: eye.z, reach })
    close.length = 0
    let [sum, room] = [0, 0]
    for (const l of LANES) {
      if (l.kind !== 'road') continue
      const n = l.x.length - 1
      let [a, b] = [-1, -1]
      for (let i = 0; i <= n; i += Math.min(8, Math.max(1, n - i))) {
        if (Math.abs(l.x[i] - eye.x) < reach + 8 && Math.abs(l.z[i] - eye.z) < reach + 8) {
          if (a < 0) a = i
          b = i
        }
        if (i === n) break
      }
      if (b <= a) continue
      const from = (a / n) * l.long, to = (b / n) * l.long
      close.push({ l, from, to, upto: (sum += to - from) })
      const mid = Math.round((a + b) / 2)
      room += (to - from) * (l.fast > 1.55 ? 0.34 : l.fast > 1.2 ? 0.7 : busy(l.x[mid], l.z[mid])) * 0.034
    }
    this.room = Math.round(clamp(room, 9, 95) * (PHONE ? 0.45 : 1))
    return close
  }

  private allowed(ride: Ride, l: Lane) {
    if (l.kind === 'road' && l.long > 200) return SEA.has(ride)
    if (l.stub) return ride !== 'bus' && ride !== 'truck'
    if (l.kind === 'round') return ride === 'auto' || ride === 'share' || ride === 'scooter' || ride === 'bike'
    return !(ride === 'bus' && l.kind !== 'road' && l.bend < 6)
  }

  /** Put a vehicle somewhere free that passes `ok`. */
  settle(rig: Rig, ok: (x: number, z: number) => boolean, on?: Lane, at?: number) {
    const { r } = this
    const h = rig.habit
    let [l, s] = [on, at ?? 0]
    if (!l) {
      const close = this.around()
      if (!close.length) return false
      const t = r() * close[close.length - 1].upto
      let [lo, hi] = [0, close.length - 1]
      while (lo < hi) {
        const mid = (lo + hi) >> 1
        if (close[mid].upto < t) lo = mid + 1
        else hi = mid
      }
      l = close[lo].l
      if (!this.allowed(rig.ride, l) || l.long < h.long * 2 + 4) return false
      s = clamp(close[lo].from + r() * (close[lo].to - close[lo].from), h.long, l.long - h.long)
    }
    const u = clamp(h.roam[0] + r() * (h.roam[1] - h.roam[0]), -l.mid + h.wide + 0.1, l.left - h.wide - 0.25)
    find([l], s, u, here)
    if (!ok(here.x, here.z)) return false
    // more of them turn up where the town is packed
    if (!on && r() > (l.fast > 1.2 ? 0.75 : busy(here.x, here.z)) ** 1.6) return false
    const box = { x: here.x, z: here.z, a: here.a, long: h.long + 1.5, wide: h.wide + 0.2 }
    for (const o of this.rigs) if (o !== rig && o.way.length && touch(box, o, 0.2)) return false
    for (const o of this.others) if (touch(box, o, 3)) return false
    for (const w of this.walkers) if (bump(box, w, w.fat + 0.3)) return false
    Object.assign(rig, { way: [l], s, u, psi: 0, v: rig.top * 0.5 * l.fast, aim: u, mood: u, acc: 0, held: 0, jam: 0, stop: null, ghost: 0, loose: null, shove: 0, x: here.x, z: here.z, a: here.a })
    this.extend(rig)
    this.expect(rig)
    Object.assign(rig.was, { x: rig.x, z: rig.z, a: rig.a })
    return true
  }

  /** Always know the next few turns. */
  private extend(g: Rig) {
    let ahead = -g.s
    for (const l of g.way) ahead += l.long
    while (ahead < 48) {
      const last = g.way[g.way.length - 1]
      let next = last.next[0]
      if (last.kind === 'road') {
        const open = last.next.filter((l) => this.allowed(g.ride, l) && this.allowed(g.ride, l.next[0]))
        const odds = open.map((l) => ({ on: 5, left: 2, right: 1.7, round: 0.3, road: 0 })[l.kind])
        let pick = this.r() * odds.reduce((a, b) => a + b, 0)
        next = open.find((_, i) => (pick -= odds[i]) < 0) ?? open[0] ?? last.next[0]
      }
      g.way.push(next)
      ahead += next.long
    }
  }

  /** Until it has thought again, assume it carries on as it is. */
  private expect(b: Body) {
    const c = Math.cos(b.a), s = Math.sin(b.a)
    for (let k = 0; k < BEATS; k++) {
      const d = b.v * BEAT * (k + 1)
      b.plan[k * 4] = b.x + c * d
      b.plan[k * 4 + 1] = b.z + s * d
      b.plan[k * 4 + 2] = c
      b.plan[k * 4 + 3] = s
    }
  }
  body(long: number, wide: number, rank: number): Body {
    const b: Body = { x: 1e4, z: 1e4, a: 0, v: 0, long, wide, rank, plan: new Float32Array(BEATS * 4) }
    this.others.push(b)
    return b
  }
  /** Tell everyone where something else is heading. */
  foretell(b: Body, spin = 0) {
    let { x, z, a } = b
    for (let k = 0; k < BEATS; k++) {
      a += spin * BEAT
      x += Math.cos(a) * b.v * BEAT
      z += Math.sin(a) * b.v * BEAT
      b.plan[k * 4] = x
      b.plan[k * 4 + 1] = z
      b.plan[k * 4 + 2] = Math.cos(a)
      b.plan[k * 4 + 3] = Math.sin(a)
    }
  }

  /** Is the way out of the next junction blocked by somebody standing still? */
  private jammed(g: Rig, i: number) {
    const out = g.way[i + 1]
    if (!out) return false
    const need = g.long * 2 + 0.6
    for (const o of this.rigs) if (o !== g && o.way[0] === out && o.v < 1 && o.s - o.long < need && Math.abs(o.u - g.u) < o.wide + g.wide + 0.2) return true
    return false
  }

  /** Is this line as good as one already looked at? */
  private tried(lines: number[], i: number) {
    for (let k = 0; k < i; k++) if (Math.abs(lines[k] - lines[i]) < 0.14) return true
    return false
  }

  private think(g: Rig) {
    const { r } = this
    const h = g.habit
    this.extend(g)
    const l0 = g.way[0]

    g.near.length = 0
    const { rigs, walkers } = this
    for (let i = 0; i < rigs.length; i++) if (rigs[i] !== g && Math.abs(rigs[i].x - g.x) < 34 && Math.abs(rigs[i].z - g.z) < 34) g.near.push(rigs[i])
    for (const o of this.others) if (Math.abs(o.x - g.x) < 34 && Math.abs(o.z - g.z) < 34) g.near.push(o)
    g.feet.length = 0
    for (let i = 0; i < walkers.length; i++) if (Math.abs(walkers[i].x - g.x) < 24 && Math.abs(walkers[i].z - g.z) < 24) g.feet.push(walkers[i])

    // a new idea every few seconds
    g.fickle -= BEAT * 0.4
    if (g.fickle < 0) {
      g.fickle = 1.2 + r() * 4
      g.mood = h.roam[0] + r() * (h.roam[1] - h.roam[0])
      if (LIGHT.has(g.ride) && g.ride !== 'cycle' && l0.kind === 'road' && l0.long > 26 && l0.long < 200 && !l0.stub && l0.fast < 1.2 && g.s < l0.long * 0.4 && r() < 0.05) g.ghost = 1
    }
    if (g.ghost && (l0.kind !== 'road' || g.s > l0.long - 11)) g.ghost = 0

    // how fast it would like to go: slower into bends, and not into a junction it cannot leave
    let wish = g.top * l0.fast
    let d = -g.s
    for (let i = 0; i < g.way.length && d < 32; i++) {
      const l = g.way[i]
      const to = Math.max(0, d)
      if (l.kind !== 'road') {
        const grip = LIGHT.has(g.ride) ? 5 : g.ride === 'bus' || g.ride === 'truck' ? 2.4 : 3.8
        const lim = l.kind === 'on' ? 99 : Math.sqrt(grip * Math.max(h.tight * 0.9, l.bend))
        wish = Math.min(wish, Math.sqrt(lim * lim + 5 * to))
        if (d > 0 && this.jammed(g, i)) wish = Math.min(wish, Math.sqrt(5 * Math.max(0, d - g.long - 0.4)))
      }
      d += l.long
    }

    // somebody wants a lift, or wants out
    if (!g.calm && (g.ride === 'share' || g.ride === 'taxi' || g.ride === 'bus')) {
      g.errand -= BEAT * 0.4
      if (!g.stop && g.errand < 0 && l0.kind === 'road' && l0.long < 200 && (l0.of < 2 || l0.rank === l0.of - 1)) {
        const s = g.s + 7 + g.v * 1.3
        if (s < l0.long - 8 - g.long && g.s > 4) g.stop = { s, wait: 2.5 + r() * 4 }
      }
    }
    if (g.stop) wish = Math.min(wish, Math.sqrt(5.5 * Math.max(0, g.stop.s - g.s)))
    g.wish = wish

    // get in line for the turn before getting to it
    const next = g.way[1]
    const hi = (next && l0.long - g.s < 14 ? Math.min(l0.left, next.left) : l0.left) - h.wide - 0.22
    const base = g.stop ? hi : g.ghost ? -l0.far + h.wide + 0.5 : clamp(g.mood, -l0.mid + h.wide + 0.1, hi)
    const lines = [base, g.aim, g.u, g.u + 0.8, g.u - 0.8, g.u + 1.7, g.u - 1.7, g.u - 3, hi]
    const wedged = g.jam > 1.2
    const paces = wedged ? [-1000, -7] : [h.pull, 0.2, -2.4, -7]
    const slide = LIGHT.has(g.ride) ? 0.5 : g.ride === 'auto' || g.ride === 'share' ? 0.44 : h.long > 3 ? 0.2 : 0.34
    let best = 1e9
    if (g.held > 2.2 && !g.stop) {
      if (!wedged) paces.push(-1000)
      if (r() < 0.12) g.mood = h.roam[0] + r() * (h.roam[1] - h.roam[0])
    }

    for (let i = 0; i < lines.length; i++) {
      const ut = lines[i]
      if (this.tried(lines, i)) continue
      for (let nacc = 0; nacc < paces.length; nacc++) {
        const acc = paces[nacc]
        let { s, u, v } = g
        const rev = acc === -1000
        let cost = Math.abs(ut - base) * (g.ghost || g.stop ? 1.4 : 0.32) + Math.abs(ut - g.aim) * 0.3 + (acc < -3 ? 0.8 : 0) + (rev ? (wedged ? -6 : 9) : 0)
        let gone = 0
        for (let k = 0; k < BEATS; k++) {
          v = rev ? Math.max(-1.6, v - 4 * BEAT) : clamp(v + acc * BEAT, 0, Math.max(wish, v - 8 * BEAT))
          const ds = v * BEAT
          const most = Math.abs(ds) * slide
          const side = clamp(ut - u, -most, most)
          u += side
          s = Math.max(0, s + (ds < 0 ? -1 : 1) * Math.sqrt(ds * ds - side * side))
          gone += ds
          find(g.way, s, u, here)
          const a = here.a - (Math.abs(ds) > 0.05 ? Math.asin(clamp(side / ds, -1, 1)) : 0)
          const c = Math.cos(a), q = Math.sin(a)
          const at = k * 4
          this.draft[at] = here.x
          this.draft[at + 1] = here.z
          this.draft[at + 2] = c
          this.draft[at + 3] = q
          // kerbs are hard, the middle of the road is an opinion
          const over = u - (here.lane.left - h.wide - 0.18)
          if (over > 0) cost += over * 14
          const wrong = -here.lane.mid + h.wide - u
          if (wrong > 0 && !g.ghost) cost += wrong * (1.35 - g.habit.nerve) * 0.9
          const past = -here.lane.far + h.wide + 0.3 - u
          if (past > 0) cost += past * 14
          const soon = 1 / (1 + k * 0.45)
          for (let no = 0; no < g.near.length; no++) {
            const o = g.near[no]
            const dx = o.plan[at] - here.x
            const dz = o.plan[at + 1] - here.z
            const reach = g.long + o.long + 1.6
            if (dx * dx + dz * dz > reach * reach) continue
            const free = gap(here.x, here.z, c, q, g.long, g.wide, o.plan[at], o.plan[at + 1], o.plan[at + 2], o.plan[at + 3], o.long, o.wide)
            const room = 0.3 + v * 0.045
            if (free > room) continue
            // a smaller vehicle still some way off is expected to sort itself out
            const heed = k > 3 && o.rank < g.rank && c * o.plan[at + 2] + q * o.plan[at + 3] < 0.6 ? 0.3 : 1
            cost += (1 - Math.max(0, free) / room) * 9 * soon * heed + (free < 0.07 ? 70 * soon * heed : 0)
          }
          for (let nw = 0; nw < g.feet.length; nw++) {
            const w = g.feet[nw]
            const t = BEAT * (k + 1)
            const wx = w.x + w.vx * t, wz = w.z + w.vz * t
            const dx = wx - here.x
            const dz = wz - here.z
            const reach = g.long + 1.6
            if (dx * dx + dz * dz > reach * reach) continue
            const free = Math.max(Math.abs(dx * c + dz * q) - g.long, Math.abs(dz * c - dx * q) - g.wide) - w.fat
            const room = 0.35 + v * 0.06
            if (free < room) cost += (1 - Math.max(0, free) / room) * 16 * soon + (free < 0.05 ? 90 * soon : 0)
          }
          if (cost > best) break
        }
        cost += (wish * BEAT * BEATS - gone) * (h.top < 3 ? 3.6 : 0.9)
        if (cost < best) {
          best = cost
          g.aim = ut
          g.acc = rev ? -1000 : acc
          g.plan.set(this.draft)
        }
      }
    }

    // a tap of the horn for anyone about to be passed
    if (g.v > 5 && g.cross < -0.4 && r() < 0.09 && g.ride !== 'cycle')
      for (const o of g.near) {
        const dx = o.x - g.x, dz = o.z - g.z
        const on = dx * Math.cos(g.a) + dz * Math.sin(g.a)
        if (on > 3 && on < 15 && Math.abs(dz * Math.cos(g.a) - dx * Math.sin(g.a)) < 2.6 && g.v - o.v * Math.cos(o.a - g.a) > 2.5) {
          this.honks.push({ rig: g, long: false })
          g.cross = -0.3
          break
        }
      }
    // patience is short, and everyone should know about it
    if (g.v < wish * 0.45 && wish > 2.5 && !g.stop) g.cross += BEAT * 0.4
    else g.cross = Math.min(g.cross, 0)
    if (g.cross > 0.5 + (1.2 - h.nerve) * 0.8 && g.ride !== 'cart') {
      this.honks.push({ rig: g, long: r() < 0.3 })
      g.cross = -0.8 - r() * 2.6
    }
  }

  step(dt: number) {
    this.tick++
    const { rigs } = this
    for (let i = 0; i < rigs.length; i++) {
      const g = rigs[i]
      g.was.x = g.x
      g.was.z = g.z
      g.was.a = g.a
      const off = Math.max(Math.abs(g.x - this.eye.x), Math.abs(g.z - this.eye.z))
      if (g.loose) {
        this.tumble(g, dt)
        continue
      }
      g.shove *= 0.9
      // longer steps come half as often, so think on more of them
      if ((this.tick + i) % (off > 130 ? 21 : off > 75 ? 14 : dt > 0.02 ? 5 : 7) === 0) this.think(g)
      this.drive(g, dt)
    }
    // one vehicle at a time, see if anyone far away would be more use nearby
    const g = rigs[this.tick % rigs.length]
    if (!g.calm && !g.loose) this.recycle(g)
    if (this.tick % 5 === 0) this.around()
    if (this.tick % 5 === 1 && rigs.length < this.room && this.spare.length) this.call(this.spare[this.tick % this.spare.length])
  }

  /** Off the road until it is wanted again. */
  private rest(g: Rig) {
    this.rigs.splice(this.rigs.indexOf(g), 1)
    this.spare.push(g)
  }
  private call(g: Rig, near = false) {
    const ok = this.settle(g, (x, z) => {
      const e = this.off(x, z)
      return e > (near ? 14 : 42) && e < this.reach - 12 && (near || this.hidden(x, z))
    })
    if (!ok) return
    this.spare.splice(this.spare.indexOf(g), 1)
    this.rigs.push(g)
  }

  /** Metres from the player, where anything well behind them counts as a long way off. */
  private off(x: number, z: number) {
    const { eye } = this
    const dx = x - eye.x, dz = z - eye.z
    const d = Math.hypot(dx, dz)
    return d > BACK && eye.a !== undefined && dx * Math.cos(eye.a) + dz * Math.sin(eye.a) < d * -0.2 ? (d * this.reach) / BACK : d
  }

  /** Send a vehicle somewhere else, at least `room` metres from the player. */
  away(g: Rig, room: number) {
    for (let k = 0; k < 60; k++) {
      const ok = this.settle(g, (x, z) => {
        const e = this.off(x, z)
        return e > room && (k > 40 || e < this.reach - 12)
      })
      if (ok) return
    }
  }
  /** The player has turned up somewhere new: bring the traffic, and clear a space. */
  gather() {
    this.around()
    for (const g of [...this.rigs].sort((a, b) => this.off(b.x, b.z) - this.off(a.x, a.z))) {
      if (this.rigs.length <= this.room) break
      if (!g.calm && !g.stop) this.rest(g)
    }
    for (let k = 0; k < 400 && this.rigs.length < this.room && this.spare.length; k++) this.call(this.spare[k % this.spare.length], true)
    for (const g of this.rigs) {
      if (this.off(g.x, g.z) > this.reach || this.others.some((o) => touch(g, o, 3.5))) this.away(g, 14)
    }
  }
  /** Something with a weight to it, to work out a knock with. */
  private mass(g: Rig): Mass {
    if (g.loose) return Object.assign(g.loose, { x: g.x, z: g.z })
    const kg = KG[g.ride]
    return { x: g.x, z: g.z, vx: Math.cos(g.a) * g.v, vz: Math.sin(g.a) * g.v, spin: 0, kg, turn: inertia(kg, g.long, Math.max(0.6, g.wide)) }
  }
  /** After a knock: off its line if it was hard enough, otherwise it holds its ground. */
  private jolt(g: Rig, m: Mass) {
    if (!g.loose) {
      g.shove += Math.hypot(m.vx - Math.cos(g.a) * g.v, m.vz - Math.sin(g.a) * g.v) + Math.abs(m.spin) * g.long * 0.5
      if (g.shove < 0.7) return false
      g.loose = Object.assign(m, { t: 0, still: 0, honked: false })
      g.stop = null
      g.ghost = 0
      g.shove = 0
    }
    // nothing goes flying down the street
    const v = Math.hypot(m.vx, m.vz)
    if (v > 13) {
      m.vx *= 13 / v
      m.vz *= 13 / v
    }
    m.spin = clamp(m.spin, -4, 4)
    g.loose.still = 0
    return true
  }
  /** The player's cab against this one. The cab's own movement changes in place; the answer is how hard they met. */
  struck(g: Rig, cab: Mass, body: Body, nx: number, nz: number, deep: number) {
    const at = touching(body, g, nx, nz)
    const m = this.mass(g)
    const into = collide(cab, m, at.x, at.z, nx, nz, 0.22, 0.3)
    const free = into > 0 ? this.jolt(g, m) : !!g.loose
    // the lighter one gives way
    const share = free ? cab.kg / (cab.kg + m.kg) : 0
    g.x -= nx * deep * share
    g.z -= nz * deep * share
    cab.x += nx * (deep * (1 - share) + 0.01)
    cab.z += nz * (deep * (1 - share) + 0.01)
    if (into > 2) {
      g.cross = 0
      if (this.r() < 0.7) this.honks.push({ rig: g, long: true })
    }
    return into
  }

  /** Sliding, spinning, bumping into things, and then finding the way back to the lane. */
  private tumble(g: Rig, dt: number) {
    const m = g.loose!
    m.t += dt
    m.x = g.x
    m.z = g.z
    const c = Math.cos(g.a), s = Math.sin(g.a)
    const ease = (v: number, by: number) => Math.sign(v) * Math.max(0, Math.abs(v) - by * dt)
    const light = LIGHT.has(g.ride)
    // wheels roll forwards far more easily than they slide sideways
    const f = ease(m.vx * c + m.vz * s, light ? 8 : 5)
    const l = ease(m.vz * c - m.vx * s, 9)
    m.vx = f * c - l * s
    m.vz = f * s + l * c
    m.spin = ease(m.spin * Math.exp(-2.6 * dt), 1)
    g.v = f
    g.brake = 1
    g.steer *= 0.9
    g.roll += f * dt
    g.lean += (clamp(l * 0.09, -0.4, 0.4) - g.lean) * Math.min(1, dt * 9)
    const moving = Math.abs(f) + Math.abs(l) > 0.12 || Math.abs(m.spin) > 0.06
    if (moving) {
      m.still = 0
      const next = { x: g.x + m.vx * dt, z: g.z + m.vz * dt, a: g.a + m.spin * dt, long: g.long, wide: g.wide }
      let stop = !onLand(next.x, next.z) && !inside(next.x, next.z)
      for (const w of this.walkers) if (Math.abs(w.x - g.x) < 8 && Math.abs(w.z - g.z) < 8 && bump(next, w, w.fat) && !bump(g, w, w.fat)) stop = true
      if (stop) {
        m.vx *= 0.3
        m.vz *= 0.3
        m.spin = 0
      } else {
        g.x = m.x = next.x
        g.z = m.z = next.z
        g.a = next.a
      }
    } else m.still += dt

    // walls, posts and the sea wall, at the nose and at the tail
    const r = Math.max(0.3, g.wide)
    for (const o of [g.long - r, r - g.long])
      solids(g.x + Math.cos(g.a) * o, g.z + Math.sin(g.a) * o, r, (nx, nz, deep) => {
        const ox = Math.cos(g.a) * o - nx * r, oz = Math.sin(g.a) * o - nz * r
        collide(m, null, g.x + ox, g.z + oz, nx, nz, 0.18, 0.4)
        g.x = m.x = g.x + nx * deep
        g.z = m.z = g.z + nz * deep
      })
    // and whoever else is there, who may be sent off in turn
    for (const o of this.rigs) {
      if (o === g || Math.abs(o.x - g.x) > 9 || Math.abs(o.z - g.z) > 9) continue
      const hit = clash(g, o)
      if (!hit) continue
      const at = touching(g, o, hit.x, hit.z)
      const n = this.mass(o)
      const into = collide(m, n, at.x, at.z, hit.x, hit.z, 0.2, 0.3)
      const free = into > 0 ? this.jolt(o, n) : !!o.loose
      const share = free ? m.kg / (m.kg + n.kg) : 0
      o.x -= hit.x * hit.deep * share
      o.z -= hit.z * hit.deep * share
      g.x = m.x = g.x + hit.x * (hit.deep * (1 - share) + 0.005)
      g.z = m.z = g.z + hit.z * (hit.deep * (1 - share) + 0.005)
    }
    for (let k = 0; k < BEATS; k++) {
      const t = Math.min(0.5, BEAT * (k + 1) * 0.5)
      g.plan[k * 4] = g.x + m.vx * t
      g.plan[k * 4 + 1] = g.z + m.vz * t
      g.plan[k * 4 + 2] = Math.cos(g.a)
      g.plan[k * 4 + 3] = Math.sin(g.a)
    }
    if (m.still > 0.9) this.mend(g, dt)
    if (m.t > 16 && !g.calm && this.hidden(g.x, g.z)) this.away(g, 42)
  }

  /** Would it be all right there? Bumper to bumper is fine, as long as it does not get any closer. */
  private clear(g: Rig, next: { x: number; z: number; a: number; long: number; wide: number }) {
    for (const list of [this.rigs, this.others] as Body[][])
      for (const o of list) {
        if (o === g || Math.abs(o.x - g.x) > 14 || Math.abs(o.z - g.z) > 14) continue
        if (touch(next, o, touch(g, o, 0.06) ? 0 : 0.06) && !this.parting(g, next, o)) return false
      }
    for (const w of this.walkers) if (bump(next, w, w.fat + 0.05) && !bump(g, w, w.fat + 0.05)) return false
    return true
  }

  /** Back to the nearest bit of the lane, slowly, and never through anybody. */
  private mend(g: Rig, dt: number) {
    const m = g.loose!
    const l = g.way[0]
    if (!m.honked) {
      m.honked = true
      if (g.ride !== 'cycle' && this.r() < 0.6) this.honks.push({ rig: g, long: true })
    }
    let [s, best] = [g.s, 1e9]
    for (let i = 0; i < l.x.length; i++) {
      const d = (l.x[i] - g.x) ** 2 + (l.z[i] - g.z) ** 2
      if (d < best) [best, s] = [d, (i / (l.x.length - 1)) * l.long]
    }
    for (const step of [2, 0.5, 0.1]) {
      const mid = s
      for (let k = -4; k <= 4; k++) {
        const at = clamp(mid + k * step, 0, l.long)
        find([l], at, 0, here)
        const d = (here.x - g.x) ** 2 + (here.z - g.z) ** 2
        if (d < best) [best, s] = [d, at]
      }
    }
    find([l], s, 0, here)
    const off = (g.x - here.x) * Math.sin(here.a) - (g.z - here.z) * Math.cos(here.a)
    const u = clamp(off, -l.mid + g.wide + 0.1, l.left - g.wide - 0.25)
    const turned = Math.atan2(Math.sin(g.a - here.a), Math.cos(g.a - here.a))
    const psi = clamp(turned, -0.5, 0.5)
    find([l], s, u, here)
    const dx = here.x - g.x, dz = here.z - g.z
    const d = Math.hypot(dx, dz)
    const swing = psi - turned
    const go = Math.min(d, 1.5 * dt)
    const turn = clamp(swing, -1.1 * dt, 1.1 * dt)
    // both at once if there is room, or else whichever there is room for
    const ways = [[go, turn], [go, 0], [0, turn], [0, -turn]]
    const way = ways.find(([by, a]) => this.clear(g, { x: g.x + (d ? (dx / d) * by : 0), z: g.z + (d ? (dz / d) * by : 0), a: g.a + a, long: g.long, wide: g.wide }))
    if (!way) return
    if (d) {
      g.x += (dx / d) * way[0]
      g.z += (dz / d) * way[0]
    }
    g.a += way[1]
    g.roll += way[0]
    g.brake = 0
    if (d > 0.03 || Math.abs(swing) > 0.03) return
    Object.assign(g, { s, u, psi, aim: u, mood: u, v: 0, acc: 0, held: 0, jam: 0, loose: null, a: here.a + psi })
    this.expect(g)
  }
  /** The player's horn: whoever is ahead moves over, or answers back. */
  honk(x: number, z: number, a: number) {
    for (const g of this.rigs) {
      const dx = g.x - x, dz = g.z - z
      const on = dx * Math.cos(a) + dz * Math.sin(a)
      if (on < 0 || on > 26 || Math.abs(dz * Math.cos(a) - dx * Math.sin(a)) > 3.4) continue
      g.mood = g.habit.roam[1]
      g.fickle = 3
      if (this.r() < 0.35) this.honks.push({ rig: g, long: false })
    }
  }

  private recycle(g: Rig) {
    const d = this.off(g.x, g.z)
    const lost = d > this.reach || (g.held > 12 && d > 40) || (d > 60 && g.way[0].fast < 1.2 && this.r() > busy(g.x, g.z) * 2.4)
    if (!lost || !this.hidden(g.x, g.z)) return
    if (this.rigs.length > this.room && !g.stop) return this.rest(g)
    for (let k = 0; k < 14; k++)
      if (
        this.settle(g, (x, z) => {
          const e = this.off(x, z)
          return e > 42 && e < this.reach - 12 && this.hidden(x, z)
        })
      )
        return
  }

  private drive(g: Rig, dt: number) {
    const h = g.habit
    const l = g.way[0]
    if (g.stop) {
      if (Math.abs(g.stop.s - g.s) < 0.9 && g.v < 0.5) {
        g.v = 0
        g.stop.wait -= dt
        if (g.stop.wait < 0) {
          g.stop = null
          g.errand = 14 + this.r() * 30
        }
      } else if (g.s > g.stop.s + 2) g.stop = null
    }
    const was = g.v
    if (g.acc === -1000) g.v = Math.max(-1.6, g.v - 3 * dt)
    else if (g.v < 0) g.v = Math.min(0, g.v + 5 * dt)
    else g.v = clamp(g.v + g.acc * dt, 0, Math.max(g.wish, g.v - 9 * dt))
    g.brake += ((g.v < was - 0.02 || g.v < 0.3 ? 1 : 0) - g.brake) * Math.min(1, dt * 14)

    // steering: head for the chosen line, no tighter than the vehicle can turn
    find(g.way, g.s, g.u, here)
    const slide = LIGHT.has(g.ride) ? 0.62 : h.long > 3 ? 0.24 : 0.46
    const want = clamp((g.u - g.aim) * 0.62, -slide, slide) * Math.sign(g.v || 1)
    const stretch = Math.max(0.35, 1 + g.u * here.k)
    const along = (g.v * Math.cos(g.psi)) / stretch
    const most = Math.abs(g.v) / h.tight
    const bend = here.k * along
    const turn = clamp((want - g.psi) * 5 + bend, -most, most)
    let psi = clamp(g.psi + (turn - bend) * dt, -1.1, 1.1)
    const s = Math.max(0, g.s + along * dt)
    let u = g.u - g.v * Math.sin(g.psi) * dt
    // the kerb scrapes a wheel along until it points straight again
    const kerb = here.lane.left - h.wide - 0.05
    if (u > kerb && u > g.u) {
      u = Math.max(g.u, kerb)
      psi += (0 - psi) * Math.min(1, dt * 6)
    }
    find(g.way, s, u, there)
    const a = there.a + psi

    // nobody drives into anybody
    const next = { x: there.x, z: there.z, a, long: g.long, wide: g.wide }
    let free = true
    if (g.v !== 0 || psi !== g.psi) {
      for (const o of g.near) if (touch(next, o, 0.05) && !(this.parting(g, next, o) && (touch(g, o, 0) || !touch(next, o, 0)))) free = false
      if (free) for (const w of g.feet) if (bump(next, w, w.fat + 0.05) && !bump(g, w, w.fat + 0.05)) free = false
    }
    if (free) {
      g.steer += (clamp(Math.atan((turn / Math.max(1, Math.abs(g.v))) * h.long * 1.3), -0.6, 0.6) - g.steer) * Math.min(1, dt * 8)
      g.lean += (clamp((g.v * turn) / 11, -0.5, 0.5) - g.lean) * Math.min(1, dt * 6)
      g.s = s
      g.u = u
      g.psi = psi
      g.x = next.x
      g.z = next.z
      g.a = a
      g.roll += g.v * dt
      if (g.v !== 0) g.jam = Math.max(0, g.jam - dt)
    } else {
      g.jam = Math.min(2.4, g.jam + dt)
      g.v = 0
      g.brake = 1
      g.lean *= 0.9
    }
    if (Math.abs(g.v) < 0.25 && !g.stop) g.held += dt
    else g.held = Math.max(0, g.held - dt * (g.v > 1 ? 3 : 0.5))

    if (g.s > l.long && g.way.length > 1) {
      g.s -= l.long
      g.way.shift()
      if (g.stop) g.stop = null
      this.extend(g)
    }
  }
  /** Already touching? Then moving apart is always allowed. */
  private parting(g: Body, n: { x: number; z: number }, o: Body) {
    return Math.hypot(n.x - o.x, n.z - o.z) > Math.hypot(g.x - o.x, g.z - o.z) + 0.0001
  }
}
