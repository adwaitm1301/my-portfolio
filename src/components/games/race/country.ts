import * as THREE from 'three'
import { Blocks } from '../shared/kit'
import { path, place, slab } from '../shared/models'
import { frame, open, room, type Site, type Spot } from './dress'
import { PIC } from './sheet'
import { SIDES } from './track'

const PAINTS = ['#e8e8ea', '#b9bcc2', '#3a3d44', '#1d1f24', '#8c1f1a', '#27456f', '#5c6670', '#d8d2c4', '#e8e8ea', '#6e7a5c']
const TEAMS = ['#c4261c', '#f2c51d', '#1c4f8f', '#1f7a4d', '#e2632a', '#f0ece2']

export interface Weekend {
  cars: Spot[]
  vans: Spot[]
  tents: Spot[]
  camps: Spot[]
  flags: Spot[]
}

/** What fills the fields around a race: car parks, a campsite, a village of tents, flags along the straight. */
export function weekend(s: Site): Weekend {
  const { t, land, r } = s
  const out: Weekend = { cars: [], vans: [], tents: [], camps: [], flags: [] }
  const pick = <T>(l: T[]) => l[Math.floor(r() * l.length)]
  const put = (list: Spot[], x: number, z: number, yaw: number, tone: string, size = 1) => {
    if (land.past(x, z) > 4 && !land.wet(x, z)) list.push({ x, y: land.at(x, z), z, yaw, s: size, tone })
  }
  /** Somewhere open, close to a point beside the lap, with axes of its own. */
  const site = (f: number, off: number, need: number) => {
    const p = t.spot(f * t.n, 0)
    const c = t.pit.side || 1
    const [x, z] = [p.x - Math.sin(p.a) * off * -c, p.z + Math.cos(p.a) * off * -c]
    const at = open(s, x / t.size, z / t.size, need, 8)
    if (!at) return null
    const yaw = p.a + (r() - 0.5) * 0.5
    const [cx, sx] = [Math.cos(yaw), Math.sin(yaw)]
    return { yaw, at: (a: number, b: number): [number, number] => [at[0] + a * cx - b * sx, at[1] + a * sx + b * cx] }
  }

  for (const [f, off] of [[0.02, 90], [0.3, 80], [0.62, 80]]) {
    const lot = site(f, off, 34)
    if (!lot) continue
    // pairs of rows, nose to nose, with room to drive between them
    for (let row = -2; row <= 2; row++)
      for (const e of [-1, 1])
        for (let k = -11; k <= 11; k++) {
          if (r() < 0.13) continue
          const [x, z] = lot.at(k * 2.7 + (r() - 0.5) * 0.3, row * 11.4 + e * 2.5 + (r() - 0.5) * 0.5)
          put(out.cars, x, z, -(lot.yaw + (Math.PI / 2) * (r() < 0.5 ? 1 : -1)), pick(PAINTS), 0.94 + r() * 0.12)
        }
  }

  const village = site(0.97, 62, 24)
  if (village) {
    for (let k = -3; k <= 3; k++)
      for (const e of [-1, 1]) {
        const [x, z] = village.at(k * 7, e * 7.5)
        put(out.tents, x, z, -village.yaw, pick(TEAMS))
        const [fx, fz] = village.at(k * 7 + 3.5, e * 4)
        put(out.flags, fx, fz, -village.yaw, pick(TEAMS))
      }
  }

  const camp = site(0.45, 85, 32)
  if (camp)
    for (let a = -26; a <= 26; a += 6.5)
      for (let b = -22; b <= 22; b += 7.4) {
        const [x, z] = camp.at(a + (r() - 0.5) * 2, b + (r() - 0.5) * 2)
        if (r() < 0.28) put(out.vans, x, z, -(camp.yaw + (r() - 0.5) * 0.6 + (r() < 0.5 ? Math.PI : 0)), pick(TEAMS))
        else if (r() < 0.86) put(out.camps, x, z, r() * 6, pick(['#c94f2e', '#2f6d8c', '#d9a531', '#4f7a43', '#7a4a86', '#b8bcc0']), 0.8 + r() * 0.5)
        if (r() < 0.3) put(out.cars, x + 3, z + 2, r() * 6, pick(PAINTS))
      }

  // tall flags behind the barriers of the start, taking turns with their colours
  SIDES.forEach((c, k) => {
    for (let i = -34; i < 22; i += 3) {
      const g = frame(s, i)
      const o = c * (t.wall[k][t.wrap(i)] + 1.7)
      const [x, z] = g.at(0, o)
      if (c === t.pit.side || land.past(x, z) < 0.5) continue
      out.flags.push({ x, y: g.y, z, yaw: -g.yaw, s: 1, tone: TEAMS[(((i + 34) / 3) | 0) % TEAMS.length] })
    }
  })
  return out
}

