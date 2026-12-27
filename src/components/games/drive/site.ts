import * as THREE from 'three'
import { house, type House } from '../shared/house'
import { Blocks } from '../shared/kit'
import { place } from '../shared/models'
import { rng, type Rand } from '../shared/rand'
import type { Act } from './acts'
import type { P } from './city'
import { lift, post, solid, type Area } from './land'
import { beneath, footing } from './network'
import { SLOGANS, type Cell, type Signs } from './signs'
import { PAINT, THINGS, type Kind, type Lists } from './things'

/* What a district is built with. Things go into three piles by how far away they still matter:
   `b` can be seen from anywhere, `t` from a few hundred metres, and `s` only from close by. */

export type Floor = 'grass' | 'paving' | 'asphalt' | 'sand' | 'plaster'
/** What all the districts add to between them. */
export interface Stock {
  lists: Lists
  signs: Signs
  folk: { x: number; z: number; a: number; act: Act; body: number; high: number; up: number }[]
  /** Buildings with shops, which get washing, awnings and neon. */
  shops: House[]
  /** Overhead cables, as pairs of points. */
  wires: number[]
  /** Every lawn, yard and pavement, for the map. */
  floors: { kind: Floor; p: P[] }[]
  /** Ponds and pools. */
  water: { p: P[]; y: number }[]
  /** Wheels and roundabouts. */
  turning: Turning[]
  /** Little trains that go round and round. */
  running: Running[]
}
export interface Running {
  /** The front one first, each modelled facing +x with its wheels at 0. */
  cars: Blocks[]
  /** A closed line, about a metre from point to point. */
  path: { x: number; y: number; z: number }[]
  /** Which way is up for whoever is riding, if it is not simply up. */
  up?: THREE.Vector3[]
  /** Metres from one car to the next. */
  gap: number
  /** Metres a second, which may depend on where along the line the front is. */
  pace: (i: number) => number
}
export interface Turning {
  /** Modelled round its own middle, facing +x. */
  b: Blocks
  x: number
  y: number
  z: number
  a: number
  /** Turns a minute. */
  rate: number
  /** Lying down, like a roundabout. */
  flat?: boolean
  /** Swings this far each way instead of going round. */
  swing?: number
  /** Cabins on the rim that stay upright. */
  hung?: { b: Blocks; n: number; r: number }
}

/** Somewhere, and which way it looks. `f` is metres ahead of it and `l` metres to its right. */
export class Here {
  readonly c: number
  readonly n: number
  constructor(readonly x: number, readonly z: number, readonly a = 0, readonly y = 0) {
    this.c = Math.cos(a)
    this.n = Math.sin(a)
  }
  at(f: number, l: number): P {
    return { x: this.x + f * this.c - l * this.n, z: this.z + f * this.n + l * this.c }
  }
  /** Another place, measured from this one. */
  from(f: number, l: number, turn = 0) {
    const p = this.at(f, l)
    return new Here(p.x, p.z, this.a + turn, this.y)
  }
  box(b: Blocks, f: number, l: number, y: number, w: number, h: number, d: number, color: string, turn = 0) {
    const p = this.at(f, l)
    b.box(p.x, this.y + y, p.z, w, h, d, color, this.a + turn)
    return this
  }
  add(b: Blocks, g: THREE.BufferGeometry, color: string, f: number, l: number, y: number, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1, bend?: (v: THREE.Vector3) => void) {
    const p = this.at(f, l)
    b.add(g, color, place(p.x, this.y + y, p.z, 0, -this.a).multiply(place(0, 0, 0, rx, ry, rz, sx, sy, sz)), bend)
    return this
  }
  /** A flat face looking forward. */
  panel(b: Blocks, f: number, l: number, y: number, w: number, h: number, color: string) {
    const [p, q] = [this.at(f, l + w / 2), this.at(f, l - w / 2)]
    const [y1, y2] = [this.y + y, this.y + y + h]
    b.quad([[p.x, y1, p.z], [q.x, y1, q.z], [q.x, y2, q.z], [p.x, y2, p.z]], color)
    return this
  }
  /** Something nobody can walk or drive through. */
  block(f: number, l: number, w: number, d: number, h = 3) {
    solid({ ...this.at(f, l), w, d, h, a: this.a })
    return this
  }
}

