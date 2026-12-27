import * as THREE from 'three'
import { place } from '../shared/models'
import type { Rand } from '../shared/rand'
import type { Place } from './circuits'
import type { Raised, Terrain } from './land'
import type { Line } from './line'
import type { Setting } from './places'
import { crowd, PIC } from './sheet'
import { HALF, KERB, SIDES, STEP, type Track } from './track'

export interface Spot {
  x: number
  y: number
  z: number
  yaw: number
  s: number
  tone?: string
}
export interface Site {
  t: Track
  land: Terrain
  line: Line
  b: Raised
  /** Rows of spectators, drawn with a picture of their own. */
  fans: Raised
  r: Rand
  set: Setting
  where: Place | 'made'
  /** Spots already built on: x, z and how much room they need. */
  taken: number[][]
  /** Cars standing in the pits, people on their feet, light panels, big screens and tall lamps. */
  parked: Spot[]
  people: Spot[]
  panels: Spot[]
  screens: Spot[]
  lamps: number[]
  /** Lines of light, for the landmarks that have them. */
  neon: number[]
  /** Blocks of the city left open for trees: middle and half width. */
  parks: number[][]
  /** Red lights on the tips of the tallest buildings. */
  beacons: number[]
  /** Stretches of road with something over them: first and last point. */
  under: [number, number][]
}

const STEEL = '#a9acb3'

/** Metres along and across the road, measured from a point of the lap, standing on the ground there. */
export function frame(s: Site, i: number, base?: number) {
  const { t, b, fans } = s
  const p = t.spot(i, 0)
  const y0 = base ?? p.y
  const [dx, dz] = [Math.cos(p.a), Math.sin(p.a)]
  const at = (a: number, c: number): [number, number] => [p.x + dx * a - dz * c, p.z + dz * a + dx * c]
  const self = {
    yaw: p.a,
    y: y0,
    at,
    box(a: number, y: number, c: number, w: number, h: number, d: number, color: string, turn = 0) {
      const [x, z] = at(a, c)
      b.lift = y0
      b.box(x, y, z, w, h, d, color, p.a + turn)
    },
    /** A picture from its left foot to its right foot, as you look at it. */
    panel(a1: number, c1: number, a2: number, c2: number, y: number, h: number, pic: number[], color = '#ffffff', back = 0, on = b) {
      const [q, w] = [at(a1, c1), at(a2, c2)]
      // `back` leans the top away
      const l = Math.hypot(w[0] - q[0], w[1] - q[1]) || 1
      const [ox, oz] = [((w[1] - q[1]) / l) * back, (-(w[0] - q[0]) / l) * back]
      on.lift = y0
      on.on('boards').quad(
        [
          [q[0], y, q[1]],
          [w[0], y, w[1]],
          [w[0] + ox, y + h, w[1] + oz],
          [q[0] + ox, y + h, q[1] + oz],
        ],
        color,
        [
          [pic[0], pic[2]],
          [pic[1], pic[2]],
          [pic[1], pic[3]],
          [pic[0], pic[3]],
        ],
      )
      if (on === b) b.on('paint')
    },
    /** A row of people. They are taller on their feet than in a seat. */
    crowd(a1: number, c1: number, a2: number, c2: number, y: number, row: number, tall = 1.12) {
      self.panel(a1, c1, a2, c2, y, tall, crowd(Math.hypot(a2 - a1, c2 - c1), row, s.r), '#ffffff', tall > 1.2 ? 0.1 : 0.34, fans)
    },
    add(g: THREE.BufferGeometry, color: string, a: number, y: number, c: number, m?: THREE.Matrix4) {
      const [x, z] = at(a, c)
      b.lift = y0
      const at4 = place(x, y, z, 0, -p.a)
      b.add(g, color, m ? at4.multiply(m) : at4)
    },
  }
  return self
}

/** Open ground, dry, and nobody has built there. */
export function room(s: Site, x: number, z: number, need: number) {
  return s.land.past(x, z) > need && !s.land.wet(x, z) && !s.taken.some((q) => (q[0] - x) ** 2 + (q[1] - z) ** 2 < (need + (q[2] ?? 0)) ** 2)
}

/** The nearest open ground to a part of the map, `need` metres clear all round. */
export function open(s: Site, toX: number, toZ: number, need: number, flat = 7) {
  const { t, land } = s
  let best: [number, number] | null = null
  let score = 1e9
  for (let x = -t.size * 1.1; x < t.size * 1.1; x += 11)
    for (let z = -t.size * 1.1; z < t.size * 1.1; z += 11) {
      const d = Math.hypot(x - toX * t.size, z - toZ * t.size)
      if (d >= score || !room(s, x, z, need)) continue
      const round = [0, 1, 2, 3, 4, 5, 6, 7].map((k) => [x + Math.cos(k * 0.785) * need, z + Math.sin(k * 0.785) * need])
      if (round.some(([u, v]) => land.wet(u, v) || Math.abs(land.at(u, v) - land.at(x, z)) > flat)) continue
      score = d
      best = [x, z]
    }
  if (best) s.taken.push([...best, need])
  return best
}

/** The corners worth a name: the point where each bends hardest, and where you turn in. */
export function corners(t: Track) {
  const { n, bend } = t
  const out: { i: number; side: -1 | 1; from: number; hard: number }[] = []
  for (let i = 0; i < n; i++) {
    const k = Math.abs(bend[i])
    if (k < 0.24 || k < Math.abs(bend[t.wrap(i - 1)]) || k <= Math.abs(bend[t.wrap(i + 1)])) continue
    const last = out[out.length - 1]
    if (last && i - last.i < 13 && Math.sign(bend[i]) === last.side) {
      if (k > last.hard) Object.assign(last, { i, hard: k })
      continue
    }
    let from = i
    while (i - from < 40 && Math.abs(bend[t.wrap(from)]) > 0.1) from--
    out.push({ i, side: bend[i] > 0 ? 1 : -1, from, hard: k })
  }
  return out
}