/** Fans who came without a seat, on their feet on the banks round the corners. */
export function banks(s: Site, turns: { i: number; side: -1 | 1 }[]) {
  const { t, land, r } = s
  for (const q of turns) {
    const c = -q.side
    const e = c < 0 ? 1 : -1
    for (let o = -15; o <= 17; o += 2.4) {
      const i = q.i + o
      const w = land.rim[c < 0 ? 0 : 1][t.wrap(Math.round(i))]
      for (let d = 7, k = 0; d < 21; d += 1.7, k++) {
        if (r() < 0.4) continue
        const a = (r() - 0.5) * 4
        const [x, z] = frame(s, i).at(a, c * (w + d))
        if (!room(s, x, z, 2.2)) continue
        const l = 1.4 + r() * 2.6
        frame(s, i, land.at(x, z) - 0.08).crowd(a - e * l, c * (w + d), a + e * l, c * (w + d), 0, k, 1.62)
      }
    }
  }
}

/** A row of adverts painted on the grass or tarmac where cars run wide, for the television cameras. */
export function painted(s: Site, turns: { i: number; side: -1 | 1; hard: number }[]) {
  const { t, b } = s
  b.lift = 0
  turns.forEach((q, n) => {
    if (q.hard < 0.3) return
    const c = -q.side
    const wall = t.wall[c < 0 ? 0 : 1]
    const [first, long, deep] = [Math.round(q.i - 9), 7, 3.1]
    const near = 11.6
    for (let k = 0; k <= long; k++) if (wall[t.wrap(first + k)] < near + deep + 1.2 || t.trap[c < 0 ? 0 : 1][t.wrap(first + k)] < near + deep) return
    const P = (i: number, o: number) => {
      const j = t.wrap(i)
      return [t.xs[j] - t.dz[j] * c * o, t.ys[j] + 0.035, t.zs[j] + t.dx[j] * c * o]
    }
    b.on('boards')
    for (let k = 0; k < long; k++) {
      // read from the road, so it runs backwards on one side
      const [u, v] = c < 0 ? [k / long, (k + 1) / long] : [1 - k / long, 1 - (k + 1) / long]
      const pic = PIC.ad(n * 5 + 2, Math.min(u, v), Math.max(u, v))
      const [x, y] = u < v ? [pic[0], pic[1]] : [pic[1], pic[0]]
      const quad = [P(first + k, near), P(first + k + 1, near), P(first + k + 1, near + deep), P(first + k, near + deep)]
      b.quad(c < 0 ? quad : [quad[1], quad[0], quad[3], quad[2]], '#e9e6df', c < 0 ? [[x, pic[2]], [y, pic[2]], [y, pic[3]], [x, pic[3]]] : [[y, pic[2]], [x, pic[2]], [x, pic[3]], [y, pic[3]]])
    }
  })
  b.on('paint')
}

/** Barns with a silo, set in the middle of their fields. */
export function farms(s: Site, many: number) {
  const { b, land, r } = s
  for (let k = 0; k < many; k++) {
    const at = open(s, (r() - 0.5) * 2, (r() - 0.5) * 2, 17, 6)
    if (!at) continue
    const [x, z] = at
    b.lift = land.at(x, z)
    const roof = (px: number, pz: number, w: number, d: number, h: number, wall: string, tone: string) => {
      b.on('plaster').box(px, -3, pz, w, h + 3, d, wall)
      const e = d / 2 + 0.5
      const g = (d / 2) * 0.62
      for (const f of [-1, 1]) b.quad([[px - (f * (w + 1)) / 2, h - 0.25, pz + f * e], [px + (f * (w + 1)) / 2, h - 0.25, pz + f * e], [px + (f * (w + 1)) / 2, h + g, pz], [px - (f * (w + 1)) / 2, h + g, pz]], tone)
      for (const f of [-1, 1]) b.quad([[px + (f * w) / 2, h, pz + (f * d) / 2], [px + (f * w) / 2, h, pz - (f * d) / 2], [px + (f * w) / 2, h + g, pz], [px + (f * w) / 2, h + g, pz]], wall)
    }
    roof(x - 6, z, 15, 9, 4.2, '#8f3a2c', '#6d6a66')
    roof(x + 8, z + 5, 9, 7, 3.4, '#e6dccb', '#a8573a')
    b.on('paint').finish(0.35, 0.6).add(new THREE.CylinderGeometry(1.8, 1.8, 8, 14), '#b9bec4', place(x + 6, 4, z - 6)).add(new THREE.SphereGeometry(1.8, 14, 5, 0, 6.3, 0, 1.6), '#9ea4ab', place(x + 6, 8, z - 6))
  }
  b.lift = 0
}

