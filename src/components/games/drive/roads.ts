import * as THREE from 'three'
import type { Blocks } from '../shared/kit'
import { place } from '../shared/models'
import * as C from './city'
import * as L from './land'
import { beneath } from './network'
import { busStop } from './props'
import { ADVERTS } from './signs'
import { Here, type Site } from './site'
import type { Kind } from './things'

/* The ground of the suburbs: tarmac, kerbs, lines, bridges and flyovers, and the metro over the highway. */

type P = C.P
const HALF = Math.PI / 2
const H = L.HIGHWAY

export { even } from './land'
const { even, beside, CROSSINGS, GHOD, RING, LINK, WIDE } = L
const straight = (x: number) => () => x
const BANK = L.EASTERN

/** Every kerb line: painted black and yellow, close enough to see. */
export function kerb(b: Blocks, p: P[], loop = true, gone?: (p: P) => boolean) {
  const line = even(p, 2.8, loop)
  const paint = (i: number) => (i % 2 ? '#1a1a1e' : '#d6a72a')
  b.on('paint').finish(0.8)
  const lay = (q: P[], round: boolean) => void b.strip(q, -0.14, 0.14, 0.2, paint, round).strip(q, 0.14, 0.15, 0.2, paint, round, 0.02)
  const first = gone ? line.findIndex(gone) : -1
  if (!gone || first < 0) return lay(line, loop)
  let run: P[] = []
  for (let i = 1; i <= line.length; i++) {
    const q = line[(first + i) % line.length]
    if (!gone(q)) run.push(q)
    if (gone(q) || i === line.length) {
      if (run.length > 1) lay(run, false)
      run = []
    }
  }
}
/** The edge of the land, where there is a sea wall and no road. */
const brink = (p: P) => p.z > L.CREEK.z1 - 1.5 || L.seaside(p, 1.5)