export type Side = 'n' | 's' | 'e' | 'w'
/** The way each side of a plot looks out. */
export const OUT: Record<Side, number> = { n: -Math.PI / 2, s: Math.PI / 2, e: 0, w: Math.PI }
export const shrink = (p: Area, by: number, bz = by): Area => ({ x1: p.x1 + by, x2: p.x2 - by, z1: p.z1 + bz, z2: p.z2 - bz })
export const rect = (p: Area): P[] => [{ x: p.x1, z: p.z2 }, { x: p.x2, z: p.z2 }, { x: p.x2, z: p.z1 }, { x: p.x1, z: p.z1 }]
const FOLK = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9]

const TALL = new Set<Kind>(['tree', 'rain', 'palm', 'twin', 'lamp', 'mast'])

export class Site {
  readonly b = new Blocks()
  readonly t = new Blocks()
  readonly s = new Blocks()
  readonly r: Rand
  /** Ways in, which nothing on the pavement may block. */
  readonly ways: (P & { r: number })[] = []

  constructor(readonly stock: Stock, seed: number) {
    this.r = rng(seed)
  }

  pick<T>(l: readonly T[]): T {
    return l[Math.floor(this.r() * l.length)]
  }
  between(a: number, b: number) {
    return a + this.r() * (b - a)
  }

  /** One of the things there are many of, facing `a`. */
  put(kind: Kind, x: number, z: number, a = this.r() * 6.3, o: { s?: number; y?: number; tone?: string; tall?: number; soft?: boolean } = {}) {
    // nothing tall grows up through the metro
    if (TALL.has(kind) && beneath(x, z, 8)) return
    if (footing(x, z)) return
    const { lists } = this.stock
    let list = lists.get(kind)
    if (!list) lists.set(kind, (list = []))
    const { s = 1, y = lift(x, z) + 0.1, tall } = o
    const own = kind === 'car' || kind === 'hatch' || kind === 'scooter' || kind === 'bike'
    list.push({ x, z, yaw: -a, s, y, tall, tone: o.tone ?? (own ? this.pick(PAINT) : undefined) })
    const { r, size } = THINGS[kind]
    if (o.soft) return
    if (r) post(x, z, r * s)
    if (size) solid({ x, z, w: size[0] * s, d: size[1] * s, h: 1.6, a })
  }

  /** Somebody who stays around here. `high` is the seat they sit on, `up` the floor they stand on. */
  stay(x: number, z: number, a: number, act: Act, body = this.pick(FOLK), high = act === 'sit' ? 0.45 : 0, up = 0) {
    this.stock.folk.push({ x, z, a, act, body, high, up })
  }
  /** People with nowhere in particular to be. */
  mill(p: Area, n: number, acts: readonly Act[] = ['stand', 'text', 'call', 'stand', 'sip']) {
    for (let i = 0; i < n; i++) {
      const [x, z] = [this.between(p.x1, p.x2), this.between(p.z1, p.z2)]
      if (this.r() < 0.3) this.chat(x, z, 2 + Math.floor(this.r() * 2))
      else this.stay(x, z, this.r() * 6.3, this.pick(acts))
    }
  }
  /** Somebody having their picture taken in front of whatever is behind them. */
  snap(x: number, z: number, a: number) {
    this.stay(x, z, a, 'pose')
    if (this.r() < 0.6) this.stay(x - Math.sin(a) * 0.62, z + Math.cos(a) * 0.62, a, 'pose')
    this.stay(x + Math.cos(a) * 2.7, z + Math.sin(a) * 2.7, a + Math.PI, 'photo', this.r() < 0.5 ? 6 : 7)
  }
  /** The same thing every so many metres along a line. */
  row(kind: Kind, x1: number, z1: number, x2: number, z2: number, step: number, a?: number, o: Parameters<Site['put']>[4] = {}) {
    const n = Math.max(1, Math.round(Math.hypot(x2 - x1, z2 - z1) / step))
    for (let i = 0; i <= n; i++) this.put(kind, x1 + ((x2 - x1) * i) / n, z1 + ((z2 - z1) * i) / n, a, { s: o.s ?? (a === undefined ? this.between(0.85, 1.15) : 1), ...o })
  }
  /** Friends in a ring, talking. */
  chat(x: number, z: number, n = 3) {
    const turn = this.r() * 6
    for (let i = 0; i < n; i++) {
      const a = turn + (i / n) * Math.PI * 2
      this.stay(x + Math.cos(a) * 0.65, z + Math.sin(a) * 0.65, a + Math.PI, i ? 'listen' : 'talk')
    }
  }