/** Everything around the road that makes it a race weekend. */
export function dress(s: Site) {
  start(s)
  if (s.t.pit.side) pits(s)
  const turns = corners(s.t)
  stands(s, turns)
  barriers(s)
  furniture(s, turns)
  bridges(s)
  s.b.lift = 0
}

function start(s: Site) {
  const { b, t } = s
  const g = frame(s, 0.6)
  const [l, r] = [-t.wall[0][0] - 0.7, t.wall[1][0] + 0.7]
  const [mid, wide] = [(l + r) / 2, r - l]
  b.on('paint').finish(0.4, 0.7)
  for (const c of [l, r])
    for (const a of [-0.6, 0.6]) {
      g.box(a, 0, c, 0.16, 8.8, 0.16, STEEL)
      if (a > 0) for (let y = 0.7; y < 8.6; y += 1) g.box(0, y, c, 1.2, 0.06, 0.06, '#8d9097')
    }
  for (const a of [-0.6, 0.6]) for (const y of [6.1, 8.7]) g.box(a, y, mid, 0.14, 0.14, wide, STEEL)
  for (let c = l + 0.7; c < r; c += 1.4) for (const a of [-0.6, 0.6]) g.box(a, 6.1, c, 0.07, 2.7, 0.07, '#8d9097')
  for (const [a, k] of [[-0.72, 1], [0.72, -1]] as const) {
    g.panel(a, mid - k * 7, a, mid + k * 7, 6.35, 2.2, PIC.ad(0))
    g.panel(a, mid - k * 9.2, a, mid - k * 7, 6.35, 2.2, PIC.mark(7))
    g.panel(a, mid + k * 7, a, mid + k * 9.2, 6.35, 2.2, PIC.mark(7))
  }
  // the hoods over the five lights: the lamps themselves are drawn by the race
  b.finish(0.6)
  g.box(-0.95, 4.9, mid, 0.3, 1.15, 5.2, '#101114')
  for (const c of [-2, 2]) g.box(-0.9, 6, mid + c, 0.1, 0.4, 0.1, '#101114')
}