export function ground(k: Site) {
  const { b, t, s } = k
  // bare road from coast to coast, everywhere but the hills
  b.on('asphalt')
  const sheet = (from: (z: number) => number, to: (z: number) => number, z1: number, end: number) => {
    for (let z = z1; z > end; z -= 8) {
      const z2 = Math.max(end, z - 8)
      const [w, w2, e, e2] = [from(z), from(z2), to(z), to(z2)]
      const n = Math.ceil((e - w) / 90)
      for (let i = 0; i < n; i++) {
        const at = (u: number, a: number, c: number) => a + ((c - a) * u) / n
        b.quad([[at(i, w, e), 0.06, z], [at(i + 1, w, e), 0.06, z], [at(i + 1, w2, e2), 0.06, z2], [at(i, w2, e2), 0.06, z2]], '#ffffff')
      }
    }
  }
  sheet(L.west, L.bay, L.CREEK.z1, -436)
  // the beach at Juhu is left as sand
  sheet(L.seaward, L.bay, -436, L.TURN)
  sheet(L.seaward, L.creekside, L.TURN, -924)
  sheet(straight(474), straight(690), -924, LINK - WIDE - 0.4)
  sheet(L.west, straight(222), -924, L.END)
  sheet(straight(222), straight(298), -1606, GHOD + WIDE)
  sheet(straight(222), straight(690), GHOD + WIDE, L.END)
  sheet(straight(690), L.creekside, -924, L.END)
  for (const q of L.BLOCKS) {
    // sand and runway look after themselves
    if (q.id === 'juhu-beach') continue
    const line = L.outline(q, 0, q.turn ?? 4)
    b.on('paving').floor(line, 0.1, '#a79f99')
    kerb(t, line, true, (p) => brink(p) || !!q.bare?.(p))
  }
  // a green corner outside the bend of the wide road
  const outer = beside(L.RINGLINE, WIDE)
  for (const z of [GHOD - WIDE]) {
    const [x, s] = [RING + WIDE, 1]
    const arc = outer.filter((p) => Math.hypot(p.x - x, p.z - z) < 44)
    b.on('paving').floor([...arc, { x: x + 0.1, z: arc[s > 0 ? arc.length - 1 : 0].z }, { x: x + 0.1, z: z - s }, { x: arc[s > 0 ? 0 : arc.length - 1].x, z: z - s }], 0.1, '#a79f99')
    kerb(t, arc, false)
  }

  /* where the land stops, with the sea on the left all the way round */
  const edge = (p: P[]) => {
    for (let i = 0; i + 1 < p.length; i++) {
      const [u, v] = [p[i], p[i + 1]]
      const [dx, dz] = [v.x - u.x, v.z - u.z]
      const long = Math.hypot(dx, dz) || 1
      const [ox, oz] = [dz / long, -dx / long]
      b.on('plaster').quad([[u.x, 0.5, u.z], [v.x, 0.5, v.z], [v.x + ox * 4.2, -2.4, v.z + oz * 4.2], [u.x + ox * 4.2, -2.4, u.z + oz * 4.2]], '#8a8078')
      b.box((u.x + v.x) / 2, -0.2, (u.z + v.z) / 2, long + 0.1, 0.75, 0.6, '#b8aea2', Math.atan2(dz, dx))
      for (let j = 0; j < 2; j++) {
        const [f, o] = [k.r(), 1 + k.r() * 3]
        t.on('plaster').add(new THREE.DodecahedronGeometry(0.75 + k.r() * 0.6, 0), k.pick(['#7a7068', '#8f857c', '#6b625b']), place(u.x + dx * f + ox * o, -0.5 - k.r() * 1.1, u.z + dz * f + oz * o, k.r() * 3, k.r() * 3))
      }
    }
  }
  const down = (f: (z: number) => number, z1: number, z2: number) => {
    const n = Math.ceil(Math.abs(z2 - z1) / 6)
    return Array.from({ length: n + 1 }, (_, i) => z1 + ((z2 - z1) * i) / n).map((z) => ({ x: f(z), z }))
  }
  edge(down(L.west, L.CREEK.z1, -436))
  const [nw, ne] = [L.west(L.END), L.creekside(L.END)]
  edge([
    ...down(L.west, -924, L.END),
    ...even([{ x: nw + 6, z: L.END }, { x: ne - 6, z: L.END }], 6),
    ...down(L.creekside, L.END, L.AIROLI.z - 8),
  ])
  edge([
    ...down(L.creekside, L.AIROLI.z + 8, L.TURN),
    ...even([{ x: L.creekside(L.TURN) - 6, z: L.TURN }, { x: RING + BANK.wide, z: L.TURN }], 6),
    ...down(straight(RING + BANK.wide), L.TURN, BANK.z2),
    ...down(straight(RING - BANK.wide), BANK.z2, L.SPUR.z + 6),
  ])
  edge([...down(straight(RING - BANK.wide), L.SPUR.z - 6, L.TURN), ...even([{ x: RING - BANK.wide - 6, z: L.TURN }, { x: L.bay(L.TURN) + 6, z: L.TURN }], 6), ...down(L.bay, L.TURN, L.SPUR.z - 6)])
  edge(down(L.bay, L.SPUR.z + 6, L.CREEK.z1))
  eastern(k)
  // the north bank of the creek, except where the bridges and the railway come over it
  const open = (x: number) => L.BRIDGES.some((q) => Math.abs(x - q.x) < q.half) || (x > L.RAILS1 && x < L.RAILS2)
  for (let x = L.west(L.CREEK.z1); x < L.east(L.CREEK.z1); x += 4)
    if (!open(x) && !open(x + 4)) b.on('plaster').box(x + 2, -3, L.CREEK.z1, 4.05, 3.7, 0.7, '#a0968e').box(x + 2, 0.7, L.CREEK.z1, 4.05, 0.1, 0.9, '#d8cfc6')

  /* the two road bridges over Mahim Creek */
  for (const q of L.BRIDGES) {
    b.on('asphalt').quad([[q.x - q.half, 0.09, L.CREEK.z1 - 1], [q.x + q.half, 0.09, L.CREEK.z1 - 1], [q.x + q.half, 0.09, C.NORTH + 9], [q.x - q.half, 0.09, C.NORTH + 9]], '#ffffff')
    b.on('plaster').box(q.x, -1, -256, q.half * 2 + 1, 1.05, 13, '#a9a39a')
    for (const x of [-0.6, 0, 0.6]) b.box(q.x + x * q.half, -3, -256, 1.6, 2.2, 10, '#b5aea3')
    for (const o of [-1, 1]) {
      b.box(q.x + o * (q.half + 0.35), 0, -256, 0.45, 1, 13.4, '#d8d2c6')
      L.solid({ x: q.x + o * (q.half + 0.35), z: -256, w: 0.5, d: 13.4, h: 1 })
      for (let z = -261; z < -250; z += 2) t.on('paint').finish(0.8).box(q.x + o * (q.half + 0.11), 0.1, z, 0.06, 0.8, 1, Math.round(z) % 4 ? '#1a1a1e' : '#d6a72a')
    }
  }

  lines(k)
  highway(k)
  ring(k)
  for (const f of L.FLYOVERS) flyover(k, f)

  // manholes, patches and the odd puddle of oil
  for (const r of L.ROADS)
    for (const p of even(r.p, 31)) {
      if (CROSSINGS.some((c) => Math.abs(c.x - p.x) < 12 && Math.abs(c.z - p.z) < 12) || L.lift(p.x, p.z)) continue
      const o = k.between(-r.half + 1.5, r.half - 1.5)
      const [x, z] = r.p[0].z === r.p[1].z ? [p.x, p.z + o] : [p.x + o, p.z]
      s.on('paint').finish(0.7, 0.3).add(new THREE.CircleGeometry(0.42, 12).rotateX(-HALF), '#33353a', place(x, 0.075, z)).add(new THREE.RingGeometry(0.42, 0.5, 12).rotateX(-HALF), '#55585e', place(x, 0.075, z))
      if (k.r() < 0.6) s.finish(0.95).quad([[-1, -0.7], [0.9, -0.8], [1.1, 0.6], [-0.8, 0.8]].map(([u, v]) => [x + 3 + u * 1.3, 0.072, z + 2 + v]), '#26272b')
    }
}

/** Paint on the road: middle lines, crossings and stop lines. */
function lines(k: Site) {
  const { t } = k
  const near = (x: number, z: number, room: number) => CROSSINGS.some((c) => Math.abs(c.x - x) < c.ns.half + room && Math.abs(c.z - z) < c.ew.half + room)
  t.on('paint').finish(0.6)
  for (const r of L.ROADS) {
    if (r.half > 12) continue
    const p = even(r.p, 7)
    p.forEach((q, i) => {
      const n = p[i + 1]
      if (!n || near(q.x, q.z, 6) || L.lift(q.x, q.z) || L.lift(n.x, n.z)) return
      const a = Math.atan2(n.z - q.z, n.x - q.x)
      if (r.half < 6.6) return void k.mark(q.x, q.z, 3, 0.15, '#d9d5cb', 0.085, a)
      const [c, s] = [Math.cos(a), Math.sin(a)]
      for (const o of [-0.16, 0.16]) k.mark(q.x - s * o, q.z + c * o, 7, 0.11, '#e0ae2e', 0.085, a)
    })
  }
  for (const c of CROSSINGS) {
    const zebra = (x: number, z: number, wide: number, across: boolean) => {
      const n = Math.floor((wide - 1) / 1.15)
      for (let i = 0; i <= n; i++) {
        const o = (i - n / 2) * 1.15
        k.mark(across ? x + o : x, across ? z : z + o, across ? 0.55 : 2.6, across ? 2.6 : 0.55, '#d9d5cb', 0.09)
      }
    }
    const [zs, xs] = [c.ns.p.map((p) => p.z), c.ew.p.map((p) => p.x)]
    for (const s of [-1, 1]) {
      const [z, x] = [c.z + s * (c.ew.half + 2.4), c.x + s * (c.ns.half + 2.4)]
      if (!c.again && z > Math.min(...zs) && z < Math.max(...zs)) {
        zebra(c.ns.p.length > 2 ? L.shoreRoad(z) : c.x, z, c.ns.half * 2, true)
        k.mark(c.x + s * (c.ns.half / 2), z + s * 2.1, c.ns.half - 0.6, 0.3, '#d9d5cb', 0.09)
      }
      if (x > Math.min(...xs) && x < Math.max(...xs)) {
        zebra(x, c.z, c.ew.half * 2, false)
        k.mark(x + s * 2.1, c.z - s * (c.ew.half / 2), 0.3, c.ew.half - 0.6, '#d9d5cb', 0.09)
      }
    }
  }
}

