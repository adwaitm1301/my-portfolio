import { rng } from '../shared/rand'
import * as C from './city'
import * as L from './land'
import { BURROW, deckAt, HARBOUR_LONG, HARBOUR_STOPS, harbourAt, LOCALS, LONG, METROS, stretch } from './network'
import type { View } from './scene'
import type { Stock } from './site'

/* The map. It is drawn from the numbers the town itself is built from, so the two always agree. */

type P = C.P
export type Plan = Pick<Stock, 'floors' | 'water'>
export interface Me extends P {
  /** The way to the next stop. */
  way?: P[] | null
  a: number
}

/** What is on it, in metres. North is up. */
export const VIEW = { x: -230, z: -1862, size: 2162 }
/** Pixels to the metre for the small one in the corner. */
export const SCALE = 1.1
const [INK, PAPER, GOLD, SEA, LAND, GREEN, ROAD] = ['#16131c', '#fff5e2', '#ffc21f', '#5f6fb5', '#cdb6b6', '#9fb57e', '#3a3247']
const FLOOR = { grass: GREEN, sand: '#e3cfa6', asphalt: '#5a5068', paving: '#d9c7c2', plaster: '#d9c7c2' }

const NAMES: [name: string, x: number, z: number, sea?: boolean][] = [
  ['South Mumbai', 215, 256, true],
  ['Arabian Sea', -120, 40, true],
  ['Mumbai Harbour', 780, 150, true],
  ['Thane Creek', 1040, -1010, true],
  ['Vasai Creek', 470, -1832, true],
  ['Bandra', 45, -348],
  ['BKC', 300, -412],
  ['Juhu', -14, -560],
  ['Andheri', 288, -770],
  ['Kurla', 448, -628],
  ['Powai', 528, -770],
  ['Goregaon', 92, -990],
  ['Malad', 92, -1106],
  ['Kandivali', 92, -1236],
  ['Borivali', 60, -1384],
  ['Dahisar', 96, -1462],
  ['Mira Road', 66, -1556],
  ['Bhayandar', 64, -1692],
  ['National Park', 418, -1240],
  ['Mulund', 828, -1078],
  ['Thane', 850, -1330],
  ['Manpada', 850, -1562],
  ['Hiranandani Estate', 850, -1726],
  ['Eastern Express Highway', 640, -640, true],
  ['Navi Mumbai', 1480, -470],
]

/** The hills, lit from the north-west. */
function relief() {
  const { x, z, nx, nz, step } = L.GRID
  const cv = document.createElement('canvas')
  ;[cv.width, cv.height] = [nx, nz]
  const g = cv.getContext('2d')!
  const img = g.createImageData(nx, nz)
  for (let j = 0; j < nz; j++)
    for (let i = 0; i < nx; i++) {
      const [px, pz] = [x + i * step, z + j * step]
      const h = L.hill(px, pz)
      const lit = L.hill(px + step, pz) + L.hill(px, pz + step) - 2 * h
      const at = (j * nx + i) * 4
      img.data.fill(lit > 0 ? 255 : 0, at, at + 3)
      img.data[at + 3] = Math.min(105, Math.abs(lit) * 17)
    }
  g.putImageData(img, 0, 0)
  return cv
}

