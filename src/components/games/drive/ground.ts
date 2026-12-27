import * as C from './city'
import * as L from './land'
import { clamp } from '../shared/rand'

/* What is underfoot, on a grid of quarter metres: used by everybody who walks. */

export const [WALL, PATH, ROAD] = [0, 1, 2]
const CELL = 0.25
const [X, Z] = [-12, C.NORTH - 1]
const W = Math.ceil((C.EAST + 1 - X) / CELL)
const H = Math.ceil((C.SOUTH + 1 - Z) / CELL)
const grid = new Uint8Array(W * H)
/** Half a person, so that a free cell means free for a whole body. */
const BODY = 0.27

const row = (z: number) => Math.min(H, Math.max(0, Math.round((z - Z) / CELL)))
const col = (x: number) => Math.min(W, Math.max(0, Math.round((x - X) / CELL)))

function fill(line: C.P[], v: number) {
  for (let j = 0; j < H; j++) {
    const z = Z + (j + 0.5) * CELL
    const hits: number[] = []
    for (let i = 0; i < line.length; i++) {
      const [a, b] = [line[i], line[(i + 1) % line.length]]
      if (a.z > z !== b.z > z) hits.push(a.x + ((b.x - a.x) * (z - a.z)) / (b.z - a.z))
    }
    hits.sort((a, b) => a - b)
    for (let k = 0; k + 1 < hits.length; k += 2) grid.fill(v, j * W + col(hits[k]), j * W + col(hits[k + 1]))
  }
}

for (let j = 0; j < H; j++) {
  const z = Z + (j + 0.5) * CELL
  if (z > C.NORTH + 0.6 && z < C.SOUTH - 0.6) grid.fill(ROAD, j * W + col(C.coast(z) + 0.75 + BODY), j * W + col(C.EAST - 0.7))
}
for (const p of [...C.PLOTS, ...C.PROMENADE, C.OUTSKIRTS]) fill(p, PATH)
// painted over again: the wall along the sea, the edge of the map
for (let j = 0; j < H; j++) {
  const z = Z + (j + 0.5) * CELL
  if (z < C.NORTH + 0.6 || z > C.SOUTH - 0.6) grid.fill(WALL, j * W, (j + 1) * W)
  else {
    grid.fill(WALL, j * W, j * W + col(C.coast(z) + 0.75 + BODY))
    grid.fill(WALL, j * W + col(C.EAST - 0.7), (j + 1) * W)
  }
}
const stamp = (b: C.Box) => {
  const [c, s] = [Math.cos(b.a ?? 0), Math.sin(b.a ?? 0)]
  const [w, d] = [b.w / 2 + BODY, b.d / 2 + BODY]
  const [rx, rz] = [Math.abs(c) * w + Math.abs(s) * d, Math.abs(s) * w + Math.abs(c) * d]
  for (let j = row(b.z - rz); j < row(b.z + rz); j++)
    for (let i = col(b.x - rx); i < col(b.x + rx); i++) {
      const [x, z] = [X + (i + 0.5) * CELL - b.x, Z + (j + 0.5) * CELL - b.z]
      if (Math.abs(x * c + z * s) < w && Math.abs(z * c - x * s) < d) grid[j * W + i] = WALL
    }
}
[...C.SOLID, ...C.FURNITURE].forEach(stamp)
const dot = (p: C.P & { r: number }) => {
  const r = p.r + BODY
  for (let j = row(p.z - r); j < row(p.z + r); j++) {
    const half = Math.sqrt(Math.max(0, r * r - (Z + (j + 0.5) * CELL - p.z) ** 2))
    grid.fill(WALL, j * W + col(p.x - half), j * W + col(p.x + half))
  }
}
C.POSTS.forEach(dot)
{
  // the fence along the maidan
  const M = C.MAIDAN
  for (let j = row(M.z1 - BODY); j < row(M.z1 + BODY); j++) grid.fill(WALL, j * W + col(M.x1 - BODY), j * W + col(M.x2 + BODY))
}