/** Garages, a pit wall with its crews, and the terrace above. */
function pits(s: Site) {
  const { t, b, r, where } = s
  const { side, from, to } = t.pit
  const c = side as -1 | 1
  const wing = where === 'silverstone'
  const white = where === 'abudhabi' || where === 'singapore' ? '#eceef0' : '#e7e2d9'
  for (let k = 0, i = from; i + 2 <= to + 0.1; i += 2, k++) {
    const g = frame(s, i + 1)
    const L = 7.12
    const f = 19
    const d = (v: number) => c * (f + v)
    // looking at the garages from the road, this end is on the left
    const e = c < 0 ? 1 : -1
    b.on('plaster')
    g.box(0, -2, d(5.6), L, 2.05, 11.4, '#b9b6b0')
    g.box(-L / 2 + 0.2, 0, d(4.5), 0.4, 4.1, 9, white)
    g.box(0, 4, d(4.7), L, 0.55, 10.6, white)
    g.box(0, 0, d(9.6), L, wing ? 9.4 : 11.6, 0.8, white)
    b.on('paint').finish(0.7, 0, 0.5)
    g.box(0, 3.92, d(1.4), 4.6, 0.05, 0.3, '#fff3d8')
    g.panel((-e * L) / 2, d(3), (e * L) / 2, d(3), 0.05, 3.95, PIC.garage(k + (where === 'made' ? 0 : where.length)))
    b.finish(0.8)
    g.box(0, 0.05, d(1.5), L, 0.02, 3, '#8f9298')
    g.panel((-e * L) / 2, d(-0.62), (e * L) / 2, d(-0.62), 4, 0.95, PIC.ad(k * 3 + 1, 0.1, 0.9))
    // first floor: guests behind glass, then a terrace in the sun
    g.panel((-e * L) / 2, d(0.2), (e * L) / 2, d(0.2), 4.6, 3, PIC.glass(k * 0.21, k * 0.21 + 0.2))
    b.on('plaster')
    g.box(0, 7.6, d(4.4), L, 0.4, 10.2, white)
    b.on('paint').finish(0.35, 0.6)
    g.box(0, 8.9, d(-0.6), L, 0.06, 0.06, '#c9ccd1')
    g.box(0, 8.45, d(-0.6), L, 0.04, 0.04, '#c9ccd1')
    for (const a of [-L / 2, 0]) g.box(a, 8, d(-0.6), 0.06, 0.95, 0.06, '#c9ccd1')
    if (r() < 0.86) g.crowd((-e * (L - 1)) / 2, d(0.3), (e * (L - 1)) / 2, d(0.3), 7.95, k)
    if (r() < 0.6) g.crowd((-e * (L - 1)) / 2, d(1.7), (e * (L - 1)) / 2, d(1.7), 7.95, k + 2)
    if (wing) {
      // one long blade of a roof over the terrace, highest in the middle
      const boxes = Math.floor((to - from) / 2)
      const ends = [frame(s, i), frame(s, i + 2)]
      const P = (q: number, v: number, h: number) => {
        const [x, z] = ends[q].at(0, d(v))
        return [x, ends[q].y - g.y + 10.6 + Math.sin(((k + q) / boxes) * Math.PI) * 3 + h, z]
      }
      const face = (p: number[][], tone: string) => b.quad(c < 0 ? p : [p[1], p[0], p[3], p[2]], tone)
      b.on('plaster')
      face([P(0, -3.4, 1.9), P(1, -3.4, 1.9), P(1, 10.4, -1.2), P(0, 10.4, -1.2)], '#f4f3ef')
      b.under([P(1, -3.4, 1.5), P(0, -3.4, 1.5), P(0, 10.4, -1.8), P(1, 10.4, -1.8)], '#dcdbd6')
      face([P(0, -3.4, 1.5), P(1, -3.4, 1.5), P(1, -3.4, 1.9), P(0, -3.4, 1.9)], '#e9e7e1')
      b.on('paint').finish(0.4, 0.5)
      const y = 10.6 + Math.sin(((k + 0.5) / boxes) * Math.PI) * 3
      for (const v of [-0.4, 6]) g.box(-L / 2, 8, d(v), 0.2, y - 7.2 - v * 0.2, 0.2, '#c9ccd1')
    } else {
      b.on('plaster')
      g.box(0, 11.1, d(4), L, 0.3, 11.5, '#f3f0ea')
      b.on('paint').finish(0.4, 0.5)
      g.box(-L / 2, 8, d(-1), 0.16, 3.1, 0.16, '#c9ccd1')
      if (k % 3 === 1) {
        g.box(0, 11.4, d(-1), 0.07, 3.2, 0.07, '#d5d7db')
        b.finish(0.8)
        ;['#b3201a', '#f0ece2', '#1c4f8f'].forEach((tone, q) => g.box(0.8, 13.2 + q * 0.4, d(-1), 1.5, 0.4, 0.03, tone))
      }
    }
    // the working lane: painted box, tyres, a crew, now and then a car
    b.on('paint').finish(0.6)
    for (const a of [-3, 3]) g.box(a, 0.02, c * 16.4, 0.12, 0.012, 3.4, '#e6e2d8')
    g.box(0, 0.02, c * 14.7, 6, 0.012, 0.12, k % 2 ? '#e8b51c' : '#e6e2d8')
    b.finish(0.85)
    for (const a of [-2.6, 2.7]) for (let y = 0; y < 3; y++) g.add(new THREE.CylinderGeometry(0.36, 0.36, 0.34, 9), y === 1 ? '#a81d13' : '#19191c', a, 0.18 + y * 0.35, c * 18.2)
    if (k % 3 === 1) {
      const [x, z] = g.at(-0.6, c * 16.6)
      s.parked.push({ x, y: g.y + 0.03, z, yaw: -g.yaw, s: 1, tone: ['#b3201a', '#1c4f8f', '#e8b51c', '#1f6b4a', '#e2632a', '#5a6470'][k % 6] })
      for (const [a, o] of [[2.6, 15.3], [2.6, 17.9], [-2.9, 15.3], [-2.9, 17.9], [3.6, 16.6]]) {
        const [u, v] = g.at(a, c * o)
        s.people.push({ x: u, y: g.y, z: v, yaw: -g.yaw + (a > 0 ? Math.PI : 0) + r() * 0.6, s: 1, tone: ['#b3201a', '#1c4f8f', '#e8b51c', '#1f6b4a', '#e2632a', '#5a6470'][k % 6] })
      }
    } else if (r() < 0.6) {
      const [u, v] = g.at(r() * 4 - 2, c * 18.4)
      s.people.push({ x: u, y: g.y, z: v, yaw: -g.yaw + (c * Math.PI) / 2, s: 1, tone: '#f0ece2' })
    }
    // the perch on the pit wall, where the strategists sit
    if (k % 2 === 0) {
      b.finish(0.5, 0.2)
      const w = t.wall[c < 0 ? 0 : 1][t.wrap(i + 1)]
      g.box(0, 1.1, c * (w + 1.6), 3.6, 0.12, 1.3, '#2b2d34')
      for (const a of [-1.7, 1.7]) g.box(a, 0, c * (w + 1.6), 0.1, 3.4, 0.1, '#c9ccd1')
      g.box(0, 3.4, c * (w + 1.5), 4, 0.12, 2, ['#b3201a', '#1c4f8f', '#e8b51c', '#1f6b4a'][(k / 2) % 4])
      b.finish(0.3, 0, 1.6)
      for (const a of [-1.1, 0, 1.1]) g.box(a, 2.1, c * (w + 1.05), 0.9, 0.55, 0.06, '#6fa8cf')
      b.finish(0.5, 0.2)
      if (r() < 0.8) g.crowd((-e * 3) / 2, c * (w + 1.9), (e * 3) / 2, c * (w + 1.9), 1.2, k)
    }
    s.taken.push([...g.at(0, c * 25), 9])
    // trucks in the paddock behind
    if (k % 2) {
      b.finish(0.35, 0.1)
      const tone = ['#b3201a', '#e9e6e0', '#1c4f8f', '#22242b'][(k >> 1) % 4]
      g.box(0, 0.9, c * 33.4, 2.6, 3.1, 7, tone)
      g.box(0, 0.5, c * 29.4, 2.4, 2.5, 1.7, '#e9e6e0')
      b.finish(0.1, 0.2)
      g.box(0, 1.8, c * 28.5, 2.2, 0.9, 0.1, '#10151d')
      b.finish(0.9)
      for (const o of [29.6, 32, 35.6]) g.box(0, 0, c * o, 2.7, 0.9, 0.9, '#131316')
    }
  }
  // race control, a floor taller, at the far end
  const g = frame(s, to + 2.2)
  b.on('plaster')
  g.box(0, -2, c * 24, 8, 16, 11, '#dad6ce')
  g.box(0, 17.6, c * 24, 9, 0.5, 12.4, white)
  b.on('paint').finish(0.4, 0.4)
  for (const [a, o] of [[-3.8, 18.8], [3.8, 18.8], [-3.8, 29.2], [3.8, 29.2]]) g.box(a, 14, c * o, 0.3, 3.7, 0.3, '#c9ccd1')
  const e = c < 0 ? 1 : -1
  g.panel(-e * 3.9, c * 18.7, e * 3.9, c * 18.7, 14.1, 3.4, PIC.glass(0.4, 0.62))
  g.panel(-4, c * 29, -4, c * 19, 14.1, 3.4, PIC.glass(0.1, 0.4))
  g.panel(-e * 3.6, c * 18.42, e * 3.6, c * 18.42, 9.6, 1.6, PIC.ad(0))
  s.taken.push([...g.at(0, c * 24), 9])
}