  /** A board facing `a`. With a `back` it can stand on its own. */
  sign(lines: string[], x: number, y: number, z: number, a: number, w: number, h: number, paper = '#1c6b47', ink = '#ffffff', b = this.t, back = 0) {
    const cell = this.stock.signs.board(lines, w, h, paper, ink)
    if (back) b.on('paint').finish(0.6, 0.2).box(x - Math.cos(a) * (back / 2 + 0.02), y - h / 2, z - Math.sin(a) * (back / 2 + 0.02), back, h, w, '#4a4d54', a)
    this.stock.signs.hang(b, cell, x, y, z, a, w, h)
  }
  picture(cell: Cell, x: number, y: number, z: number, a: number, w: number, h: number, b = this.t) {
    this.stock.signs.hang(b, cell, x, y, z, a, w, h)
  }

  /* ---------- buildings ---------- */

  house(x: number, z: number, w: number, d: number, h: number, kind = 'block', shops = false) {
    const it: House = { x, z, w, d, h, kind, tone: Math.floor(this.r() * 30) }
    house(this.b, it, this.r, shops, this.t)
    solid(it)
    if (shops) this.stock.shops.push(it)
    return it
  }

  /** A block of flats for the middle classes: a porch, a name over it, scooters, a guard and money plants. */
  society(x: number, z: number, w: number, d: number, h: number, tone = Math.floor(this.r() * 30), name = '', a?: number) {
    const it: House = { x, z, w, d, h, kind: 'block', tone }
    house(this.b, it, this.r, false, this.t)
    solid(it)
    const { t, s } = this
    // it faces whichever side its name is on
    const at = new Here(x, z, a ?? Math.PI / 2)
    const out = Math.abs(at.c) > 0.5 ? w / 2 : d / 2
    const wide = Math.abs(at.c) > 0.5 ? d : w
    at.box(t.on('plaster'), out + 1.1, 0, 2.9, 2.4, 0.3, 4.2, '#efe6d8')
    for (const l of [-1.8, 1.8]) at.box(t, out + 2, l, 0, 0.3, 2.9, 0.3, '#efe6d8')
    at.panel(t.on('paint').finish(0.5, 0, 0.7), out + 0.03, 0, 0.1, 2.2, 2.5, '#d9a45a')
    if (name) {
      const p = at.at(out + 2.33, 0)
      this.sign([name], p.x, 3.05, p.z, at.a, 3.6, 0.5, '#5a3a25', '#ffe9c0')
    }
    // window grilles full of plants
    for (let y = 3.4; y < h - 2; y += 3.2)
      for (let l = -wide / 2 + 2; l < wide / 2 - 1; l += 3.2) {
        if (this.r() < 0.45) continue
        at.box(t.on('paint').finish(0.5, 0.4), out + 0.35, l, y, 0.7, 0.06, 1.7, '#e9e4da').box(t, out + 0.69, l, y, 0.04, 1.1, 1.7, '#cfd3d6')
        if (this.r() < 0.6) at.box(t.finish(0.9), out + 0.35, l, y + 0.06, 0.4, 0.4, 1.2, this.pick(['#4b8a3f', '#5f9a48', '#c2477a', '#3f7a3a']))
        else at.box(t.finish(0.8), out + 0.72, l, y - 0.2, 0.03, 0.8, 1, this.pick(['#c43b2f', '#efe7d6', '#2c5c8f', '#e0932f', '#8a3a72']))
      }
    s.on('paint').finish(0.8)
    for (const l of [-2.6, 2.6]) at.box(s, out + 0.6, l, 0, 0.5, 0.5, 0.5, '#b25f3a').box(s, out + 0.6, l, 0.5, 0.45, 0.6, 0.45, '#4b8a3f')
    return it
  }

  /** Walls all round an outline that runs east along its south side first, with windows on them. */
  prism(p: P[], y1: number, y2: number, skin: 'faceA' | 'faceB' | 'glass', tone: string, roof = '#8d8279') {
    const rows = Math.max(1, Math.round((y2 - y1) / 3.2)) / 4
    p.forEach((a, i) => {
      const c = p[(i + 1) % p.length]
      const cols = Math.max(1, Math.round(Math.hypot(c.x - a.x, c.z - a.z) / 3.2)) / 4
      const [u, v] = [Math.floor(this.r() * 4) / 4, Math.floor(this.r() * 4) / 4]
      this.b.on(skin).quad([[a.x, y1, a.z], [c.x, y1, c.z], [c.x, y2, c.z], [a.x, y2, a.z]], tone, [[u, v], [u + cols, v], [u + cols, v + rows], [u, v + rows]])
    })
    this.b.on('plaster').floor(p, y2, roof)
  }