export function under(x: number, z: number) {
  if (z < C.NORTH) return beyond(x, z)
  const i = Math.floor((x - X) / CELL)
  const j = Math.floor((z - Z) / CELL)
  return i < 0 || j < 0 || i >= W || j >= H ? WALL : grid[j * W + i]
}

/** Spots with somebody standing in them for a while. Others walk round. */
const busy = new Uint8Array(W * H)
export function stand(x: number, z: number, here: boolean) {
  const r = 0.5
  for (let j = row(z - r); j < row(z + r); j++) {
    const half = Math.sqrt(Math.max(0, r * r - (Z + (j + 0.5) * CELL - z) ** 2))
    for (let i = col(x - half); i < col(x + half); i++) busy[j * W + i] += here ? 1 : -1
  }
}
export function taken(x: number, z: number) {
  const i = Math.floor((x - X) / CELL)
  const j = Math.floor((z - Z) / CELL)
  return i >= 0 && j >= 0 && i < W && j < H && busy[j * W + i] > 0
}

/* ---------- where people walk ---------- */

export interface Node extends C.P {
  id: number
  /** How far to either side of this point there is room. */
  room: number
  out: Step[]
}
export interface Step {
  to: Node
  /** Metres from this node to the kerb, when the way is across a road. */
  kerb: number
}
export const NODES: Node[] = []
const node = (x: number, z: number, room: number) => {
  const n: Node = { id: NODES.length, x, z, room, out: [] }
  NODES.push(n)
  return n
}
const join = (a: Node, b: Node, kerb = 0) => {
  a.out.push({ to: b, kerb })
  b.out.push({ to: a, kerb })
}
/** A footpath from one node to another, with stops along the way. */
const walk = (a: Node, b: Node, at: (t: number) => C.P, room: number) => {
  const n = Math.max(1, Math.round(Math.hypot(b.x - a.x, b.z - a.z) / 11))
  let last = a
  for (let i = 1; i < n; i++) {
    const p = at(i / n)
    const q = node(p.x, p.z, room)
    join(last, q)
    last = q
  }
  join(last, b)
}
const straight = (a: C.P, b: C.P) => (t: number) => ({ x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t })

const SIDE_A = 9.35
const SIDE_S = 8.5
const PROM = 2.6
/** Corners by column, street and side. Columns: the seafront, the town side of Marine Drive, then both sides of each avenue. */
const corner: Node[][] = []
const COLS = 2 + C.AVENUES.length * 2
for (let c = 0; c < COLS; c++) {
  corner.push([])
  for (const s of C.STREETS)
    for (const o of [-1, 1]) {
      const z = s + o * SIDE_S
      const x = c === 0 ? C.coast(z) + PROM : c === 1 ? C.townKerb(z) + 2.3 : C.AVENUES[(c - 2) >> 1] + (c % 2 ? SIDE_A : -SIDE_A)
      corner[c].push(node(x, z, 0.5))
    }
}
const N = C.STREETS.length
for (let c = 0; c < COLS; c++)
  for (let k = 0; k < N; k++) {
    const [up, down] = [corner[c][k * 2], corner[c][k * 2 + 1]]
    // over the street, or straight on where no street comes in
    const mouth = c === 0 && C.MOUTHS.includes(C.STREETS[k])
    if (mouth) join(up, down, SIDE_S - C.LINK_HALF - 0.75)
    else if (c === 0 || c === COLS - 1) join(up, down)
    else join(up, down, SIDE_S - C.KERB_S - 0.55)
    if (k + 1 === N) continue
    const next = corner[c][k * 2 + 2]
    // no way through past the yard
    if (k === 2 && (c === 5 || c === 6)) continue
    const curve = c === 0 ? (t: number) => { const z = down.z + (next.z - down.z) * t; return { x: C.coast(z) + PROM, z } } : c === 1 ? (t: number) => { const z = down.z + (next.z - down.z) * t; return { x: C.townKerb(z) + 2.3, z } } : straight(down, next)
    walk(down, next, curve, c === 0 ? 1.1 : c === 1 ? 0.9 : c === COLS - 1 ? 1 : 0.55)
  }