/** An elevated metro down the middle of a wide road. */
export interface Metro {
  x: number
  z1: number
  z2: number
  y: number
  /** Half the width of the road below. */
  half: number
  tone: string
  stops: [z: number, name: string, english: string][]
}
export const LINE7: Metro = {
  x: H, z1: -1738, z2: -636, y: 10.2, half: 17, tone: '#c23b2e',
  stops: [
    [-690, 'गुंदवली', 'GUNDAVALI'],
    [-880, 'जोगेश्वरी पूर्व', 'JOGESHWARI EAST'],
    [-1130, 'राष्ट्रीय उद्यान', 'RASHTRIYA UDYAN'],
    [-1410, 'दहिसर पूर्व', 'DAHISAR EAST'],
    [-1566, 'मिरागाव', 'MIRAGAON'],
    [-1698, 'काशीगाव', 'KASHIGAON'],
  ],
}
export const LINE4: Metro = {
  x: RING, z1: -1726, z2: -525, y: 10.2, half: WIDE, tone: '#2f8f4f',
  stops: [
    [-810, 'घाटकोपर', 'GHATKOPAR'],
    [-1000, 'मुलुंड नाका', 'MULUND NAKA'],
    [-1240, 'तीन हात नाका', 'TEEN HAATH NAKA'],
    [-1480, 'कापूरबावडी', 'KAPURBAWDI'],
    [-1600, 'मानपाडा', 'MANPADA'],
    [-1693, 'गायमुख', 'GAIMUKH'],
  ],
}
const under = (m: Metro, z: number) => z < m.z2 && z > m.z1

/** A green board over each half of the road. `at` looks the way the traffic on the left is going. */
function gantry(k: Site, at: Here, half: number, ahead: string[], back: string[]) {
  const b = k.b.on('paint').finish(0.45, 0.7)
  for (const s of [-1, 1]) at.box(b, 0, s * (half + 0.7), 0, 0.45, 8.4, 0.45, '#777b83').block(0, s * (half + 0.7), 0.5, 0.5, 8)
  at.box(b, 0, 0, 8, 0.3, 0.3, half * 2 + 1.8, '#777b83').box(b, 0, 0, 6.1, 0.2, 0.2, half * 2 + 1.8, '#777b83')
  const wide = half * 0.76
  for (const [s, lines] of [[-1, ahead], [1, back]] as const) {
    const p = at.at(s * 0.24, s * half * 0.5)
    k.sign([...lines], p.x, 7, p.z, at.a + (s < 0 ? Math.PI : 0), wide, wide * 0.185, '#14663f', '#ffffff', b, 0.1)
  }
}