/** One bay of a grandstand, 15 metres wide. Bays side by side follow the road round a bend and up a hill. `deck` adds an upper tier. */
function bay(s: Site, i: number, c: -1 | 1, rows: number, roof: boolean, tone: string, sign: number, deck = 0): boolean {
  const { b, t, land, r } = s
  const W = 15.4
  const near = t.wall[c < 0 ? 0 : 1][t.wrap(Math.round(i))] + 3.4
  const low = rows * 0.92
  const deep = low + (deck ? 0.7 + deck * 0.92 : 0)
  const probe = frame(s, i)
  for (const a of [-W / 2, 0, W / 2]) for (const o of [near + 0.4, near + deep / 2, near + deep + 1.4]) if (!room(s, ...probe.at(a, c * o), 0.6)) return deck > 0 && bay(s, i, c, rows, roof, tone, sign)
  const [x, z] = probe.at(0, c * (near + 2))
  const g = frame(s, i, Math.max(probe.y - 1.5, Math.min(probe.y + 5, land.at(x, z))))
  const e = c < 0 ? 1 : -1
  const lip = 1.5 + rows * 0.52
  const top = deck ? lip + 2.5 + deck * 0.62 : lip
  b.on('plaster')
  g.box(0, -7, c * (near + deep / 2 + 0.3), W, 7.2, deep + 0.9, '#8f8a83')
  g.box(0, 0, c * near, W, 1.5, 0.2, '#d5d1c9')
  const tier = (o: number, y: number, up: number, foot: number, k: number) => {
    b.on('plaster')
    g.box(0, foot, o, W, y - foot, 0.93, k % 2 ? '#a7a09a' : '#b6afa8')
    b.on('paint').finish(0.7)
    // seats, with an aisle down the middle
    for (const a of [-1, 1]) g.box(a * 3.75, y, o + c * 0.3, 6.5, 0.4, 0.08, tone)
    if (r() < 0.95) for (const a of [-1, 1]) if (r() < 0.93) g.crowd(a * 3.75 - e * 3.25, o + c * 0.06, a * 3.75 + e * 3.25, o + c * 0.06, y - 0.04, k + up)
  }
  for (let k = 0; k < rows; k++) tier(c * (near + 0.65 + k * 0.92), 1.02 + k * 0.52, 0, 0, k)
  if (deck) {
    // boxes behind glass, and a second tier over them
    const o = near + low + 0.55
    g.panel((-e * W) / 2, c * o, (e * W) / 2, c * o, lip - 0.4, 2, PIC.glass(sign * 0.13, sign * 0.13 + 0.44))
    b.on('plaster')
    g.box(0, lip + 1.6, c * (o - 0.5), W, 0.9, 1.5, '#e6e2da')
    g.panel((-e * W) / 2, c * (o - 1.28), (e * W) / 2, c * (o - 1.28), lip + 1.62, 0.86, PIC.ad(sign + 2))
    for (let k = 0; k < deck; k++) tier(c * (o + 0.6 + k * 0.92), lip + 2.5 + k * 0.62, 1, lip + 1.6 + k * 0.62, k)
  }
  g.panel((-e * W) / 2, c * (near - 0.13), (e * W) / 2, c * (near - 0.13), 0.2, 1.15, PIC.ad(sign))
  const back = c * (near + deep + 0.75)
  b.on('plaster')
  g.box(0, 0, back, W, top + 0.9, 0.2, '#c6c0b8')
  // the cheeks, in the colour of the seats
  for (const f of [-1, 1]) {
    const line = [[near, 1.5], [near + low + 0.2, lip + 0.9], ...(deck ? [[near + low + 0.3, lip + 2.6]] : []), [near + deep + 0.75, top + 0.9]]
    const P = (o: number, y: number, out = 0.03) => {
      const [u, v] = g.at(f * (W / 2 + out), c * o)
      return [u, y, v]
    }
    const face = (p: number[][], color: string) => b.quad(f * c < 0 ? p : [p[1], p[0], p[3], p[2]], color)
    for (let k = 0; k + 1 < line.length; k++) {
      const [[o1, y1], [o2, y2]] = [line[k], line[k + 1]]
      face([P(o1, 0), P(o2, 0), P(o2, y2), P(o1, y1)], '#cfc9bf')
      face([P(o1, y1 - 0.9, 0.06), P(o2, y2 - 0.9, 0.06), P(o2, y2, 0.06), P(o1, y1, 0.06)], tone)
    }
  }
  // round the back: ribs, a band of colour, the way in, and a banner for whoever drives past behind
  for (const a of [-W / 2 + 0.25, -W / 6, W / 6, W / 2 - 0.25]) g.box(a, 0, back + c * 0.3, 0.4, top + 0.9, 0.5, '#a9a39a')
  b.on('paint').finish(0.6)
  g.box(0, top * 0.5, back + c * 0.14, W, 0.55, 0.12, tone)
  // open landings where people queue for food
  for (const y of deck ? [top * 0.27, top * 0.66] : [top * 0.62]) {
    for (const a of [-W / 3, 0, W / 3]) g.box(a, y, back + c * 0.12, 3.9, 1.7, 0.1, '#25272d')
    g.box(0, y - 0.12, back + c * 0.4, W, 0.12, 0.8, '#d5d1c9')
    g.box(0, y + 0.92, back + c * 0.76, W, 0.06, 0.06, '#c9ccd1')
  }
  g.box(0, 0, back + c * 0.12, 2.6, 2.5, 0.14, '#1b1d22')
  b.finish(0.5, 0, 1.4)
  g.box(0, 2.6, back + c * 0.3, 2.8, 0.14, 0.5, '#ffe2ad')
  g.panel(e * W * 0.44, back + c * 0.6, -e * W * 0.44, back + c * 0.6, top - 0.9, 1.6, PIC.ad(sign + 9))
  s.taken.push([...g.at(-4, c * (near + deep / 2)), deep / 2 + 2], [...g.at(4, c * (near + deep / 2)), deep / 2 + 2])
  if (!roof) return true
  b.on('paint').finish(0.4, 0.5)
  for (const a of [-W / 2 + 0.2, W / 2 - 0.2]) {
    g.box(a, 0, back, 0.26, top + 4.6, 0.26, '#d5d7db')
    g.box(a, top + 4.1, back - (c * deep) / 2, 0.18, 0.36, deep + 1.4, '#d5d7db')
  }
  b.finish(0.55, 0.1)
  g.box(0, top + 4.5, back - (c * deep) / 2, W + 0.1, 0.16, deep + 2, '#eeebe5')
  b.finish(0.4, 0, 1.6)
  if (s.set.hour.night || !s.set.hour.day) for (const o of [0.3, 0.7]) g.box(0, top + 4.38, back - c * deep * o, W * 0.8, 0.08, 0.3, '#fff0d2')
  g.panel((-e * W) / 2, c * (near - 0.35), (e * W) / 2, c * (near - 0.35), top + 3.7, 0.95, PIC.ad(sign + 5))
  b.finish(0.4, 0.5)
  g.box(0, top + 4.6, back, 0.07, 3.4, 0.07, '#d5d7db')
  b.finish(0.8)
  const flag = [['#b3201a', '#f0ece2', '#1c4f8f'], ['#f2c51d', '#15131b', '#f2c51d'], ['#1f6b4a', '#f0ece2', '#e2632a']][Math.abs(Math.round(i)) % 3]
  flag.forEach((f, q) => g.box(0.85, top + 6.8 + q * 0.38, back, 1.6, 0.38, 0.03, f))
  return true
}

