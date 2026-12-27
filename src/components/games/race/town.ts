import * as THREE from 'three'
import type { House } from '../shared/house'
import { house } from '../shared/house'
import type { Surface } from '../shared/look'
import { place } from '../shared/models'
import type { Rand } from '../shared/rand'
import { room, type Site } from './dress'
import { LANE, plot, type Paving } from './ground'
import type { Raised } from './land'

const WARM = ['#fff0d6', '#ffe0c2', '#f6d9b8', '#ffd3bd', '#fff3c9', '#f3e6d4']
const COOL = ['#ffffff', '#ffe9da', '#dfe8ff', '#e9eef4']
const TILES = ['#b5694a', '#a85c40', '#c07a56', '#9b958c']
/** Lights along the top of a tower. */
const CROWN = ['#ffd592', '#7fcbff', '#ffd592', '#ff9d5c', '#b99bff', '#8ff0d8']
const FLOOR = 3.2

/** Four walls of windows, each cut from another part of the picture. `lean` lowers the roof towards one side. */
function walls(b: Raised, on: Surface, x: number, z: number, w: number, d: number, y1: number, y2: number, tone: string, r: Rand, lean = 0) {
  const [x1, x2, z1, z2] = [x - w / 2, x + w / 2, z - d / 2, z + d / 2]
  const rows = Math.max(1, Math.round((y2 - y1) / FLOOR))
  const top = (px: number) => y2 - (px > x ? lean : 0)
  b.on(on)
  for (const [px, pz, qx, qz, n] of [
    [x1, z2, x2, z2, w],
    [x2, z1, x1, z1, w],
    [x2, z2, x2, z1, d],
    [x1, z1, x1, z2, d],
  ]) {
    const cols = Math.max(1, Math.round(n / FLOOR))
    const [u, v] = [Math.floor(r() * 4) / 4, Math.floor(r() * 4) / 4]
    const h = (px: number) => v + (rows / 4) * ((top(px) - y1) / (y2 - y1))
    b.quad([[px, y1, pz], [qx, y1, qz], [qx, top(qx), qz], [px, top(px), pz]], tone, [[u, v], [u + cols / 4, v], [u + cols / 4, h(qx)], [u, h(px)]])
  }
}

/** A building on sloping ground, its foot at the lowest corner. Far from the road it is only walls and a roof. */
export function block(b: Raised, h: House, base: number, near: boolean, r: Rand, paint?: string) {
  b.lift = base
  if (near) {
    house(b, h, r, false)
    b.lift = 0
    return
  }
  const top = 0.4 + Math.max(1, Math.round(h.h / FLOOR)) * FLOOR
  const deco = h.kind === 'deco'
  const tone = paint ?? (deco ? WARM[h.tone % 6] : COOL[h.tone % 4])
  const [x1, x2, z1, z2] = [h.x - h.w / 2, h.x + h.w / 2, h.z - h.d / 2, h.z + h.d / 2]
  walls(b, deco ? 'faceA' : h.tone % 5 < 3 ? 'faceC' : 'faceB', h.x, h.z, h.w, h.d, 0.4, top, tone, r)
  b.on('plaster')
  if (deco && h.tone % 3) {
    // a hipped roof of clay tiles
    const ridge = h.w > h.d ? [h.w / 2 - h.d / 2, 0] : [0, h.d / 2 - h.w / 2]
    const y = top + Math.min(h.w, h.d) * 0.24
    const [a, c] = [
      [h.x - ridge[0], y, h.z - ridge[1]],
      [h.x + ridge[0], y, h.z + ridge[1]],
    ]
    const e = 0.5
    const p = [[x1 - e, top, z1 - e], [x2 + e, top, z1 - e], [x2 + e, top, z2 + e], [x1 - e, top, z2 + e]]
    const t = TILES[h.tone % 4]
    if (ridge[0]) b.quad([p[3], p[2], c, a], t).quad([p[1], p[0], a, c], t).quad([p[2], p[1], c, c], t).quad([p[0], p[3], a, a], t)
    else b.quad([p[2], p[1], a, c], t).quad([p[0], p[3], c, a], t).quad([p[1], p[0], a, a], t).quad([p[3], p[2], c, c], t)
  } else {
    b.box(h.x, top, h.z, h.w + 0.5, 0.7, h.d + 0.5, deco ? '#e9dcc6' : '#aeb2b8')
    b.box(h.x - h.w * 0.18, top + 0.7, h.z + h.d * 0.1, h.w * 0.3, 2.4, h.d * 0.32, tone)
  }
  b.lift = 0
}