function highway(k: Site) {
  const { b, t } = k
  const top = GHOD + WIDE
  t.on('paint').finish(0.6)
  const joins = CROSSINGS.filter((c) => c.ns.p[0].x === H)
  const clear = (z: number, room: number) => joins.every((c) => Math.abs(c.z - z) > c.ew.half + room)
  for (const o of [-1.45, 1.45, -16.2, 16.2]) for (let z = top + 9; z < C.NORTH + 6; z += 16) if (Math.abs(o) < 2 || clear(z, 4)) k.mark(H + o, z, 0.16, 16, Math.abs(o) < 2 ? '#f0bb22' : '#e4dfd2', 0.085)
  for (let z = top + 6; z < C.NORTH + 4; z += 9) for (const o of [-11.7, -6.6, 6.6, 11.7]) if (clear(z, 5)) k.mark(H + o, z, 0.16, 3.4, '#e4dfd2', 0.085)
  for (const c of joins)
    for (const s of [-1, 1]) {
      // people do cross here
      const z = c.z + s * (c.ew.half + 2.6)
      for (let o = -15.6; o <= 15.6; o += 1.2) if (Math.abs(o) > 1.3) k.mark(H + o, z, 0.6, 3, '#d9d5cb', 0.09)
    }

  // the planted strip down the middle, open at every junction and at a gap to turn through in between
  const gaps: number[] = []
  let n = 0
  for (let z = L.CREEK.z1 - 3; z > top + 8; z -= 8) {
    if (!clear(z, 7)) {
      n = 0
      continue
    }
    if (n++ % 8 > 5) {
      gaps.push(z)
      continue
    }
    b.on('plaster').box(H, 0.02, z, 1.7, 0.42, 7.7, '#cfc6ba')
    for (let i = 0; i < 3; i++) t.on('paint').finish(0.8).box(H - 0.87, 0.1, z - 2.6 + i * 2.6, 0.04, 0.32, 1.3, '#1a1a1e').box(H + 0.87, 0.1, z - 2.6 + i * 2.6, 0.04, 0.32, 1.3, '#1a1a1e')
    for (const o of [-2.4, 0, 2.4]) k.put('bush', H, z + o, undefined, { y: 0.35, s: k.between(0.7, 0.95), soft: true, tone: k.pick(['#ffffff', '#ffffff', '#f3b7d0', '#f7d08a']) })
    L.solid({ x: H, z, w: 1.6, d: 8, h: 1, low: true })
  }

  for (let z = L.CREEK.z1 - 8; z > top + 6; z -= 32) if (clear(z, 1) && !under(LINE7, z) && gaps.every((g) => Math.abs(g - z) > 5)) k.put('twin', H, z, 0)

  const board = (z: number, north: string[], south: string[]) => gantry(k, new Here(H, z, -HALF), 17, north, south)
  const home = ['दक्षिण मुंबई', 'SOUTH MUMBAI  ↑']
  board(-274, ['पश्चिम द्रुतगती मार्ग', 'WESTERN EXPRESS HIGHWAY'], ['मुंबईत आपले स्वागत', 'WELCOME TO SOUTH MUMBAI'])
  board(-312, ['अटल सेतू, नवी मुंबई  →', 'ATAL SETU · NEXT RIGHT'], ['वांद्रे  →', 'BANDRA · MAHIM CREEK'])
  board(-450, ['विमानतळ T2  ↑', 'BKC · KURLA  →'], home)
  board(-582, ['विमानतळ  ←', 'TERMINAL 2 · NEXT LEFT'], ['कुर्ला, पवई  ←', 'SCLR · KURLA · POWAI'])
  board(-756, ['अंधेरी, जोगेश्वरी  ↑', 'ANDHERI · JOGESHWARI'], ['विमानतळ T2  →', 'AIRPORT · NEXT RIGHT'])
  board(-902, ['← वर्सोवा · पवई →', 'JVLR · VERSOVA · POWAI'], home)
  board(-1042, ['चित्रनगरी, गोकुळधाम', '← GOREGAON · FILM CITY →'], home)
  board(-1150, ['संजय गांधी राष्ट्रीय उद्यान  →', 'NATIONAL PARK · NEXT RIGHT'], ['आरे, गोरेगाव  ↑', 'AAREY · GOREGAON'])
  board(-1322, ['ग्लोबल पॅगोडा  ←', 'GORAI · BORIVALI'], ['राष्ट्रीय उद्यान  ←', 'NATIONAL PARK · NEXT LEFT'])
  board(-1462, ['मिरा रोड, भाईंदर  ↑', 'MIRA ROAD · BHAYANDAR'], ['दहिसर, बोरिवली  ↑', 'DAHISAR · BORIVALI'])
  board(-1640, ['← भाईंदर · ठाणे →', 'GHODBUNDER ROAD · THANE'], ['मुंबई  ↑', 'MUMBAI · ALL ROUTES'])

  /* people who would rather not be run over use these */
  for (const z of [-398, -505, -780, -1010, -1270]) {
    b.on('plaster').box(H, 6.1, z, 40, 0.4, 3.2, '#b9b2a8').box(H, 9.4, z, 41, 0.12, 3.8, '#2f6fb0')
    for (const s of [-1, 1]) {
      b.on('paint').finish(0.5, 0.2).box(H, 6.5, z + s * 1.55, 40, 1.1, 0.08, '#e9b92f')
      const at = new Here(H + s * 19.3, z, HALF)
      for (let i = 0; i < 12; i++) at.box(b.on('plaster'), 2 + i * 0.62, 0, 5.7 - i * 0.5, 0.64, 0.4, 2.6, '#aaa39a')
      at.box(b, 0, 0, 0, 0.9, 6.1, 0.9, '#b9b2a8').block(0, 0, 1, 1, 6).block(5.6, 0, 7.6, 2.7, 3)
      const cell = k.stock.signs.advert(...ADVERTS[s > 0 ? 0 : 2])
      k.picture(cell, H + s * 8.6, 7.6, z + 1.62, HALF, 11, 1.9, b)
      k.picture(cell, H - s * 8.6, 7.6, z - 1.62, -HALF, 11, 1.9, b)
    }
    for (let x = -18; x <= 18; x += 4) for (const s of [-1, 1]) t.on('paint').finish(0.5, 0.5).box(H + x, 6.5, z + s * 1.55, 0.1, 2.95, 0.1, '#8d9096')
  }

  viaduct(k, LINE7, clear)

  /* somewhere to wait for a bus */
  for (const [z, s, name] of [[-352, -1, 'KALANAGAR · 1, 83, 202'], [-520, 1, 'MITHI MALL · 310, 316'], [-1100, -1, 'GOREGAON · 40, 204'], [-1196 - 28, 1, 'RASHTRIYA UDYAN · 188'], [-1648, 1, 'KASHIMIRA · 4, 10, 18']] as const) busStop(k, new Here(H + s * 18.7, z, s > 0 ? Math.PI : 0), name)
}