function stands(s: Site, turns: ReturnType<typeof corners>) {
  const { t, set } = s
  const colours = ['#8c1d17', '#26467a', '#c98f1b', '#2d6a4c']
  // the big ones, along the start
  for (const c of SIDES) {
    if (c === t.pit.side) continue
    for (let k = -5; k <= 5; k++) bay(s, k * 4.45 - 6, c, set.street ? 9 : 12, true, colours[0], k + 8, set.street ? 6 : 9)
  }
  // then the outside of the corners people pay to sit at
  let built = 0
  const order = turns.map((q, k) => ({ ...q, k })).sort((a, b) => b.hard - a.hard)
  for (const q of order) {
    if (built >= (set.street ? 6 : 8)) break
    const c = -q.side as -1 | 1
    let some = 0
    for (const o of [-15.5, -11, -6.5, 10, 14.5]) if (bay(s, q.i + o, c, 9, q.k % 2 === 0, colours[q.k % 4], q.k * 3 + some)) some++
    if (some > 1) built++
  }
  // and a few on the way out of them, on the inside
  for (const q of order.slice(0, 6)) for (const o of [13, 17.5, 22]) if (s.r() < 0.8) bay(s, q.i + o, q.side as -1 | 1, 7, false, colours[(q.k + 1) % 4], q.k + o)
}