/** A tall building: round, stepped, a pair of slabs, or one with a sloping top. Returns the height of its tip. */
function tower(b: Raised, x: number, z: number, w: number, d: number, h: number, base: number, r: Rand, glow: number) {
  const [kind, tone, skin] = [r(), COOL[Math.floor(r() * 4)], r() < 0.68 ? 'faceC' : 'faceB'] as const
  const light = CROWN[Math.floor(r() * CROWN.length)]
  const wall = ['#8f959e', '#a3a29d', '#7c828c'][Math.floor(r() * 3)]
  b.lift = base
  /** A line of light round the edge of a roof. */
  const rim = (cx: number, cz: number, l: number, q: number, y: number) => {
    if (r() > 0.72) return
    b.on('paint').finish(0.4, 0, glow)
    for (const e of [-1, 1]) b.box(cx, y, cz + (e * q) / 2, l + 0.5, 0.42, 0.24, light).box(cx + (e * l) / 2, y, cz, 0.24, 0.42, q + 0.5, light)
  }
  const roof = (cx: number, cz: number, l: number, q: number, y: number) => {
    b.on('plaster').box(cx, y, cz, l + 0.4, 0.5, q + 0.4, wall)
    rim(cx, cz, l, q, y + 0.1)
  }
  let tip = h
  if (h > 34) {
    // shops and a lobby, a little wider than what stands on them
    walls(b, 'faceB', x, z, w, d, 0, 6.4, '#ffe3b8', r)
    b.on('plaster').box(x, 6.4, z, w + 0.6, 0.6, d + 0.6, wall)
    w *= 0.86
    d *= 0.86
  }
  const foot = h > 34 ? 7 : 0
  if (kind < 0.22) {
    const R = Math.min(w, d) / 2
    const g = new THREE.CylinderGeometry(R, R, h - foot, 22, 1, true)
    const uv = g.getAttribute('uv')
    for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) * Math.round((R * 6.28) / FLOOR)) / 4, (uv.getY(i) * Math.round((h - foot) / FLOOR)) / 4)
    b.on('faceC').add(g, tone, place(x, foot + (h - foot) / 2, z))
    b.on('plaster').add(new THREE.CylinderGeometry(R + 0.25, R + 0.25, 0.7, 22), wall, place(x, h, z)).add(new THREE.CylinderGeometry(R * 0.55, R * 0.6, 4, 14), wall, place(x, h + 2, z))
    b.on('paint').finish(0.4, 0, glow).add(new THREE.CylinderGeometry(R + 0.35, R + 0.35, 0.5, 22, 1, true), light, place(x, h - 1.2, z))
    tip = h + 4
  } else if (kind < 0.52 && h > 26) {
    let y = foot
    for (const [k, up] of [[1, 0.5], [0.76, 0.82], [0.52, 1]]) {
      walls(b, skin, x, z, w * k, d * k, y, h * up, tone, r)
      roof(x, z, w * k, d * k, h * up)
      y = h * up
    }
    b.on('paint').finish(0.4, 0.7).add(new THREE.CylinderGeometry(0.08, 0.3, 12, 6), '#8d9097', place(x, h + 6, z))
    tip = h + 12
  } else if (kind < 0.74 && h > 26) {
    // two slabs, side by side, one shorter
    const [a, c] = w > d ? [w * 0.27, 0] : [0, d * 0.27]
    const [l, q] = w > d ? [w * 0.44, d] : [w, d * 0.44]
    walls(b, skin, x - a, z - c, l, q, foot, h, tone, r)
    roof(x - a, z - c, l, q, h)
    walls(b, skin, x + a, z + c, l, q, foot, h * 0.8, tone, r)
    roof(x + a, z + c, l, q, h * 0.8)
    b.on('plaster').box(x - a, h + 0.5, z - c, l * 0.5, 3, q * 0.4, wall)
    tip = h + 3.5
  } else if (kind < 0.88 && h > 26) {
    const lean = Math.min(h * 0.16, w * 0.6)
    walls(b, 'faceC', x, z, w, d, foot, h, tone, r, lean)
    const [x1, x2, z1, z2] = [x - w / 2 - 0.2, x + w / 2 + 0.2, z - d / 2 - 0.2, z + d / 2 + 0.2]
    b.on('plaster').quad([[x1, h + 0.1, z2], [x2, h - lean + 0.1, z2], [x2, h - lean + 0.1, z1], [x1, h + 0.1, z1]], wall)
    b.on('paint').finish(0.4, 0, glow).box(x1, h - 0.4, z, 0.3, 0.6, d + 0.6, light)
  } else {
    walls(b, skin, x, z, w, d, foot, h, tone, r)
    roof(x, z, w, d, h)
    b.on('plaster').box(x - w * 0.18, h + 0.5, z + d * 0.1, w * 0.34, 2.6, d * 0.36, wall)
    tip = h + 3
  }
  b.lift = 0
  return tip
}