  /** Buildings shoulder to shoulder round the edge of a plot. What is left in the middle comes back. */
  round(p: Area, o: { deep?: number; low: number; high: number; kinds?: readonly string[]; shops?: boolean; gap?: number; skip?: string }): Area {
    const { deep = 12, low, high, kinds = ['block', 'block', 'deco'], shops = true, gap = 0.5, skip = '' } = o
    const run = (from: number, to: number, f: (mid: number, wide: number) => void) => {
      for (let at = from; to - at > 6; ) {
        let wide = this.between(9.5, 16)
        if (to - at - wide < 8) wide = to - at
        f(at + wide / 2, wide - gap)
        at += wide
      }
    }
    const h = () => low + this.r() ** 1.4 * (high - low)
    const has = (s: Side) => !skip.includes(s)
    if (has('s')) run(p.x1, p.x2, (m, w) => this.house(m, p.z2 - deep / 2, w, deep, h(), this.pick(kinds), shops))
    if (has('n')) run(p.x1, p.x2, (m, w) => this.house(m, p.z1 + deep / 2, w, deep, h(), this.pick(kinds), shops))
    const [z1, z2] = [p.z1 + (has('n') ? deep + gap : 0), p.z2 - (has('s') ? deep + gap : 0)]
    if (has('w')) run(z1, z2, (m, w) => this.house(p.x1 + deep / 2, m, deep, w, h(), this.pick(kinds), shops))
    if (has('e')) run(z1, z2, (m, w) => this.house(p.x2 - deep / 2, m, deep, w, h(), this.pick(kinds), shops))
    return { x1: p.x1 + (has('w') ? deep : 0), x2: p.x2 - (has('e') ? deep : 0), z1, z2 }
  }

  /* ---------- the ground ---------- */

  floor(kind: Floor, p: Area | P[], color: string, y = 0.13) {
    const edge = Array.isArray(p) ? p : rect(p)
    this.b.on(kind).floor(edge, y, color)
    this.stock.floors.push({ kind, p: edge })
  }
  /** Stripes and lines on the ground. */
  mark(x: number, z: number, w: number, d: number, color = '#e4dfd2', y = 0.15, a = 0) {
    const [c, n] = [Math.cos(a), Math.sin(a)]
    this.t.on('paint').finish(0.7).quad([[-w, -d], [w, -d], [w, d], [-w, d]].map(([u, v]) => [x + (u * c - v * n) / 2, y, z + (u * n + v * c) / 2]), color)
  }
  /** Still water with a stone rim, or with none if `rim` is empty. */
  pond(p: P[], y = 0.02, rim = '#b8ab98') {
    this.stock.water.push({ p, y: y + 0.12 })
    this.b.on('plaster')
    p.forEach((a, i) => {
      const c = p[(i + 1) % p.length]
      const l = Math.hypot(c.x - a.x, c.z - a.z)
      if (rim) this.b.box((a.x + c.x) / 2, y, (a.z + c.z) / 2, l + 0.3, 0.34, 0.5, rim, Math.atan2(c.z - a.z, c.x - a.x))
      solid({ x: (a.x + c.x) / 2, z: (a.z + c.z) / 2, w: l, d: 0.7, h: 0.4, a: Math.atan2(c.z - a.z, c.x - a.x) })
    })
  }
  oval(x: number, z: number, rx: number, rz: number, n = 20): P[] {
    return Array.from({ length: n }, (_, i) => ({ x: x + Math.cos((-i / n) * Math.PI * 2) * rx, z: z + Math.sin((-i / n) * Math.PI * 2) * rz }))
  }

  /* ---------- walls ---------- */