function barriers(s: Site) {
  const { t, b, set } = s
  const { n, bend } = t
  b.lift = 0
  SIDES.forEach((c, k) => {
    const wall = t.wall[k]
    const P = (i: number, o: number, y: number) => {
      const j = t.wrap(i)
      return [t.xs[j] - t.dz[j] * c * o, t.ys[j] + y, t.zs[j] + t.dx[j] * c * o]
    }
    /** An upright strip facing the road, `out` metres behind the barrier line. */
    const face = (i: number, out: number, y: number, h: number, pic: ((a: number, b: number) => number[]) | null, a = 0, z = 1, tone = '#ffffff') => {
      const [p, q] = [P(i, wall[i] + out, y), P(i + 1, wall[t.wrap(i + 1)] + out, y)]
      const [l, r] = c < 0 ? [p, q] : [q, p]
      const u = pic ? pic(a, z) : [0, 1, 0, 1]
      const quad = [l, r, [r[0], r[1] + h, r[2]], [l[0], l[1] + h, l[2]]]
      b.quad(quad, tone, [[u[0], u[2]], [u[1], u[2]], [u[1], u[3]], [u[0], u[3]]])
    }
    const top = (i: number, out: number, deep: number, y: number, tone: string) => b.quad([P(i, wall[i] + out, y), P(i + 1, wall[t.wrap(i + 1)] + out, y), P(i + 1, wall[t.wrap(i + 1)] + out + deep, y), P(i, wall[i] + out + deep, y)], tone)
    for (let i = 0; i < n; i++) {
      const pit = t.pit.side === c && (t.wrap(i - t.pit.from + 5) < t.pit.to - t.pit.from + 10)
      const hard = !pit && [-9, -5, -1, 3].some((o) => -c * bend[t.wrap(i + o)] > 0.27)
      const slice = (len: number) => {
        // pictures run left to right as you look at them, which is backwards on one side
        const q = i % len
        return c < 0 ? [q / len, (q + 1) / len] : [1 - (q + 1) / len, 1 - q / len]
      }
      const [u0, u1] = slice(4)
      b.on('boards')
      if (hard) {
        // tyres or foam blocks, a metre deep, where people miss their braking
        const soft = Math.floor(i / 60) % 2 === 0
        face(i, 0, 0, 1.15, soft ? PIC.tyres : PIC.blocks, u0, u1)
        b.on('plaster')
        top(i, 0, 1.1, 1.15, soft ? '#2a2a2e' : '#cfccc5')
        b.on('boards')
        face(i, 1.12, 0, 1.3, PIC.concrete, u0, u1, '#e8e4dc')
      } else if (set.street || pit) {
        face(i, 0, 0, 1.1, PIC.concrete, u0, u1)
        const [a, z] = slice(3)
        const ad = Math.floor(i / 3)
        face(i, -0.03, 0.1, 0.86, (p, q) => PIC.ad(ad * (c < 0 ? 3 : 5) + k, p, q), a, z)
        b.on('plaster')
        top(i, 0, 0.34, 1.1, '#cbc6bd')
        b.on('boards')
        face(i, 0.34, -1.4, 2.5, PIC.concrete, u0, u1, '#bdb8af')
      } else {
        face(i, 0, 0.12, 0.92, PIC.rail, u0, u1)
        // sponsor boards on some of the straights
        const [a, z] = slice(3)
        const ad = Math.floor(i / 3)
        if (ad % 5 < 3 && Math.abs(bend[i]) < 0.12) face(i, -0.06, 0.12, 0.9, (p, q) => PIC.ad(ad * 3 + k * 7, p, q), a, z)
        b.on('paint').finish(0.5, 0.6)
        const p = P(i, wall[i] + 0.12, -0.8)
        b.box(p[0], p[1], p[2], 0.14, 1.9, 0.14, '#7d8087', Math.atan2(t.dz[i], t.dx[i]))
      }
      // debris fence, leaning back over the road at the top
      const tall = set.street || pit || hard || Math.abs(t.wrap(i + 40) - 40) < 40 || [-4, 0, 4].some((o) => Math.abs(bend[t.wrap(i + o)]) > 0.2 && -c * bend[t.wrap(i + o)] > 0)
      const open = c === (t.land.quay ?? -1) && t.land.sea && i / n > t.land.sea[0] + (t.land.bay ? 0 : 0.14) && i / n < t.land.sea[1]
      if (tall && !open) {
        const out = hard ? 1.3 : pit ? 0.4 : 0.3
        const j = t.wrap(i + 1)
        const [p, q] = [P(i, wall[i] + out, 1.05), P(i + 1, wall[j] + out, 1.05)]
        const [u, v] = [P(i, wall[i] + out, 3.6), P(i + 1, wall[j] + out, 3.6)]
        const [l, m] = [P(i, wall[i] + out - 0.6, 4.25), P(i + 1, wall[j] + out - 0.6, 4.25)]
        const [a, z] = [i * STEP * 0.5, (i + 1) * STEP * 0.5]
        b.on('fence').quad([p, q, v, u], '#ffffff', [[a, 0.5], [z, 0.5], [z, 1.8], [a, 1.8]]).quad([u, v, m, l], '#ffffff', [[a, 1.8], [z, 1.8], [z, 2.3], [a, 2.3]])
        b.on('paint').finish(0.45, 0.6)
        if (i % 2) b.box(p[0], p[1] - 0.4, p[2], 0.09, 3, 0.09, '#9a9da3', Math.atan2(t.dz[i], t.dx[i]))
      }
    }
  })
}