export interface Town {
  paving: Paving
  /** How many of the blocks are built on, and the usual height. */
  keep: number
  tall: number
  /** Where the tallest ones stand, as a part of the map, how far that reaches in metres, and how high it goes. */
  core?: [number, number, number, number]
}

/** A city on a grid of streets: low beside the road, tall in its middle, with parks left open. */
export function city(s: Site, { paving, keep, tall, core }: Town) {
  const { r, land, t, b, set } = s
  const { pitch } = paving
  const n = Math.ceil((land.half * 0.98) / pitch)
  const inner = pitch - LANE * 2 - 3.4
  const glow = set.hour.night ? 2.6 : 1.1
  /** Height of the lowest corner, or null where a building cannot stand. */
  const foot = (x: number, z: number, w: number, d: number) => {
    const at = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, v]) => [x + (u * w) / 2, z + (v * d) / 2])
    if (at.some(([u, v]) => land.wet(u, v) || land.past(u, v) < (set.street ? 1.7 : 13)) || land.past(x, z) < Math.min(w, d) / 2 || !room(s, x, z, Math.min(w, d) * 0.4)) return null
    const ys = at.map(([u, v]) => land.at(u, v))
    return Math.max(...ys) - Math.min(...ys) > 9 ? null : Math.min(...ys) - 0.4
  }
  const build = (x: number, z: number, w: number, d: number) => {
    const base = foot(x, z, w, d)
    if (base === null) return
    const gap = land.past(x, z) - w / 2
    const c = core ? Math.exp(-((x - core[0] * t.size) ** 2 + (z - core[1] * t.size) ** 2) / core[2] ** 2) : 0
    const want = (tall + (core ? (core[3] - tall) * c : 0)) * (0.42 + r() * 0.58)
    const h = Math.max(9, Math.min(want, 11 + Math.max(0, gap) * 0.85))
    s.taken.push([x, z, Math.min(w, d) * 0.5])
    if (gap < 16 && h < 26) return block(b, { x, z, w, d, h, kind: r() < 0.4 ? 'deco' : 'tower', tone: Math.floor(r() * 30) }, base, true, r)
    const tip = tower(b, x, z, w, d, h, base, r, glow)
    if (tip > 52) s.beacons.push(x, base + tip + 0.4, z)
  }
  for (let col = -n; col < n; col++)
    for (let row = -n; row < n; row++) {
      const id = plot(col, row)
      const [x, z] = [(col + 0.5) * pitch, (row + 0.5) * pitch]
      if (id < paving.parks) {
        s.parks.push([x, z, inner / 2])
        continue
      }
      if (r() > keep) continue
      if (id > 0.5 && pitch < 60 && land.past(x, z) > pitch * 0.75) {
        build(x, z, inner * (0.72 + r() * 0.24), inner * (0.72 + r() * 0.24))
        continue
      }
      // four smaller ones, with an alley between them
      const q = inner / 4 + 0.6
      const size = () => Math.min(34, q * 2) - 2.4 - r() * 3
      for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) if (r() < (pitch < 60 ? 0.86 : 0.5)) build(x + u * q, z + v * q, size(), size())
    }
}