/** A family car, parked. Its paint takes a tint. */
export function parkedCar() {
  const b = new Blocks().finish(0.28, 0.2)
  b.box(0, 0.3, 0, 4.2, 0.56, 1.72, '#ffffff')
  const [y1, y2] = [0.86, 1.42]
  const [l, q] = [[[-1.85, 0.84], [0.95, 0.84]], [[-1.45, 0.66], [0.25, 0.66]]]
  b.finish(0.08, 0.1, -1)
  for (const s of [-1, 1]) {
    const side = [[l[0][0], y1, s * l[0][1]], [l[1][0], y1, s * l[1][1]], [q[1][0], y2, s * q[1][1]], [q[0][0], y2, s * q[0][1]]]
    b.quad(s > 0 ? side : [side[1], side[0], side[3], side[2]], '#11161c')
  }
  b.quad([[l[1][0], y1, 0.84], [l[1][0], y1, -0.84], [q[1][0], y2, -0.66], [q[1][0], y2, 0.66]], '#141a21')
  b.quad([[l[0][0], y1, -0.84], [l[0][0], y1, 0.84], [q[0][0], y2, 0.66], [q[0][0], y2, -0.66]], '#141a21')
  b.finish(0.28, 0.2).box(-0.6, y2, 0, 1.75, 0.05, 1.34, '#ffffff')
  b.finish(0.9, 0, -1)
  for (const x of [-1.3, 1.3]) b.box(x, 0, 0, 0.62, 0.6, 1.76, '#121214')
  return b
}

export function camper() {
  const b = new Blocks().finish(0.35)
  b.finish(0.35, 0, -1).box(-0.5, 0.5, 0, 5, 2.3, 2.15, '#efece4').box(2.4, 0.5, 0, 1.5, 1.25, 2.05, '#efece4').box(1.6, 2.1, 0, 2, 0.75, 2.1, '#efece4')
  b.finish(0.35).box(-0.5, 1.15, 0, 5.02, 0.22, 2.18, '#ffffff')
  b.finish(0.08, 0.1, -1).box(-1.2, 1.7, 0, 1.6, 0.55, 2.19, '#141a21').box(2.75, 1.75, 0, 0.7, 0.55, 1.9, '#141a21')
  b.finish(0.9, 0, -1)
  for (const x of [-1.9, 2.1]) b.box(x, 0, 0, 0.7, 0.68, 2.1, '#121214')
  // an awning on the side with the door
  b.finish(0.8).quad([[-2.4, 1.9, 3.4], [0.8, 1.9, 3.4], [0.8, 2.5, 1.1], [-2.4, 2.5, 1.1]], '#ffffff')
  return b
}

export function marquee() {
  const b = new Blocks().finish(0.8, 0, -1)
  for (const x of [-2.4, 2.4]) for (const z of [-2.4, 2.4]) b.box(x, 0, z, 0.1, 2.3, 0.1, '#c9ccd1')
  b.box(0, 0, -2.38, 4.7, 2.3, 0.06, '#f3f0ea').box(0, 0, 1.7, 4.4, 1.05, 0.6, '#f3f0ea')
  b.finish(0.8)
  const [y, top] = [2.3, 4.3]
  const p = [[-2.65, 2.65], [2.65, 2.65], [2.65, -2.65], [-2.65, -2.65]]
  p.forEach(([x, z], k) => {
    const [u, w] = p[(k + 1) % 4]
    b.quad([[x, y, z], [u, y, w], [0, top, 0], [0, top, 0]], k % 2 ? '#ffffff' : '#e4e4e4')
    b.quad([[x, y - 0.35, z], [u, y - 0.35, w], [u, y, w], [x, y, z]], '#ffffff')
  })
  return b
}

export function campTent() {
  const b = new Blocks().finish(0.85)
  b.add(new THREE.SphereGeometry(1.35, 8, 4, 0, 6.3, 0, 1.6), '#ffffff', place(0, 0, 0, 0, 0, 0, 1.15, 0.86, 1))
  b.finish(0.9, 0, -1).add(new THREE.CircleGeometry(0.62, 8, 0, Math.PI), '#1b1c20', place(1.36, 0.02, 0, 0, Math.PI / 2, 0))
  return b
}