/** What stands beside the road: braking boards, corner numbers, marshals, cameras, cranes, screens. */
function furniture(s: Site, turns: ReturnType<typeof corners>) {
  const { t, b, r, line, set } = s
  const { n } = t
  const wallAt = (i: number, c: number) => t.wall[c < 0 ? 0 : 1][t.wrap(Math.round(i))]

  // grid boxes, then the chequered line
  b.on('paint').finish(0.55)
  for (let k = 0; k < 20; k++) {
    const g = frame(s, -(6 + k * 8 - 2.9) / STEP)
    const c = k % 2 ? 3 : -3
    g.box(0, 0.012, c, 0.16, 0.016, 2.8, '#e6e2d8')
    for (const o of [-1.32, 1.32]) g.box(-0.7, 0.012, c + o, 1.4, 0.016, 0.14, '#e6e2d8')
  }
  const g0 = frame(s, 0)
  for (let k = 0; k < 20; k++) for (const q of [0, 1, 2]) g0.box(q * 0.5 - 0.5, 0.012, -HALF + 0.35 + k * 0.7, 0.5, 0.016, 0.7, (k + q) % 2 ? '#e8e4da' : '#131315')

  turns.forEach((q, k) => {
    const out = -q.side
    // boards count down the metres to where you turn in, if you arrive fast enough to need them
    const arrive = line.v[t.wrap(q.from - 30)]
    if (arrive - line.v[t.wrap(q.i)] > 14)
      [150, 100, 50].forEach((m, w) => {
        if (m === 150 && arrive < 60) return
        const g = frame(s, q.from - m / STEP)
        const c = out * (HALF + KERB + 1)
        if (Math.abs(c) + 0.8 > wallAt(q.from - m / STEP, out)) {
          // no room on a street circuit: hang it on the fence
          const o = out * (wallAt(q.from - m / STEP, out) + 0.15)
          g.panel(0, o - 0.55, 0, o + 0.55, 2, 1.1, PIC.mark(w))
          return
        }
        b.finish(0.5, 0.4)
        g.box(0.06, 0, c, 0.07, 0.5, 0.07, '#8d9097')
        g.panel(0, c - 0.6, 0, c + 0.6, 0.45, 1.2, PIC.mark(w))
      })
    // the corner's number, and arrows on the outside of the sharp ones
    const g = frame(s, q.i)
    const o = out * (wallAt(q.i, out) + (set.street ? 0.2 : 1.6))
    const e = out < 0 ? 1 : -1
    g.panel(-e * 0.8, o, e * 0.8, o, set.street ? 2.1 : 1.6, 1.6, PIC.corner(k + 1))
    if (q.hard > 0.42 && !set.street)
      for (const a of [-2, 0, 2]) {
        const f = frame(s, q.i + a)
        const c = out * (wallAt(q.i + a, out) - 0.1)
        f.panel(-e * 1.1, c, e * 1.1, c, 1.3, 0.9, PIC.mark(q.side > 0 ? 6 : 5))
      }
  })

  // marshal posts all the way round, each with a light panel
  const posts = Math.round(t.length / 118)
  for (let k = 0; k < posts; k++) {
    const i = Math.round(((k + 0.5) * n) / posts)
    const c = (t.bend[i] > 0.05 ? -1 : t.bend[i] < -0.05 ? 1 : k % 2 ? 1 : -1) as -1 | 1
    const w = wallAt(i, c)
    const g = frame(s, i)
    const [px, pz] = g.at(0, c * (w + 0.5))
    s.panels.push({ x: px, y: g.y + 2.6, z: pz, yaw: g.yaw, s: 1 })
    b.finish(0.5, 0.5)
    g.box(0.12, 0, c * (w + 0.5), 0.1, 2.5, 0.1, '#6d7078')
    g.box(0.12, 2.5, c * (w + 0.5), 0.14, 1.15, 1.5, '#101114')
    const [x, z] = g.at(0, c * (w + 2.6))
    if (!room(s, x, z, 0.6)) continue
    const f = frame(s, i, s.land.at(x, z))
    b.finish(0.6)
    f.box(0, -1.5, c * (w + 2.6), 2.3, 1.7, 1.9, '#b9b6b0')
    f.box(0, 0.2, c * (w + 1.7), 2.3, 1, 0.08, '#e2632a')
    for (const [a, o] of [[-1.1, 1.75], [1.1, 1.75], [-1.1, 3.5], [1.1, 3.5]]) f.box(a, 0.2, c * (w + o), 0.07, 2.4, 0.07, '#8d9097')
    f.box(0, 2.6, c * (w + 2.6), 2.6, 0.1, 2.2, '#e2632a')
    for (const a of [-0.6, 0.5]) {
      const [u, v] = f.at(a, c * (w + 2.5))
      s.people.push({ x: u, y: f.y + 0.2, z: v, yaw: -g.yaw + (c * Math.PI) / 2 + (r() - 0.5), s: 1, tone: '#e2632a' })
    }
    s.taken.push([x, z, 1.6])
  }

  // cameras on tall legs, cranes ready to lift a car away, and screens for the stands
  let screens = 0
  turns.forEach((q, k) => {
    const out = -q.side as -1 | 1
    const tower = frame(s, q.i + 5)
    const w = wallAt(q.i + 5, out)
    const [x, z] = tower.at(0, out * (w + 4))
    if (room(s, x, z, 1.4) && k % 2 === 0) {
      const g = frame(s, q.i + 5, s.land.at(x, z))
      b.finish(0.45, 0.5)
      for (const [a, o] of [[-0.9, 3.1], [0.9, 3.1], [-0.9, 4.9], [0.9, 4.9]]) g.box(a, -1, out * (w + o), 0.12, 7.4, 0.12, '#c9ccd1')
      for (let y = 1; y < 6; y += 1.5) for (const o of [3.1, 4.9]) g.box(0, y, out * (w + o), 1.9, 0.06, 0.06, '#9a9da3')
      g.box(0, 6.3, out * (w + 4), 2.2, 0.14, 2.2, '#3a3d45')
      g.box(0, 7.3, out * (w + 3), 2.2, 0.05, 0.05, '#c9ccd1')
      b.finish(0.4, 0.3)
      g.box(0, 7.3, out * (w + 3.4), 0.35, 0.35, 0.95, '#17181c')
      g.box(0, 6.5, out * (w + 3.6), 0.1, 0.8, 0.1, '#17181c')
      const [u, v] = g.at(0, out * (w + 4.3))
      s.people.push({ x: u, y: g.y + 6.44, z: v, yaw: -g.yaw + (out * Math.PI) / 2, s: 1, tone: '#25304a' })
      s.taken.push([x, z, 2])
    }
    const lot = frame(s, q.i - 3)
    const w2 = wallAt(q.i - 3, out)
    const [cx, cz] = lot.at(0, out * (w2 + 6))
    if (k % 2 && !set.street && room(s, cx, cz, 3)) {
      const g = frame(s, q.i - 3, s.land.at(cx, cz))
      const o = out * (w2 + 6)
      b.finish(0.45, 0.1)
      g.box(0, 0.7, o, 4.6, 1.1, 2.1, '#e8b51c')
      g.box(-1.3, 1.8, o, 1.5, 1.4, 1.3, '#17181c')
      g.add(new THREE.BoxGeometry(6.4, 0.42, 0.42), '#e8b51c', 0.8, 3.3, o, place(0, 0, 0, 0, 0, 0.42))
      g.box(3.6, 3.2, o, 0.05, 1.5, 0.05, '#2b2d34')
      b.finish(0.9)
      for (const a of [-1.6, 1.6]) for (const e of [-1, 1]) g.add(new THREE.CylinderGeometry(0.62, 0.62, 0.5, 12).rotateX(Math.PI / 2), '#141416', a, 0.62, o + e)
      s.taken.push([cx, cz, 4])
    }
    if (screens < 3 && q.hard > 0.3) {
      // facing the stand on the far side of the corner
      const c = q.side
      const g0 = frame(s, q.i + 9)
      const w3 = wallAt(q.i + 9, c)
      const [sx, sz] = g0.at(0, c * (w3 + 6))
      if (room(s, sx, sz, 3)) {
        const base = s.land.at(sx, sz)
        const g = frame(s, q.i + 9, base)
        b.finish(0.5, 0.4)
        for (const a of [-3.6, 3.6]) g.box(a, -1, c * (w3 + 6.4), 0.35, 4.6, 0.35, '#3a3d45')
        g.box(0, 3.4, c * (w3 + 6.25), 9.4, 5.5, 0.4, '#0d0e11')
        const [x2, z2] = g.at(0, c * (w3 + 6))
        s.screens.push({ x: x2, y: base + 6.15, z: z2, yaw: -g.yaw + (c > 0 ? Math.PI : 0), s: 1 })
        s.taken.push([sx, sz, 5])
        screens++
      }
    }
  })
}