/** Ghodbunder Road and the highway through Thane: lines, a planted strip down the middle, lamps and boards. */
function ring(k: Site) {
  const { b, t } = k
  const joins = CROSSINGS.filter((c) => c.ns.half === WIDE || c.ew.half === WIDE)
  const clear = (p: P, room: number) => p.z < BANK.foot - 4 && joins.every((c) => Math.abs(c.x - p.x) > c.ns.half + room || Math.abs(c.z - p.z) > c.ew.half + room)
  const along = (o: number, step: number, room: number, f: (at: Here) => void) => [L.RINGLINE, [{ x: 480, z: LINK }, { x: RING, z: LINK }]].forEach((road) => {
    const p = even(beside(road, o), step)
    for (let i = 0; i + 1 < p.length; i++) {
      const at = new Here((p[i].x + p[i + 1].x) / 2, (p[i].z + p[i + 1].z) / 2, Math.atan2(p[i + 1].z - p[i].z, p[i + 1].x - p[i].x))
      if (clear(at, room)) f(at)
    }
  })
  t.on('paint').finish(0.6)
  for (const o of [-11.8, -1.45, 1.45, 11.8]) along(o, 8, 4, (p) => k.mark(p.x, p.z, 8.1, 0.16, Math.abs(o) < 2 ? '#f0bb22' : '#e4dfd2', 0.085, p.a))
  for (const o of [-6.5, 6.5]) along(o, 9, 6, (p) => k.mark(p.x, p.z, 3.4, 0.16, '#e4dfd2', 0.085, p.a))
  let n = 0
  along(0, 8, 8, (p) => {
    // a gap to turn through every so often
    if (++n % 8 > 5) return
    p.box(b.on('plaster'), 0, 0, 0.02, 7.7, 0.42, 1.7, '#cfc6ba')
    L.solid({ x: p.x, z: p.z, w: 8, d: 1.6, h: 1, a: p.a, low: true })
    t.on('paint').finish(0.8)
    for (const f of [-2.6, 0, 2.6]) for (const l of [-0.87, 0.87]) p.box(t, f, l, 0.1, 1.3, 0.32, 0.04, '#1a1a1e')
    for (const f of [-2.4, 0, 2.4]) k.put('bush', p.at(f, 0).x, p.at(f, 0).z, undefined, { y: 0.35, s: k.between(0.7, 0.95), soft: true, tone: k.pick(['#ffffff', '#ffffff', '#f3b7d0', '#f7d08a']) })
    if (n % 4 === 0 && !(Math.abs(p.x - RING) < 1 && under(LINE4, p.z)) && !beneath(p.x, p.z, 6)) k.put('twin', p.x, p.z, p.a + HALF)
  })
  const down = (z: number, ahead: string[], back: string[]) => gantry(k, new Here(RING, z, HALF), WIDE, ahead, back)
  down(-884, ['पूर्व द्रुतगती मार्ग', 'EASTERN EXPRESS HIGHWAY'], ['ठाणे, नाशिक  ↑', 'THANE · MULUND'])
  down(-770, ['घाटकोपर, पवई  →', 'GHATKOPAR · NEXT RIGHT'], ['मुलुंड, ठाणे  ↑', 'MULUND · THANE'])
  down(-560, ['अटल सेतू, दक्षिण मुंबई  ↑', 'ATAL SETU · SOUTH MUMBAI'], ['पूर्व द्रुतगती मार्ग', 'EASTERN EXPRESS HIGHWAY'])
  viaduct(k, LINE4, (z, room) => clear({ x: RING, z }, room))

  const [north, east, south, west] = [-HALF, 0, HALF, Math.PI]
  const board = (x: number, z: number, a: number, ahead: string[], back: string[]) => gantry(k, new Here(x, z, a), WIDE, ahead, back)
  board(262, GHOD, east, ['घोडबंदर रोड, ठाणे  ↑', 'GHODBUNDER ROAD · THANE'], ['मुंबई  ←  · भाईंदर  ↑', 'MUMBAI · BHAYANDAR'])
  board(560, GHOD, east, ['गायमुख, ठाणे  ↑', 'GAIMUKH · THANE'], ['अहमदाबाद, सुरत  ↑', 'AHMEDABAD · SURAT'])
  board(RING, -1638, south, ['मानपाडा, माजिवडा  ↑', 'MANPADA · MAJIWADA'], ['घोडबंदर, बोरिवली  ↑', 'GHODBUNDER · BORIVALI'])
  board(RING, -1520, south, ['ठाणे शहर  ↑  · नाशिक  ←', 'THANE CITY · NASHIK'], ['ब्रह्मांड, पातलीपाडा  ↑', 'BRAHMAND · PATLIPADA'])
  board(RING, -1335, south, ['ठाणे स्थानक  →', 'THANE STATION · NEXT RIGHT'], ['कापूरबावडी, घोडबंदर  ↑', 'KAPURBAWDI · GHODBUNDER'])
  board(RING, -1204, south, ['मुंबईत आपले स्वागत आहे', 'WELCOME TO MUMBAI · MULUND'], ['ठाणे शहरात आपले स्वागत आहे', 'WELCOME TO THANE · CITY OF LAKES'])
  board(RING, -1080, south, ['पवई, जोगेश्वरी  ↑', 'POWAI · JVLR'], ['मुलुंड चेक नाका  ↑', 'CHECK NAKA · THANE'])
  board(612, LINK, west, ['पवई, अंधेरी  ↑', 'POWAI · ANDHERI'], ['मुलुंड, ठाणे  ↑', 'MULUND · THANE'])
}