  /** A wall with a coping and piers. Its right-hand side is the one that gets painted. */
  wall(p: P[], h = 1.7, tone = '#d9ccb8', art: 'warli' | 'words' | '' = '') {
    const { b, t } = this
    for (let i = 0; i + 1 < p.length; i++) {
      const [u, v] = [p[i], p[i + 1]]
      const long = Math.hypot(v.x - u.x, v.z - u.z)
      if (long < 0.3) continue
      const w = new Here((u.x + v.x) / 2, (u.z + v.z) / 2, Math.atan2(v.z - u.z, v.x - u.x))
      w.box(b.on('plaster'), 0, 0, 0, long, h, 0.2, tone).block(0, 0, long, 0.3, h)
      w.box(t.on('plaster'), 0, 0, h, long + 0.1, 0.09, 0.36, '#efe6d8')
      const many = Math.max(1, Math.round(long / 4.5))
      for (let k = 0; k <= many; k++) w.box(t, (k / many - 0.5) * long, 0, 0, 0.34, h + 0.2, 0.34, tone)
      if (!art) continue
      const wide = art === 'warli' ? 9 : 8
      const n = Math.floor(long / (wide + 0.4))
      for (let k = 0; k < n; k++) {
        const q = w.at((k - (n - 1) / 2) * (wide + 0.4), 0.13)
        const cell = art === 'warli' ? this.stock.signs.warli() : this.stock.signs.slogan(...this.pick(SLOGANS))
        this.picture(cell, q.x, h * 0.52, q.z, w.a + Math.PI / 2, wide, art === 'warli' ? Math.min(h - 0.3, 1.5) : 1)
      }
    }
  }

  /** Two piers, a pair of open leaves and the name over the top. */
  gate(x: number, z: number, a: number, wide: number, name: string[] = [], tone = '#c9573c') {
    const g = new Here(x, z, a)
    this.ways.push({ ...g.at(2, 0), r: wide / 2 + 1.4 })
    const { b, t } = this
    const high = name.length ? 4.4 : 2.4
    for (const s of [-1, 1]) {
      g.box(b.on('plaster'), 0, s * (wide / 2 + 0.35), 0, 0.7, high, 0.7, tone).box(b, 0, s * (wide / 2 + 0.35), high, 0.9, 0.16, 0.9, '#efe6d8').block(0, s * (wide / 2 + 0.35), 0.7, 0.7)
      t.on('paint').finish(0.5, 0.5)
      for (let k = 0; k < 6; k++) g.box(t, -0.3 - k * 0.34, s * (wide / 2 - 0.08), 0.1, 0.05, 1.7, 0.05, '#2c3a44')
      g.box(t, -1.2, s * (wide / 2 - 0.08), 0.35, 1.9, 0.06, 0.06, '#2c3a44').box(t, -1.2, s * (wide / 2 - 0.08), 1.55, 1.9, 0.06, 0.06, '#2c3a44')
    }
    if (!name.length) return
    g.box(b.on('plaster'), 0, 0, 3.2, 0.4, 1.2, wide, tone)
    const [p, q] = [g.at(0.22, 0), g.at(-0.22, 0)]
    this.sign(name, p.x, 3.8, p.z, a, Math.min(wide - 0.4, 7), 1, tone, '#fff4dc')
    this.sign(name, q.x, 3.8, q.z, a + Math.PI, Math.min(wide - 0.4, 7), 1, tone, '#fff4dc')
  }

  /** A walled plot. Each gate is a side, how far along it from 0 to 1, how wide, and a name. */
  compound(p: Area, gates: [Side, number, number, string[]?][], tone = '#d9ccb8', art: 'warli' | 'words' | '' = '', h = 1.7) {
    const c = rect(p)
    ;(['s', 'e', 'n', 'w'] as const).forEach((side, i) => {
      const [u, v] = [c[i], c[(i + 1) % 4]]
      const long = Math.hypot(v.x - u.x, v.z - u.z)
      const at = (d: number): P => ({ x: u.x + ((v.x - u.x) * d) / long, z: u.z + ((v.z - u.z) * d) / long })
      let from = 0
      for (const [, k, wide, name] of gates.filter((g) => g[0] === side).sort((g, o) => g[1] - o[1])) {
        const mid = Math.max(wide / 2 + 0.8, Math.min(long - wide / 2 - 0.8, k * long))
        this.wall([at(from), at(mid - wide / 2 - 0.7)], h, tone, art)
        this.gate(at(mid).x, at(mid).z, OUT[side], wide, name)
        from = mid + wide / 2 + 0.7
      }
      this.wall([at(from), at(long)], h, tone, art)
    })
  }

  /** A cable that hangs between two points. */
  wire(x1: number, y1: number, z1: number, x2: number, y2: number, z2: number, sag = 0.6) {
    const n = 6
    const at = (t: number) => [x1 + (x2 - x1) * t, y1 + (y2 - y1) * t - sag * 4 * t * (1 - t), z1 + (z2 - z1) * t]
    for (let i = 0; i < n; i++) this.stock.wires.push(...at(i / n), ...at((i + 1) / n))
  }
}
