import * as C from './city'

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
for (const b of [...C.SOLID, ...C.FURNITURE]) {
  const [c, s] = [Math.cos(b.a ?? 0), Math.sin(b.a ?? 0)]
  const [w, d] = [b.w / 2 + BODY, b.d / 2 + BODY]
  const [rx, rz] = [Math.abs(c) * w + Math.abs(s) * d, Math.abs(s) * w + Math.abs(c) * d]
  for (let j = row(b.z - rz); j < row(b.z + rz); j++)
    for (let i = col(b.x - rx); i < col(b.x + rx); i++) {
      const [x, z] = [X + (i + 0.5) * CELL - b.x, Z + (j + 0.5) * CELL - b.z]
      if (Math.abs(x * c + z * s) < w && Math.abs(z * c - x * s) < d) grid[j * W + i] = WALL
    }
}
for (const p of C.POSTS) {
  const r = p.r + BODY
  for (let j = row(p.z - r); j < row(p.z + r); j++) {
    const half = Math.sqrt(Math.max(0, r * r - (Z + (j + 0.5) * CELL - p.z) ** 2))
    grid.fill(WALL, j * W + col(p.x - half), j * W + col(p.x + half))
  }
}
{
  // the fence along the maidan
  const M = C.MAIDAN
  for (let j = row(M.z1 - BODY); j < row(M.z1 + BODY); j++) grid.fill(WALL, j * W + col(M.x1 - BODY), j * W + col(M.x2 + BODY))
}

export function under(x: number, z: number) {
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