/** The deck, the legs and the stations of an elevated line. */
function viaduct(k: Site, m: Metro, clear: (z: number, room: number) => boolean) {
  const { b, t } = k
  const { x: H, z1, z2, y, half } = m
  // stairs come down on the pavement
  const foot = half + 2.6
  b.on('plaster')
  for (let z = z1; z < z2; z += 40) {
    const n = Math.min(z2, z + 40)
    b.box(H, y - 1.7, (z + n) / 2, 5.6, 1, n - z, '#bdb6ab').box(H, y - 0.75, (z + n) / 2, 8.8, 0.4, n - z, '#cfc8bd')
    for (const s of [-1, 1]) b.box(H + s * 4.3, y - 0.4, (z + n) / 2, 0.2, 1.25, n - z, '#d9d2c7')
    b.on('paint').finish(0.45, 0.2)
    for (const s of [-1, 1]) b.box(H + s * 4.42, y - 0.1, (z + n) / 2, 0.05, 0.3, n - z, m.tone)
    b.on('plaster')
  }
  t.on('paint').finish(0.3, 0.85)
  for (const o of [-2.9, -1.3, 1.3, 2.9]) for (let z = z1; z < z2; z += 60) t.box(H + o, y - 0.35, Math.min(z2, z + 60) / 2 + z / 2, 0.09, 0.14, Math.min(60, z2 - z), '#8b7a70')
  for (let z = z1 + 6; z < z2; z += 24) {
    // never in the middle of a junction
    const at = clear(z, 1) ? z : clear(z + 11, 1) ? z + 11 : z - 11
    b.on('plaster').box(H, 0, at, 1.6, y - 2.4, 1.9, '#c4bdb2').box(H, y - 2.6, at, 5.2, 0.95, 2.2, '#c4bdb2')
    L.solid({ x: H, z: at, w: 1.7, d: 2, h: 8 })
    t.on('paint').finish(0.8)
    for (let i = 0; i < 4; i++) t.box(H, 0.45 + i * 0.36, at, 1.64, 0.18, 1.94, '#d6a72a')
  }
  for (const [z, name, english] of m.stops) {
    b.on('plaster').box(H, y - 1, z, 21, 0.7, 62, '#c9c2b6')
    for (const s of [-1, 1]) {
      b.box(H + s * 6.2, y - 0.3, z, 3.6, 1.15, 60, '#d4cdc1').box(H + s * 9.8, y - 0.3, z, 0.3, 2.7, 62, '#e6e0d5')
      b.on('paint').finish(0.4, 0.3).box(H + s * 9.97, y + 0.7, z, 0.08, 0.5, 62, m.tone)
      for (let v = -26; v <= 26; v += 13) {
        b.finish(0.45, 0.5).box(H + s * 9.6, y + 2.4, z + v, 0.3, 3.4, 0.3, '#e9ebee')
      }
      // stairs down to the pavement on each side
      const at = new Here(H + s * foot, z + s * 20, s > 0 ? -HALF : HALF)
      for (let i = 0; i < 14; i++) at.box(b.on('plaster'), i * 0.75, 0, y - 1.4 - i * 0.62, 0.78, 0.5, 2.8, '#aaa39a')
      at.box(b, -1.4, 0, y - 1.5, 2.6, 0.5, 3, '#c9c2b6').box(b, -1.4, 0, 0, 0.9, y - 1.4, 0.9, '#c4bdb2').block(-1.4, 0, 1, 1, 9).block(8, 0, 6, 2.9, 3)
      b.box(H + s * (foot / 2 + 5), y - 1.5, z + s * 21.4, foot - 10.2, 0.5, 3, '#c9c2b6')
      k.sign([name, english], H + s * 10.16, y + 1.5, z, s > 0 ? 0 : Math.PI, 20, 1.8, '#1b3f73', '#ffffff', b)
      b.on('plaster')
    }
    // a roof like a pair of wings
    for (const s of [-1, 1]) b.on('paint').finish(0.35, 0.4).add(new THREE.BoxGeometry(11.6, 0.24, 64), '#e9ebee', place(H + s * 5.3, y + 6.4, z, 0, 0, s * 0.13))
    b.finish(0.4, 0, 1.4)
    for (const s of [-1, 1]) b.box(H + s * 5.6, y + 5.5, z, 0.3, 0.1, 56, '#fff3d6')
    // legs at the edge of the road
    for (const s of [-1, 1]) for (const v of [-24, 24]) b.on('plaster').box(H + s * 9.4, y - 1.7, z + v, 1.2, 0.7, 1.4, '#c4bdb2')
  }
}