/** A tall narrow flag on a bent pole. */
export function feather() {
  const b = new Blocks().finish(0.4, 0.5, -1)
  b.add(new THREE.CylinderGeometry(0.025, 0.045, 5.2, 5), '#c9ccd1', place(0, 2.6, 0))
  b.finish(0.8)
  const edge = [[0.9, 0.75], [1.9, 0.95], [3.2, 1], [4.4, 0.85], [5.1, 0.3]]
  for (let k = 0; k + 1 < edge.length; k++) {
    const [[y, w], [v, q]] = [edge[k], edge[k + 1]]
    const sway = [0.05 * k, 0.05 * (k + 1)]
    for (const s of [-1, 1]) {
      const p = [[0.03, y, s * 0.012], [w, y, sway[0] + s * 0.012], [q, v, sway[1] + s * 0.012], [0.03, v, s * 0.012]]
      b.quad(s > 0 ? p : [p[1], p[0], p[3], p[2]], k % 2 ? '#ffffff' : '#ececec')
    }
  }
  return b
}

/** A hot-air balloon in two colours, with its basket. */
export function balloon(a: string, c: string) {
  const b = new Blocks().finish(0.7)
  const side = [[0, 9.6], [2.6, 9.2], [4.9, 7.4], [5.7, 4.6], [5, 1.6], [3.2, -1.4], [1.5, -3.6], [1.1, -4.3]].map(([x, y]) => new THREE.Vector2(x, y))
  for (let k = 0; k < 12; k++) b.add(new THREE.LatheGeometry(side, 2, (k * Math.PI) / 6, Math.PI / 6), k % 2 ? a : c)
  b.finish(0.9).box(0, -8.2, 0, 1.5, 1.2, 1.5, '#7a5636')
  b.finish(0.5, 0.4)
  for (const x of [-0.65, 0.65]) for (const z of [-0.65, 0.65]) b.add(new THREE.CylinderGeometry(0.03, 0.03, 3, 4), '#3a3d45', place(x * 1.15, -5.6, z * 1.15, z * -0.12, 0, x * 0.12))
  return b
}

/** An airship with its name down both sides. */
export function airship() {
  const b = new Blocks().finish(0.35, 0.15)
  const [L, R] = [17, 4.6]
  b.add(new THREE.SphereGeometry(1, 28, 18), '#e9e6e0', place(0, 0, 0, 0, 0, 0, L, R, R))
  for (const a of [0, 1, 2, 3]) b.add(slab(path([[-16.4, 0], [-10.5, 0], [-13, 5.6], [-17, 6]]), 0.25, 0), '#c4261c', place(0, 0, 0, (a * Math.PI) / 2 + Math.PI / 4))
  b.finish(0.3, 0.2).add(new THREE.CapsuleGeometry(0.95, 3.2, 4, 10).rotateZ(Math.PI / 2), '#26282e', place(2, -R - 0.5, 0))
  // the advert, wrapped round the hull
  const pic = PIC.ad(0)
  b.on('boards')
  const at = (x: number, v: number, e: number) => {
    const r = R * Math.sqrt(1 - (x / L) ** 2) + 0.05
    return [x, Math.sin(v) * r, Math.cos(v) * r * e]
  }
  for (const e of [-1, 1])
    for (let k = 0; k < 12; k++)
      for (let q = 0; q < 3; q++) {
        const [x, w] = [-10 + (k * 20) / 12, -10 + ((k + 1) * 20) / 12]
        const [v, y] = [-0.28 + q * 0.2, -0.28 + (q + 1) * 0.2]
        const u = (f: number) => pic[0] + ((e > 0 ? f + 10 : 10 - f) / 20) * (pic[1] - pic[0])
        const h = (f: number) => pic[2] + ((f + 0.28) / 0.6) * (pic[3] - pic[2])
        const quad = [[...at(x, v, e), u(x), h(v)], [...at(w, v, e), u(w), h(v)], [...at(w, y, e), u(w), h(y)], [...at(x, y, e), u(x), h(y)]]
        const o = e > 0 ? quad : [quad[1], quad[0], quad[3], quad[2]]
        b.quad(o.map((p) => p.slice(0, 3)), '#ffffff', o.map((p) => p.slice(3)))
      }
  return b
}