for (let j = 0; j < N * 2; j++) {
  const edge = j === 0 || j === N * 2 - 1
  // over Marine Drive and the avenues
  for (let c = 0; c < COLS; c += 2) {
    const [a, b] = [corner[c][j], corner[c + 1][j]]
    if (edge) walk(a, b, straight(a, b), 0.8)
    else if (c === 0) join(a, b, C.seaKerb(a.z) - a.x - 0.55)
    else join(a, b, SIDE_A - C.KERB_A - 0.55)
  }
  for (let c = 1; c < COLS - 1; c += 2) walk(corner[c][j], corner[c + 1][j], straight(corner[c][j], corner[c + 1][j]), 0.8)
}
const TOWN = NODES.length

/* ---------- and the rest of the city ---------- */

/* The same again for everything north of the creek, on a coarser grid. It is drawn up once the districts are
   standing, because only they know where their walls and trees went. */
const STEP = 0.4
const [X2, Z2, W2, H2] = [-130, L.END - 8, Math.ceil(1090 / STEP), Math.ceil((C.NORTH - L.END + 8) / STEP)]
let plan: Uint8Array | null = null
function beyond(x: number, z: number) {
  const [i, j] = [Math.floor((x - X2) / STEP), Math.floor((z - Z2) / STEP)]
  if (!plan || i < 0 || j < 0 || i >= W2 || j >= H2) return WALL
  return plan[j * W2 + i]
}