/** The whole of it, `scale` pixels to the metre. Names are left out unless there is a font to write them in. */
export function paint(scale: number, plan: Plan, font = '') {
  const cv = document.createElement('canvas')
  cv.width = cv.height = Math.round(VIEW.size * scale)
  const g = cv.getContext('2d')!
  g.fillStyle = SEA
  g.fillRect(0, 0, cv.width, cv.height)
  // from here on everything is in metres
  g.setTransform(scale, 0, 0, scale, -VIEW.x * scale, -VIEW.z * scale)
  g.lineJoin = 'round'
  const trace = (p: P[]) => {
    g.beginPath()
    for (const k of p) g.lineTo(k.x, k.z)
  }
  const shape = (p: P[], color: string) => {
    trace(p)
    g.fillStyle = color
    g.fill()
  }
  const line = (p: P[], wide: number, color = ROAD) => {
    trace(p)
    g.strokeStyle = color
    g.lineWidth = wide
    g.stroke()
  }
  const disc = (x: number, z: number, r: number, color: string) => {
    g.fillStyle = color
    g.beginPath()
    g.arc(x, z, r, 0, 7)
    g.fill()
  }
  const oval = (x: number, z: number, rx: number, rz: number, color: string) => {
    g.fillStyle = color
    g.beginPath()
    g.ellipse(x, z, rx, rz, 0, 0, 7)
    g.fill()
  }
  const down = (z1: number, z2: number, f: (z: number) => number) => {
    const n = Math.ceil(Math.abs(z2 - z1) / 6)
    return Array.from({ length: n + 1 }, (_, i) => z1 + ((z2 - z1) * i) / n).map((z) => ({ x: f(z), z }))
  }

  /* the ground */
  const suburbs = [...down(L.CREEK.z1, L.END, L.west), ...down(L.END, L.CREEK.z1, L.east)]
  shape([...down(C.NORTH, C.SOUTH, C.coast), { x: C.EAST, z: C.SOUTH }, { x: C.EAST, z: C.NORTH }], LAND)
  shape(suburbs, LAND)
  shape([...down(160, -1400, L.shore), { x: 1760, z: -1400 }, { x: 1760, z: 160 }], GREEN)
  shape([{ x: 1282, z: -1307 }, { x: 1482, z: -1307 }, { x: 1482, z: -583 }, { x: 1282, z: -583 }], LAND)
  shape([...down(-436, -924, L.west), ...down(-924, -436, L.dune)], FLOOR.sand)
  shape([{ x: L.RING - L.EASTERN.wide, z: L.TURN }, { x: L.RING + L.EASTERN.wide, z: L.TURN }, { x: L.RING + L.EASTERN.wide, z: L.EASTERN.z2 }, { x: L.RING - L.EASTERN.wide, z: L.EASTERN.z2 }], GREEN)
  const isle = L.ISLAND
  oval(isle.x, isle.z, isle.rx, isle.rz, GREEN)
  g.save()
  trace(suburbs)
  g.clip()
  g.fillStyle = GREEN
  g.fillRect(222, -1606, 468, 682)
  g.fillRect(298, -1741, 392, 136)
  const r = rng(12)
  g.globalAlpha = 0.5
  for (let i = 0; i < 2600; i++) {
    const [x, z] = [222 + r() * 500, -1742 + r() * 812]
    if (L.hill(x, z) > 0.6 && L.trail(x, z, 12).d > 10) disc(x, z, 2.4 + r() * 2.4, '#7f9b61')
  }
  g.globalAlpha = 1
  const { GRID } = L
  g.drawImage(relief(), GRID.x - GRID.step / 2, GRID.z - GRID.step / 2, GRID.nx * GRID.step, GRID.nz * GRID.step)
  g.restore()
  for (const f of plan.floors) shape(f.p, FLOOR[f.kind])
  for (const w of plan.water) shape(w.p, '#7488cc')
  const M = C.MAIDAN
  shape([{ x: M.x1, z: M.z1 }, { x: M.x2, z: M.z1 }, { x: M.x2, z: M.z2 }, { x: M.x1, z: M.z2 }], GREEN)

  /* the railway, and the roads over it */
  const { FENCE, TRACKS, HEAD, FOOT } = C.STATION_YARD
  g.fillStyle = '#e9dcc4'
  g.fillRect(FENCE, HEAD, TRACKS[TRACKS.length - 1] - FENCE + 12, FOOT - HEAD)
  for (const x of TRACKS) line([{ x, z: FOOT - 9 }, { x, z: L.PORTAL }], 2, '#8a5a44')
  for (const z of C.STREETS) line([{ x: C.marine(z), z }, { x: C.AVENUES[C.AVENUES.length - 1], z }], 12)
  for (const x of C.AVENUES) line([{ x, z: -241 }, { x, z: 211 }], 14)
  line(C.DRIVE, 14)
  line(C.LINK, 14)
  for (const road of L.ROADS) line(road.p, road.half * 2)
  for (const r of L.SOUTHWARD) line([{ x: r.x, z: r.z1 }, { x: r.x, z: r.z2 }], r.half * 2)
  for (const p of L.PARK_ROADS) line(p, L.PARK_HALF * 2)
  line([{ x: 518, z: L.EASTWAY }, { x: L.ROUND.x - L.ROUND.r, z: L.EASTWAY }], 20)
  line(Array.from({ length: 49 }, (_, i) => ({ x: L.ROUND.x + Math.cos(i * 0.131) * L.ROUND.r, z: L.ROUND.z + Math.sin(i * 0.131) * L.ROUND.r })), L.ROUND.half * 2)

  /* every building */
  g.fillStyle = '#a8919a'
  for (const b of [...C.SOLID, ...L.solids]) {
    if (b.h < 2.4 || Math.min(b.w, b.d) < 2.6) continue
    const [c, s] = [Math.cos(b.a ?? 0), Math.sin(b.a ?? 0)]
    trace([[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, v]) => ({ x: b.x + (u * b.w * c - v * b.d * s) / 2, z: b.z + (u * b.w * s + v * b.d * c) / 2 })))
    g.fill()
  }
  disc(C.STADIUM.x, C.STADIUM.z, 25, '#a8919a')
  disc(C.STADIUM.x, C.STADIUM.z, 14, GREEN)

  /* the railway and the metro */
  for (const [x, z1, z2] of [[387.5, 38, L.PORTAL], [704.2, L.TUNNELS.s, L.TUNNELS.n], [-71, BURROW, L.END]]) {
    line([{ x, z: z1 }, { x, z: z2 }], 5, INK)
    g.setLineDash([9, 9])
    line([{ x, z: z1 }, { x, z: z2 }], 2.6, PAPER)
    g.setLineDash([])
  }
  const over = Array.from({ length: Math.ceil(HARBOUR_LONG / 12) + 1 }, (_, i) => harbourAt(i * 12))
  line(over, 7, PAPER)
  line(over, 4, '#c8920f')
  for (const { s } of HARBOUR_STOPS.slice(1)) {
    const p = harbourAt(s)
    disc(p.x, p.z, 7, INK)
    disc(p.x, p.z, 4.3, PAPER)
  }
  const ring = stretch(0, LONG, 12)
  line(ring, 7, PAPER)
  line(ring, 4, '#12897f')
  for (const l of [...LOCALS.slice(1), METROS[0]])
    l.halts.forEach((h, i) => {
      const metro = l.kind === 'metro'
      const p = metro ? deckAt(l.s[i]) : l.place(l.s[i])
      const [x, r] = [metro ? p.x : p.z < L.PORTAL ? (p.x > 0 ? 704.2 : -71) : 387.5, h.id === 'CSMT' ? 11 : 7]
      disc(x, p.z, r, INK)
      disc(x, p.z, r * 0.62, metro ? PAPER : GOLD)
    })

  if (font) {
    g.setTransform(1, 0, 0, 1, 0, 0)
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    const size = cv.width / 58
    for (const [name, x, z, sea] of NAMES) {
      g.font = `${sea ? 500 : 700} ${size}px ${font}, sans-serif`
      const [px, pz] = [(x - VIEW.x) * scale, (z - VIEW.z) * scale]
      if (!sea) {
        g.strokeStyle = 'rgba(255, 245, 226, 0.85)'
        g.lineWidth = size / 3.2
        g.strokeText(name, px, pz)
      }
      g.fillStyle = sea ? PAPER : INK
      g.fillText(name, px, pz)
    }
  }
  return cv
}