const PAINT = ['#f3d9b0', '#e79f78', '#f6ecd8', '#d9856a', '#c4d8d2', '#eec27a', '#f1e4cf', '#b9cbdc', '#e8b59a', '#dcd3c4']
/** A neighbourhood that grew by itself: small painted houses packed up the hills outside the lap, and blocks of flats along the ridge. */
export function barrio(s: Site) {
  const { r, land, t, b } = s
  const far = land.half * 0.96
  const plots: [number, number, number][] = []
  const stand = (x: number, z: number, w: number, d: number, h: number, kind: House['kind'], paint: string) => {
    const ys = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, v]) => land.at(x + (u * w) / 2, z + (v * d) / 2))
    const [low, high] = [Math.min(...ys), Math.max(...ys)]
    if (high - low > 7) return
    block(b, { x, z, w, d, h: h + high - low, kind, tone: Math.floor(r() * 30) }, low - 0.4, false, r, paint)
    plots.push([x, z, Math.min(w, d) * 0.5])
  }
  // flats first, so the houses leave room for them
  for (let k = 0; k < 130; k++) {
    const a = r() * Math.PI * 2
    const d = t.size * (0.86 + r() * 0.6)
    const [x, z] = [Math.cos(a) * d, Math.sin(a) * d]
    // in a few groups, not evenly all round
    if (Math.max(Math.abs(x), Math.abs(z)) > far || Math.sin(a * 3 + 1) < 0.1 || land.within(x, z) || !room(s, x, z, 90) || plots.some((q) => Math.hypot(q[0] - x, q[1] - z) < 21)) continue
    stand(x, z, 12 + r() * 6, 12 + r() * 6, 30 + r() * 34, r() < 0.6 ? 'tower' : 'deco', PAINT[Math.floor(r() * PAINT.length)])
  }
  const towers = plots.slice()
  const step = 13.5
  for (let i = 0, x = -far; x < far; x += step, i++)
    for (let j = 0, z = -far; z < far; z += step, j++) {
      // a lane every few houses
      if (i % 5 === 0 || j % 7 === 0) continue
      const [hx, hz] = [x + (r() - 0.5) * 4, z + (r() - 0.5) * 4]
      if (r() < 0.12 || land.past(hx, hz) < 40 || land.within(hx, hz) || !room(s, hx, hz, 7) || towers.some((q) => Math.hypot(q[0] - hx, q[1] - hz) < 15)) continue
      stand(hx, hz, 8 + r() * 4.4, 8 + r() * 4.4, 3.2 * (1 + Math.floor(r() ** 1.5 * 3)), 'deco', PAINT[Math.floor(r() * PAINT.length)])
    }
  s.taken.push(...plots)
}

/** Every few metres along the streets that are close enough to notice, on both kerbs. */
export function kerbside(s: Site, pitch: number, step: number, reach: number, put: (x: number, z: number) => void) {
  const { land } = s
  const n = Math.ceil(land.half / pitch)
  for (let k = -n; k <= n; k++)
    for (let a = -n * pitch + step / 2; a < n * pitch; a += step)
      for (const e of [-1, 1]) {
        // not in the middle of a junction
        const m = ((a % pitch) + pitch) % pitch
        if (Math.min(m, pitch - m) < LANE + 2) continue
        const o = k * pitch + e * (LANE + 1.5)
        for (const [x, z] of [[o, a], [a, o]]) {
          const past = land.past(x, z)
          if (past > 3 && past < reach && !land.wet(x, z)) put(x, z)
        }
      }
}