/** Up over the railway and down the other side. The first of them never does come down until Navi Mumbai. */
/** Below Mulund the Eastern Express Highway runs on a bank of earth, with mangroves and flamingos on both sides. */
function eastern(k: Site) {
  const { b, t } = k
  const { wide, z1, z2, foot, top, apron } = BANK
  for (let z = z1; z < foot; z += 60) b.on('asphalt').quad([[RING - WIDE, 0.06, z], [RING + WIDE, 0.06, z], [RING + WIDE, 0.06, Math.min(foot, z + 60)], [RING - WIDE, 0.06, Math.min(foot, z + 60)]].reverse(), '#ffffff')
  const gap = L.SPUR.half + 0.6
  for (const s of [-1, 1]) {
    const strip = (from: number, to: number) => {
      const [x1, x2] = [RING + s * WIDE, RING + s * wide].sort((p, q) => p - q)
      k.floor('grass', { x1, x2, z1: from, z2: to }, '#9dbb68', 0.1)
      if (from < foot) kerb(t, [{ x: RING + s * WIDE, z: from }, { x: RING + s * WIDE, z: Math.min(to, foot) }], false)
    }
    if (s > 0) strip(z1, z2)
    else strip(z1, L.SPUR.z - gap), strip(L.SPUR.z + gap, z2)
    for (let z = z1 + 9; z < z2 - 4; z += 14) if (s > 0 || Math.abs(z - L.SPUR.z) > 10) k.put(k.pick(['tree', 'rain', 'palm'] as const), RING + s * (WIDE + 4.4), z, undefined, { s: k.between(0.8, 1.1) })
    // the marsh, thick by the bank and thinner further out
    for (let z = z1 + 4; z < z2; z += 7) for (const o of [2.5, 9, 17, 27]) if (k.r() < 1.1 - o * 0.026 && (s > 0 || Math.abs(z - L.SPUR.z) > 13)) k.put('mangrove', RING + s * (wide + o + k.r() * 5), z + k.r() * 5, undefined, { y: -1.6, s: k.between(0.8, 1.35), soft: true })
    for (const z of [-820, -640, -450]) {
      // mud, in long uneven banks
      for (const [u, v, w, d] of [[0, 0, 8, 38], [7, 22, 7, 24], [-6, -20, 6, 22], [-4, 34, 5, 13]]) b.on('sand').add(new THREE.SphereGeometry(1, 18, 5, 0, Math.PI * 2, 0, HALF), '#5f5345', place(RING + s * (wide + 52) + u, -1.75, z + v, 0, v * 0.004, 0, w, 0.42, d))
      for (let i = 0; i < 16; i++) k.put('flamingo', RING + s * (wide + 52) + k.between(-9, 9), z + k.between(-30, 30), undefined, { y: -1.35, soft: true, tone: k.pick(['#ffffff', '#ffd9e0', '#ffc2cf']) })
    }
  }
  // Ghatkopar's bridge
  const { z: m, half, x: w } = L.SPUR
  const [from, to] = [L.bay(m) - 3, RING - wide]
  b.on('asphalt').quad([[from, 0.065, m + half], [RING - WIDE, 0.065, m + half], [RING - WIDE, 0.065, m - half], [from, 0.065, m - half]], '#ffffff')
  b.on('plaster').box((w + to) / 2, -0.75, m, to - w + 2, 0.78, half * 2 + 0.8, '#a9a39a')
  for (const s of [-1, 1]) {
    b.box((w + to) / 2 + 2, 0, m + s * (half + 0.25), to - w - 4, 0.95, 0.4, '#d8d2c6')
    for (let x = w + 9; x < to; x += 22) b.box(x, -3, m + s * 3.4, 1.2, 2.4, 1.2, '#b5aea3'), k.put('lamp', x + 8, m + s * (half + 0.25), s > 0 ? -HALF : HALF, { y: 0.9, soft: true })
  }

  // up to Atal Setu
  const y = (z: number) => L.lift(RING, Math.min(z, top - 0.01))
  const slope = (n1: number, n2: number, half: number) => {
    const [a, c] = [y(n1), y(n2)]
    const [mid, up, long, tilt] = [(n1 + n2) / 2, (a + c) / 2, Math.hypot(n2 - n1, c - a), -Math.atan2(c - a, n2 - n1)]
    b.on('asphalt').quad([[RING - half, a + 0.1, n1], [RING - half, c + 0.1, n2], [RING + half, c + 0.1, n2], [RING + half, a + 0.1, n1]], '#ffffff')
    for (const s of [-1, 1]) {
      const x = RING + s * (half + 0.3)
      b.on('plaster').add(new THREE.BoxGeometry(0.55, 1.15, long + 0.1), '#d8d2c6', place(x, up + 0.55, mid, tilt))
      const side = [[x + s * 0.2, -1.6, n1], [x + s * 0.2, -1.6, n2], [x + s * 0.2, c, n2], [x + s * 0.2, a, n1]]
      b.quad(s > 0 ? side.reverse() : side, '#c4bcb0')
      b.on('paint').finish(0.6).add(new THREE.BoxGeometry(0.6, 0.12, long + 0.1), '#e0682b', place(x, up + 1.17, mid, tilt))
      for (const o of [1.3, 11.8]) t.on('paint').finish(0.6).add(new THREE.BoxGeometry(0.16, 0.02, long), o < 2 ? '#f0bb22' : '#e4dfd2', place(RING + s * o, up + 0.12, mid, tilt))
      t.add(new THREE.BoxGeometry(0.16, 0.02, 3.4), '#e4dfd2', place(RING + s * 6.5, up + 0.12, mid, tilt))
    }
  }
  for (let z = foot; z < top - 1; z += 9.93) slope(z, Math.min(top, z + 9.93), WIDE)
  // and wide enough at the top to turn
  const high = y(top)
  b.on('asphalt').quad([[RING - apron, high + 0.1, top], [RING - apron, high + 0.1, L.EASTWAY - 9.9], [RING + apron, high + 0.1, L.EASTWAY - 9.9], [RING + apron, high + 0.1, top]], '#ffffff')
  b.on('plaster').box(RING, high - 0.6, (top + L.EASTWAY - 10) / 2, apron * 2 + 0.6, 0.6, L.EASTWAY - 10 - top, '#a9a39a')
  for (const s of [-1, 1]) {
    b.box(RING + s * (apron + 0.3), high, (top + L.EASTWAY - 10) / 2, 0.55, 1.15, L.EASTWAY - 10 - top + 0.5, '#d8d2c6')
    b.box(RING + s * (WIDE + apron) / 2, high, top, apron - WIDE, 1.15, 0.55, '#d8d2c6')
    b.box(RING + s * 13, -3, (top + L.EASTWAY - 10) / 2, 2, high + 2.4, 2, '#b5aea3')
  }
}