const cab = (g: CanvasRenderingContext2D, x: number, y: number, a: number, s: number, color: string) => {
  g.save()
  g.translate(x, y)
  g.rotate(a)
  g.scale(s, s)
  g.beginPath()
  for (const [u, v] of [[18, 0], [-13, 12], [-7, 0], [-13, -12]]) g.lineTo(u, v)
  g.closePath()
  g.fillStyle = color
  g.strokeStyle = INK
  g.lineWidth = 4
  g.fill()
  g.stroke()
  g.restore()
}
const pin = (g: CanvasRenderingContext2D, x: number, y: number, r: number, color: string, edge: number) => {
  g.beginPath()
  g.arc(x, y, r, 0, 7)
  g.fillStyle = color
  g.strokeStyle = INK
  g.lineWidth = edge
  g.fill()
  g.stroke()
}
const waiting = (v: View | null) => (v?.fare ? [] : C.FARES.filter((k) => !v?.done.includes(k.id)))

/** The way to the next stop, in yellow. */
function trail(g: CanvasRenderingContext2D, way: P[] | null | undefined, at: (p: P) => [number, number], wide: number) {
  if (!way) return
  g.beginPath()
  way.forEach((p, i) => (i ? g.lineTo(...at(p)) : g.moveTo(...at(p))))
  g.lineCap = g.lineJoin = 'round'
  for (const [color, w] of [[INK, wide * 1.7], [GOLD, wide]] as const) {
    g.strokeStyle = color
    g.lineWidth = w
    g.stroke()
  }
}