/** Work out where people can walk in the suburbs, and the ways they go. */
export function pave() {
  const map = (plan = new Uint8Array(W2 * H2))
  const [ci, cj] = [(x: number) => clamp(Math.round((x - X2) / STEP), 0, W2), (z: number) => clamp(Math.round((z - Z2) / STEP), 0, H2)]
  for (let j = 0; j < H2; j++) {
    const z = Z2 + (j + 0.5) * STEP
    if (z > L.CREEK.z1 || z < L.END) continue
    const road = (x1: number, x2: number) => map.fill(ROAD, j * W2 + ci(x1), j * W2 + ci(x2))
    // the hills are neither road nor pavement
    if (z > -924 || z < L.GHOD + L.WIDE) road(L.west(z) + 2, L.east(z) - 2)
    else {
      road(L.west(z) + 2, z < -1606 ? 298 : 222)
      road(690, L.east(z) - 2)
    }
    for (const b of L.BLOCKS) if (z > b.z1 && z < b.z2) map.fill(PATH, j * W2 + ci(b.w(z) + 0.3), j * W2 + ci(b.e(z) - 0.3))
  }
  const disc = (x: number, z: number, r: number, v: number) => {
    for (let j = cj(z - r); j < cj(z + r); j++) {
      const half = Math.sqrt(Math.max(0, r * r - (Z2 + (j + 0.5) * STEP - z) ** 2))
      map.fill(v, j * W2 + ci(x - half), j * W2 + ci(x + half))
    }
  }
  for (const p of L.PARK_ROADS.flatMap((l) => L.even(l, 2))) if (p.x > 222) disc(p.x, p.z, L.PARK_HALF, PATH)
  for (const c of L.CLEARINGS) if (c.cab) disc(c.x, c.z, c.r, PATH)
  for (const b of L.solids) {
    const [c, s] = [Math.cos(b.a ?? 0), Math.sin(b.a ?? 0)]
    const [w, d] = [b.w / 2 + BODY, b.d / 2 + BODY]
    const [rx, rz] = [Math.abs(c) * w + Math.abs(s) * d, Math.abs(s) * w + Math.abs(c) * d]
    for (let j = cj(b.z - rz); j < cj(b.z + rz); j++) {
      if (!b.a) {
        map.fill(WALL, j * W2 + ci(b.x - w), j * W2 + ci(b.x + w))
        continue
      }
      for (let i = ci(b.x - rx); i < ci(b.x + rx); i++) {
        const [x, z] = [X2 + (i + 0.5) * STEP - b.x, Z2 + (j + 0.5) * STEP - b.z]
        if (Math.abs(x * c + z * s) < w && Math.abs(z * c - x * s) < d) map[j * W2 + i] = WALL
      }
    }
  }
  L.POSTS.all((p) => disc(p.x, p.z, p.r + BODY, WALL))
  // and whatever was put up round the edges of the old town
  for (const b of L.solids) if (b.z > C.NORTH) stamp(b)
  L.POSTS.all((p) => void (p.z > C.NORTH && dot(p)))

  NODES.length = TOWN
  const free = (x: number, z: number) => [[0, 0], [0.5, 0], [-0.5, 0], [0, 0.5], [0, -0.5], [0.9, 0], [-0.9, 0], [0, 0.9], [0, -0.9]].map(([u, v]) => ({ x: x + u, z: z + v })).find((p) => beyond(p.x, p.z) === PATH)
  const path = (line: C.P[], room: number, round = false) => {
    let [first, last]: (Node | null)[] = [null, null]
    line.forEach((p, i) => {
      const at = free(p.x, p.z)
      const n = at ? node(at.x, at.z, room) : null
      if (n && last) join(last, n)
      if (i === 0) first = n
      last = n
    })
    if (round && first && last && first !== last) join(last, first)
  }
  const rings = new Map<L.Block, [number, number]>()
  for (const b of L.BLOCKS) {
    if (b.id === 'juhu-beach') continue
    const from = NODES.length
    path(L.even(L.outline(b, -2.9, 1.5), 10.5, true), 0.45, true)
    rings.set(b, [from, NODES.length])
  }
  // along the sand, and up through the forest
  path(Array.from({ length: 41 }, (_, i) => ({ x: L.west(-455 - i * 11) + 21, z: -455 - i * 11 })), 3)
  const wood = L.even(L.FOREST_ROAD, 11, true)
  path(wood.map((p, i) => {
    const [a, b] = [wood[(i + wood.length - 1) % wood.length], wood[(i + 1) % wood.length]]
    const l = Math.hypot(b.x - a.x, b.z - a.z) || 1
    return { x: p.x + ((b.z - a.z) / l) * 3.9, z: p.z - ((b.x - a.x) / l) * 3.9 }
  }), 0.4, true)

  // over the road wherever there are stripes to do it on
  for (const c of L.CROSSINGS) {
    const near = (x: number, z: number) => {
      const b = L.BLOCKS.find((q) => z > q.z1 && z < q.z2 && x > q.w(z) && x < q.e(z))
      const span = b && rings.get(b)
      if (!span || beyond(x, z) !== PATH) return null
      let [best, d] = [null as Node | null, 11]
      for (let i = span[0]; i < span[1]; i++) {
        const e = Math.hypot(NODES[i].x - x, NODES[i].z - z)
        if (e < d) [best, d] = [NODES[i], e]
      }
      if (!best) return null
      const n = node(x, z, 0.4)
      join(n, best)
      return n
    }
    const OUT = 2.6
    const mid = (z: number) => (c.ns.p.length > 2 ? L.shoreRoad(z) : c.x)
    const at = [-1, 1].map((sx) => [-1, 1].map((sz) => {
      const z = c.z + sz * (c.ew.half + OUT)
      return near(mid(z) + sx * (c.ns.half + OUT), z)
    }))
    for (const i of [0, 1]) {
      if (c.ns.half < 9 && at[0][i] && at[1][i]) join(at[0][i]!, at[1][i]!, OUT - 0.55)
      if (c.ew.half < 9 && at[i][0] && at[i][1]) join(at[i][0]!, at[i][1]!, OUT - 0.55)
    }
  }
}