function flyover(k: Site, f: (typeof L.FLYOVERS)[0]) {
  const { b, t } = k
  const far = f.half > 9
  const y = (x: number) => L.lift(x, f.z)
  const deck = (x1: number, x2: number, step: number) => {
    for (let x = x1; x < x2 - 0.1; x += step) {
      const x3 = Math.min(x2, x + step)
      const [a, c] = [y(x + 0.01), y(x3 - 0.01)]
      const [tilt, long, mid, up] = [Math.atan2(c - a, x3 - x), Math.hypot(x3 - x, c - a), (x + x3) / 2, (a + c) / 2]
      b.on('asphalt').quad([[x, a + 0.1, f.z - f.half], [x3, c + 0.1, f.z - f.half], [x3, c + 0.1, f.z + f.half], [x, a + 0.1, f.z + f.half]], '#ffffff')
      b.on('plaster')
      // open where the Eastern Express Highway comes up
      const sides = far && Math.abs(mid - RING) < BANK.apron ? [1] : [-1, 1]
      for (const s of sides) {
        const z = f.z + s * (f.half + 0.3)
        b.add(new THREE.BoxGeometry(long + 0.1, 1.15, 0.55), '#d8d2c6', place(mid, up + 0.55, z, 0, 0, tilt))
        // an earth ramp behind a wall, until it is high enough to walk under
        if (up < 3.4 && x < 1190) b.quad([[x, 0, z + s * 0.2], [x3, 0, z + s * 0.2], [x3, c, z + s * 0.2], [x, a, z + s * 0.2]], '#c4bcb0')
      }
      if (up > 0.6) b.add(new THREE.BoxGeometry(long + 0.1, 0.5, f.half * 2 + 0.6), '#a9a39a', place(mid, up - 0.18, f.z, 0, 0, tilt))
      b.on('paint').finish(0.6)
      for (const s of sides) b.add(new THREE.BoxGeometry(long + 0.1, 0.12, 0.6), far ? '#e0682b' : '#d6a72a', place(mid, up + 1.17, f.z + s * (f.half + 0.3), 0, 0, tilt))
      t.on('paint').finish(0.6).add(new THREE.BoxGeometry(long * 0.5, 0.02, 0.18), '#e9e4da', place(mid, up + 0.12, f.z, 0, 0, tilt))
    }
  }
  deck(H + 17, f.up[0], 26)
  deck(f.up[0], f.up[1], 10)
  deck(f.up[1], f.down[0], 20)
  deck(f.down[0], f.down[1], 9)
  if (far) {
    deck(f.down[1], RING - BANK.apron, 30)
    deck(RING - BANK.apron, RING + BANK.apron, 12)
    deck(RING + BANK.apron, 1190, 30)
    deck(1190, 1250, 10)
  }
  b.on('plaster')
  for (let x = f.up[0] + 34; x < (far ? 1230 : f.down[1] - 18); x += 29) {
    const top = y(x) - 0.4
    if (top < 3) continue
    // the tracks go between these
    const at = x > L.RAILS1 + 2 && x < L.RAILS2 - 2 ? 387.5 : x
    const foot = at > 520 ? -3 : 0
    b.box(at, foot, f.z, 2.2, top - foot, f.half * 0.9, '#b5aea3').box(at, top - 0.8, f.z, 3, 0.8, f.half * 1.8, '#b5aea3')
  }
}

/* ---------- along the kerb ---------- */

export interface Street {
  /** What grows there, and how far apart. */
  trees?: readonly Kind[]
  each?: number
  /** Handcarts every so many metres. */
  carts?: number
  /** Parked two-wheelers, three-wheelers and the like. */
  park?: readonly Kind[]
  /** Cables from lamp to lamp. */
  wires?: boolean
}

/** Trees, lamps, handcarts and parked scooters round the outside of a block, clear of its corners and its gates. */
export function kerbside(k: Site, q: L.Block, o: Street = {}) {
  const { trees = ['tree', 'tree', 'rain'], each = 9, carts = 0, park = [], wires = false } = o
  const line = even(L.outline(q, -0.95, 4), 1, true)
  const n = line.length
  let post: { x: number; z: number } | null = null
  let [tree, lamp, cart, ride] = [k.between(2, each), 10, k.between(8, 20), k.between(14, 26)]
  for (let i = 0; i < n; i++) {
    const [p, u, v] = [line[i], line[(i + n - 6) % n], line[(i + 6) % n]]
    tree--, lamp--, cart--, ride--
    // the coast has no kerb, and corners are kept clear
    if (L.seaside(p, 3) || p.z > L.CREEK.z1 - 3) continue
    const bend = Math.abs(Math.sin(Math.atan2(v.z - p.z, v.x - p.x) - Math.atan2(p.z - u.z, p.x - u.x)))
    if (bend > 0.12 || k.ways.some((w) => Math.hypot(w.x - p.x, w.z - p.z) < w.r + 0.6) || L.blocked(p.x, p.z, 0.4)) continue
    const at = new Here(p.x, p.z, Math.atan2(v.z - u.z, v.x - u.x) + HALF)
    if (lamp <= 0) {
      lamp = 27
      tree = Math.max(tree, 3)
      k.put('lamp', p.x, p.z, at.a)
      if (wires && post && Math.hypot(post.x - p.x, post.z - p.z) < 34) for (const [d, sag] of [[0, 0.9], [0.25, 1.3], [-0.2, 1.1]]) k.wire(post.x + d, 7.6 - sag * 0.4, post.z, p.x + d, 7.6 - sag * 0.4, p.z, sag)
      post = p
    } else if (carts && cart <= 0 && tree > 2 && lamp > 2) {
      cart = carts * k.between(0.7, 1.4)
      tree = Math.max(tree, 4)
      const c = at.from(-0.25, 0, Math.PI)
      k.put(k.pick(['chai', 'vada', 'fruit', 'coconut'] as const), c.x, c.z, c.a)
      k.stay(c.at(-0.75, 0.2).x, c.at(-0.75, 0.2).z, c.a, 'serve')
      for (const l of [-0.6, 0.5]) if (k.r() < 0.75) k.stay(c.at(1.1, l).x, c.at(1.1, l).z, c.a + Math.PI, 'sip')
      i += 2
    } else if (tree <= 0 && lamp > 2) {
      tree = each * k.between(0.75, 1.3)
      const kind = k.pick(trees)
      k.put(kind, p.x, p.z, undefined, { s: kind === 'rain' ? k.between(0.75, 0.95) : k.between(0.85, 1.2), tall: k.between(1, 1.25), tone: k.pick(['#ffffff', '#f3e6b8', '#d8e8b4', '#ffe0a0']) })
    } else if (park.length && ride <= 0 && tree > 4 && lamp > 4) {
      ride = k.between(18, 30)
      const kind = k.pick(park)
      const many = kind === 'scooter' || kind === 'bike' ? 4 : 1
      for (let j = 0; j < many; j++) {
        const c = at.from(-0.5, j * 0.85)
        k.put(k.r() < 0.5 && many > 1 ? 'bike' : kind, c.x, c.z, many > 1 ? at.a + 0.35 : at.a + HALF)
      }
      tree = Math.max(tree, 5)
      i += many
    }
  }
}