/** Footbridges, and one arch shaped like half a tyre. */
function bridges(s: Site) {
  const { t, b, set } = s
  const { n } = t
  let built = 0
  for (let i = Math.round(n * 0.1); i < n * 0.94 && built < 3; i += 5) {
    if ([-6, -3, 0, 3, 6].some((k) => Math.abs(t.bend[t.wrap(i + k)]) > 0.09)) continue
    if (t.land.sea && i / n > t.land.sea[0] - 0.02 && i / n < t.land.sea[0] + 0.16) continue
    const g = frame(s, i)
    const [l, r] = [-t.wall[0][i] - 1.8, t.wall[1][i] + 1.8]
    if (![l - 0.5, r + 0.5].every((c) => room(s, ...g.at(0, c), 0.4) && s.land.at(...g.at(0, c)) < g.y + 4)) continue
    const mid = (l + r) / 2
    if (built === 1 && !set.street) {
      // drive through the tyre
      const R = (r - l) / 2
      const ring = (r1: number, r2: number, w: number, tone: string) => {
        const a = new THREE.Shape()
        a.absarc(0, 0, r1, 0, Math.PI, false)
        a.absarc(0, 0, r2, Math.PI, 0, true)
        g.add(new THREE.ExtrudeGeometry(a, { depth: w, bevelEnabled: false, curveSegments: 40 }).translate(0, 0, -w / 2).rotateY(Math.PI / 2), tone, 0, -1.4, mid, place(0, 0, 0, 0, 0, 0, 1, 0.78, 1))
      }
      b.on('paint').finish(0.8)
      ring(R + 1.6, R - 0.4, 3.2, '#17171a')
      b.finish(0.5)
      ring(R + 1.15, R + 0.75, 3.26, '#e8b51c')
      for (const [a, k] of [[-1.66, 1], [1.66, -1]] as const) g.panel(a, mid - k * 5, a, mid + k * 5, R * 0.78 - 2, 1.15, PIC.ad(3))
    } else {
      b.on('plaster')
      for (const c of [l, r]) g.box(0, -5, c, 2.8, 11.2, 1.6, '#d3cec5')
      g.box(0, 6.1, mid, 3.2, 0.45, r - l + 3, '#d3cec5')
      b.on('paint').finish(0.4, 0.5)
      g.box(0, 9.2, mid, 3.4, 0.14, r - l + 3, '#e9e6e0')
      for (let c = l; c <= r + 0.1; c += (r - l) / 10) for (const e of [-1.5, 1.5]) g.box(e, 6.5, c, 0.09, 2.7, 0.09, '#8d9097')
      for (const [a, k] of [[-1.72, 1], [1.72, -1]] as const) {
        g.panel(a, mid - k * 8, a, mid + k * 8, 6.25, 2, PIC.ad(built * 5 + (k > 0 ? 2 : 9)))
        g.crowd(a * 0.6, mid - k * 9, a * 0.6, mid + k * 9, 6.5, built)
      }
    }
    for (const c of [l, r]) s.taken.push([...g.at(0, c), 2.5])
    built++
    i += Math.round(n * 0.2)
  }
}