/** The one in the corner: whatever is around the cab. */
export function corner(cv: HTMLCanvasElement, base: HTMLCanvasElement, me: Me, seen: ReadonlySet<string>, v: View | null) {
  const g = cv.getContext('2d')
  if (!g) return
  const half = cv.width / 2
  const zoom = 1.4
  const r = (half / zoom) * SCALE
  g.fillStyle = SEA
  g.fillRect(0, 0, cv.width, cv.height)
  g.drawImage(base, (me.x - VIEW.x) * SCALE - r, (me.z - VIEW.z) * SCALE - r, r * 2, r * 2, 0, 0, cv.width, cv.height)
  trail(g, me.way, (p) => [half + (p.x - me.x) * zoom, half + (p.z - me.z) * zoom], 8)
  for (const l of C.LANDMARKS) {
    const [x, y] = [(l.x - me.x) * zoom, (l.z - me.z) * zoom]
    if (Math.max(Math.abs(x), Math.abs(y)) < half + 8) pin(g, half + x, half + y, 7, seen.has(l.name) ? GOLD : PAPER, 3.5)
  }
  for (const [i, k] of waiting(v).entries()) {
    // off the edge? show it on the rim
    const [x, y] = [(k.at.x - me.x) * zoom, (k.at.z - me.z) * zoom].map((n) => Math.max(16, Math.min(cv.width - 16, half + n)))
    // only the next one is worth pointing at from far away
    if (!i || Math.max(Math.abs(x - half), Math.abs(y - half)) < half - 17) pin(g, x, y, i ? 9 : 14, k.color, 4)
  }
  cab(g, half, half, me.a, 1, GOLD)
}

/** The big one. `spot` is whatever is being pointed at. */
export function sheet(cv: HTMLCanvasElement, base: HTMLCanvasElement, me: Me, seen: ReadonlySet<string>, v: View | null, spot: (P & { name: string }) | null, font: string) {
  const g = cv.getContext('2d')
  if (!g) return
  const k = cv.width / VIEW.size
  const at = (p: P): [number, number] => [(p.x - VIEW.x) * k, (p.z - VIEW.z) * k]
  const unit = cv.width / 700
  g.drawImage(base, 0, 0)
  for (const l of C.LANDMARKS) pin(g, ...at(l), 4.2 * unit, seen.has(l.name) ? GOLD : PAPER, 1.8 * unit)
  trail(g, me.way, at, 3.4 * unit)
  for (const [i, f] of waiting(v).entries()) pin(g, ...at(f.at), (i ? 4.6 : 8) * unit, f.color, 1.8 * unit)
  cab(g, ...at(me), me.a, 0.6 * unit, '#ff4d2e')
  if (!spot) return
  const [x, y] = at(spot)
  pin(g, x, y, 7 * unit, GOLD, 2.4 * unit)
  g.font = `700 ${14 * unit}px ${font}, sans-serif`
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  const wide = g.measureText(spot.name).width + 18 * unit
  const [left, top] = [Math.max(4, Math.min(cv.width - wide - 4, x - wide / 2)), y > 44 * unit ? y - 38 * unit : y + 12 * unit]
  g.fillStyle = INK
  g.beginPath()
  g.roundRect(left, top, wide, 26 * unit, 7 * unit)
  g.fill()
  g.fillStyle = PAPER
  g.fillText(spot.name, left + wide / 2, top + 13.5 * unit)
}
