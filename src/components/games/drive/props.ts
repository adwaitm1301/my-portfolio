import * as THREE from 'three'
import { Blocks } from '../shared/kit'
import { path, place } from '../shared/models'
import type { P } from './city'
import { BATTER, COP, GIRL, LAD, MAN, STUDENT, UNCLE } from './crowd'
import { solid, type Area } from './land'
import { Here, rect, shrink, type Site } from './site'
import { ADVERTS, FILMS } from './signs'

/* The larger pieces the districts share. Each is built around a `Here`, looking towards whoever comes to visit. */

const cyl = (r1: number, r2: number, h: number, n = 12, open = false) => new THREE.CylinderGeometry(r1, r2, h, n, 1, open)
const ball = (n = 12, m = 8, from = 0, to = Math.PI) => new THREE.SphereGeometry(1, n, m, 0, Math.PI * 2, from, to)
const HALF = Math.PI / 2

/** A roof of clay tiles, sloping four ways. `w` is front to back. */
export function tiles(at: Here, b: Blocks, y: number, w: number, d: number, rise: number, color = '#a5482f', over = 0.7) {
  const [f, l] = [w / 2 + over, d / 2 + over]
  const [rf, rl] = w > d ? [(w - d) / 2, 0] : [0, (d - w) / 2]
  const p = (u: number, v: number, h: number) => {
    const q = at.at(u, v)
    return [q.x, at.y + y + h, q.z]
  }
  const drop = -over * 0.35
  b.on('plaster')
  b.quad([p(f, -l, drop), p(f, l, drop), p(rf, rl, rise), p(rf, -rl, rise)], color)
  b.quad([p(-f, l, drop), p(-f, -l, drop), p(-rf, -rl, rise), p(-rf, rl, rise)], color)
  b.quad([p(f, l, drop), p(-f, l, drop), p(-rf, rl, rise), p(rf, rl, rise)], color)
  b.quad([p(-f, -l, drop), p(f, -l, drop), p(rf, -rl, rise), p(-rf, -rl, rise)], color)
}

/** Windows along a face, some of them lit. */
export function panes(k: Site, at: Here, f: number, y: number, w: number, h: number, spots: number[], frame = '#f2ece0', b = k.t) {
  for (const l of spots) {
    at.panel(b.on('paint').finish(0.7), f + 0.03, l, y - 0.1, w + 0.22, h + 0.2, frame)
    if (k.r() < 0.35) at.panel(b.finish(0.3, 0, 0.7), f + 0.06, l, y, w, h, '#d99a52')
    else at.panel(b.finish(0.12, 0.2), f + 0.06, l, y, w, h, '#2b3b46')
  }
}
/** An opening with a pointed or a round top. */
export function arched(at: Here, b: Blocks, f: number, l: number, y: number, w: number, h: number, color: string, pointed = false) {
  const o = new THREE.Shape()
  const foot = h - w * (pointed ? 0.8 : 0.5)
  o.moveTo(-w / 2, 0)
  o.lineTo(w / 2, 0)
  o.lineTo(w / 2, foot)
  if (pointed) {
    o.quadraticCurveTo(w * 0.46, h - w * 0.22, 0, h)
    o.quadraticCurveTo(-w * 0.46, h - w * 0.22, -w / 2, foot)
  } else o.absarc(0, foot, w / 2, 0, Math.PI, false)
  // drawn facing +z, turned to face forward
  at.add(b, new THREE.ShapeGeometry(o, 6), color, f, l, y, 0, HALF)
}
const spread = (n: number, step: number) => Array.from({ length: n }, (_, i) => (i - (n - 1) / 2) * step)

/* ---------- homes ---------- */

const LIME = ['#e9c46a', '#e07a5f', '#81b29a', '#f2cc8f', '#6fa3b8', '#d9a5b3', '#f4f1de', '#b7c68b']
/** A village house: thick coloured walls, wooden balcony, tiled roof. */
export function cottage(k: Site, at: Here, w = 6.5, d = 7, floors = 2, tone = k.pick(LIME)) {
  const { b, t, s } = k
  const h = floors * 2.9
  at.box(b.on('plaster'), 0, 0, 0, w, h, d, tone).block(0, 0, w, d, h)
  tiles(at, b, h, w, d, Math.min(w, d) * 0.32, k.pick(['#a5482f', '#b25a35', '#8f4030']))
  const wide = spread(Math.max(2, Math.floor(d / 2.4)), 2.3)
  for (let y = 0; y < floors; y++) {
    const door = y === 0 ? Math.floor(k.r() * wide.length) : -1
    panes(k, at, w / 2, y * 2.9 + 1, 1, 1.35, wide.filter((_, i) => i !== door))
    if (door >= 0) at.panel(t.on('paint').finish(0.8), w / 2 + 0.05, wide[door], 0.1, 1.1, 2.15, k.pick(['#5a3a25', '#2f6a5a', '#7a3128']))
    for (const turn of [HALF, -HALF]) panes(k, at.from(0, 0, turn), d / 2, y * 2.9 + 1, 1, 1.3, spread(2, w * 0.42))
    panes(k, at.from(0, 0, Math.PI), w / 2, y * 2.9 + 1, 1, 1.3, spread(2, d * 0.4))
  }
  t.on('plaster')
  at.box(t, 0, 0, 0, w + 0.14, 0.5, d + 0.14, '#9a8f84')
  if (floors > 1) {
    at.box(t, w / 2 + 0.55, 0, 2.78, 1.1, 0.14, d * 0.86, '#6a4a30')
    t.on('paint').finish(0.8)
    at.box(t, w / 2 + 1.05, 0, 3.75, 0.08, 0.08, d * 0.86, '#6a4a30')
    for (const l of spread(Math.floor(d / 0.7), 0.62)) at.box(t, w / 2 + 1.05, l, 2.92, 0.05, 0.85, 0.05, '#6a4a30')
    for (const l of [-1, 1]) at.box(t, w / 2 + 1.05, l * d * 0.42, 0, 0.13, 5.4, 0.13, '#6a4a30')
  }
  s.on('paint').finish(0.8)
  for (let i = 0; i < 3; i++) {
    const l = k.between(-d / 2 + 0.5, d / 2 - 0.5)
    at.add(s, cyl(0.17, 0.12, 0.3, 7), '#b25f3a', w / 2 + 0.4, l, 0.27).add(s, ball(6, 4), k.pick(['#4b8a3f', '#5f9a48', '#c2477a']), w / 2 + 0.4, l, 0.55, 0, 0, 0, 0.24, 0.24, 0.24)
  }
  return at
}

const SOCIETY = [['#f6efe3', '#b5694a'], ['#ffffff', '#5f87a6'], ['#f5e6cc', '#8a5a3c'], ['#eef2f2', '#3f7f78'], ['#fbeadf', '#a33f3a'], ['#f0eadc', '#66784f'], ['#fff4d6', '#c98a2b']]
/** A tall block of flats: four wings round a stairwell, a coloured stripe, a crown and its water tanks. */
export function highrise(k: Site, x: number, z: number, w: number, d: number, h: number, tone = Math.floor(k.r() * 7), a = 0) {
  const { b, t } = k
  const at = new Here(x, z, a)
  const [wall, band] = SOCIETY[tone % SOCIETY.length]
  const skin = tone % 3 === 1 ? 'faceA' : 'faceB'
  at.box(b.on('plaster'), 0, 0, 0, w + 1.6, 3.6, d + 1.6, '#cbbfb0').box(b, 0, 0, 3.6, w + 2.4, 0.3, d + 2.4, wall).block(0, 0, w + 1.6, d + 1.6, h)
  const top = 3.9 + Math.round((h - 3.9) / 3.2) * 3.2
  const wing = (u: number, v: number) => k.prism([[-u, v], [u, v], [u, -v], [-u, -v]].map(([f, l]) => at.at(f, l)), 3.9, top, skin, wall)
  wing(w / 2, d * 0.3)
  wing(w * 0.3, d / 2)
  b.on('plaster')
  for (const [f, l] of [[w * 0.3, d * 0.3], [w * 0.3, -d * 0.3], [-w * 0.3, d * 0.3], [-w * 0.3, -d * 0.3]]) at.box(b, f * 1.08, l * 1.08, 3.9, w * 0.07, top - 1.4, d * 0.07, band)
  for (const s of [-1, 1]) at.box(b, s * (w / 2 + 0.12), 0, 3.9, 0.3, top - 3.9, d * 0.14, band).box(b, 0, s * (d / 2 + 0.12), 3.9, w * 0.14, top - 3.9, 0.3, band)
  at.box(b, 0, 0, top, w * 0.42, 3.4, d * 0.42, wall).box(b, 0, 0, top + 3.4, w * 0.5, 0.4, d * 0.5, band)
  // openings for the parked cars below, balconies above
  t.on('paint').finish(0.9)
  for (const s of [-1, 1]) for (const l of spread(Math.floor(d / 3.4), 3.2)) at.box(t, s * (w / 2 + 0.79), l, 0.9, 0.06, 1.9, 2.4, '#26221f')
  for (const s of [-1, 1]) for (const f of spread(Math.floor(w / 3.4), 3.2)) at.box(t, f, s * (d / 2 + 0.79), 0.9, 2.4, 1.9, 0.06, '#26221f')
  t.on('plaster')
  for (let y = 7; y < top - 1; y += 3.2)
    for (const s of [-1, 1]) {
      at.box(t, s * (w / 2 + 0.5), s * d * 0.18, y, 1, 0.95, d * 0.17, '#efe7da').box(t, s * w * -0.18, s * (d / 2 + 0.5), y, w * 0.17, 0.95, 1, '#efe7da')
    }
  t.on('paint').finish(0.5)
  for (const [f, l] of [[-0.3, 0.32], [0.32, -0.3]]) at.add(t, cyl(0.9, 1, 1.9, 12), '#15161a', f * w, l * d * 0.7, top + 0.95)
  if (h > 55) {
    at.add(b.on('paint').finish(0.4, 0.8), cyl(0.05, 0.12, 9, 4, true), '#6a6c72', 0, 0, top + 8)
    at.box(b.finish(0.4, 0, 8), 0, 0, top + 12.4, 0.3, 0.3, 0.3, '#ff2412')
  }
  return top
}

/** Offices behind glass. `round` softens the corners by so many metres. */
export function glass(k: Site, x: number, z: number, w: number, d: number, h: number, hue = '#dfe8ff', o: { round?: number; name?: string; fins?: string; a?: number; slant?: number } = {}) {
  const { b, t } = k
  const at = new Here(x, z, o.a ?? 0)
  const c = Math.min(o.round ?? 1.2, Math.min(w, d) / 2 - 0.5)
  const [u, v] = [w / 2, d / 2]
  const corner = (f: number, l: number, from: number) => [0, 1, 2, 3].map((i) => {
    const e = from - (i / 3) * HALF
    return at.at(f + Math.cos(e) * c, l + Math.sin(e) * c)
  })
  const line = [...corner(-u + c, v - c, Math.PI), ...corner(u - c, v - c, HALF), ...corner(u - c, -v + c, 0), ...corner(-u + c, -v + c, -HALF)]
  at.box(b.on('paint').finish(0.12, 0.4, 0.12), 0, 0, 0, w - 1.2, 5, d - 1.2, '#48606e').box(b.on('plaster'), 0, 0, 5, w + 0.8, 0.5, d + 0.8, '#d8d4cc').block(0, 0, w, d, h)
  k.prism(line, 5.5, h, 'glass', hue, '#7c7f86')
  b.on('paint').finish(0.35, 0.6)
  if (o.fins) for (const s of [-1, 1]) for (const l of spread(Math.floor(d / 4), 3.6)) at.box(b, s * (u + 0.12), l, 5.5, 0.35, h - 5.2, 0.16, o.fins)
  at.box(b, 0, 0, h, w * 0.7, 2.6, d * 0.7, '#9aa0a8')
  if (o.slant) {
    // the roof is a blade that rises on one side
    const p = (f: number, l: number, y: number) => [at.at(f, l).x, y, at.at(f, l).z]
    b.on('glass').quad([p(u, v, h), p(u, -v, h), p(u, -v, h + o.slant), p(u, v, h + o.slant)], hue, [[0, 0], [d / 12.8, 0], [d / 12.8, o.slant / 12.8], [0, o.slant / 12.8]])
    b.on('paint').finish(0.3, 0.5).quad([p(-u, v, h), p(u, v, h + o.slant), p(u, -v, h + o.slant), p(-u, -v, h)], '#8f99a4').quad([p(-u, v, h), p(u, v, h), p(u, v, h + o.slant), p(u, v, h + o.slant)], '#a9b2bb').quad([p(u, -v, h), p(-u, -v, h), p(u, -v, h + o.slant), p(u, -v, h + o.slant)], '#a9b2bb')
  }
  // the lobby: tall panes, some with a warm hall behind them, and a door under a canopy on every side
  for (const [turn, out, wide] of [[0, u, d], [HALF, v, w], [Math.PI, u, d], [-HALF, v, w]]) {
    const g = at.from(0, 0, turn)
    const n = Math.max(3, Math.round(wide / 3.4))
    const step = (wide - 1.6) / n
    for (const [i, l] of spread(n, step).entries()) {
      const door = i === n >> 1
      g.panel(t.on('paint').finish(0.1, 0.4, door ? 0.7 : k.r() < 0.4 ? 0.45 : 0.1), out - 0.57, l, 0.25, step - 0.3, 4.3, door ? '#ffe1ac' : k.pick(['#8fb2c2', '#ffdca4', '#a5c4cf', '#7fa3b3']))
      g.box(t.finish(0.35, 0.6), out - 0.5, l - step / 2, 0, 0.3, 5, 0.16, '#d5d9dc')
      if (!door) continue
      g.box(b.on('paint').finish(0.4, 0.4), out + 0.7, l, 3.3, 3, 0.18, 4.6, '#e9ecef').box(t.finish(0.3, 0.6), out - 0.5, l, 0.2, 0.12, 3, 0.1, '#3a3d44')
      for (const o of [-2.9, 2.9]) g.box(t.on('plaster'), out + 0.7, l + o, 0, 1, 0.55, 1, '#d9d4c8').box(t.on('canopy'), out + 0.7, l + o, 0.55, 0.8, 0.7, 0.8, '#8fae6a')
    }
  }
  if (o.name) {
    for (const s of [-1, 1]) {
      const p = at.at(s * (u + 0.35), 0)
      k.sign([o.name], p.x, h - 2, p.z, at.a + (s > 0 ? 0 : Math.PI), Math.min(d * 0.8, o.name.length * 0.95), 1.9, '#14202b', '#ffd98a', b)
    }
  }
  if (h > 48) at.box(b.on('paint').finish(0.4, 0, 6), 0, 0, h + 2.6, 0.35, 0.5, 0.35, '#ff3322')
}

/** A works with a saw-tooth roof: glass on the north faces, tin on the south. */
export function shed(k: Site, at: Here, w: number, d: number, h: number, tone = '#c8a07a', name?: string[]) {
  const { b, t } = k
  at.box(b.on('plaster'), 0, 0, 0, w, h, d, tone).block(0, 0, w, d, h)
  const n = Math.max(2, Math.round(d / 7))
  const step = d / n
  const p = (f: number, l: number, y: number) => [at.at(f, l).x, y, at.at(f, l).z]
  for (let i = 0; i < n; i++) {
    const [l1, l2] = [-d / 2 + i * step, -d / 2 + (i + 1) * step]
    b.on('paint').finish(0.5, 0.45).quad([p(w / 2, l1, h + 2.6), p(-w / 2, l1, h + 2.6), p(-w / 2, l2, h), p(w / 2, l2, h)], i % 2 ? '#8d9aa3' : '#98a4ab')
    b.finish(0.15, 0.2, 0.4).quad([p(-w / 2, l1, h), p(w / 2, l1, h), p(w / 2, l1, h + 2.6), p(-w / 2, l1, h + 2.6)], '#8fb0bd')
    b.on('plaster').quad([p(w / 2, l1, h), p(w / 2, l2, h), p(w / 2, l1, h + 2.6), p(w / 2, l1, h + 2.6)], tone).quad([p(-w / 2, l2, h), p(-w / 2, l1, h), p(-w / 2, l1, h + 2.6), p(-w / 2, l1, h + 2.6)], tone)
  }
  panes(k, at, w / 2, h - 2, 2, 1.1, spread(Math.floor(d / 4), 3.8))
  panes(k, at.from(0, 0, Math.PI), w / 2, h - 2, 2, 1.1, spread(Math.floor(d / 4), 3.8))
  // the shutter and the loading step
  t.on('paint').finish(0.6, 0.4)
  for (const l of spread(Math.max(1, Math.floor(d / 14)), 12)) {
    at.box(t, w / 2 + 0.05, l, 0.3, 0.1, 3.4, 4, '#7c8a92')
    for (let y = 0.5; y < 3.6; y += 0.42) at.box(t, w / 2 + 0.11, l, y, 0.04, 0.08, 4, '#66747c')
    at.box(t.on('plaster'), w / 2 + 0.8, l, 0, 1.6, 0.3, 4.6, '#9a9088')
    t.on('paint')
  }
  if (name) {
    const q = at.at(w / 2 + 0.14, 0)
    k.sign(name, q.x, h - 0.2, q.z, at.a, Math.min(d - 1, 11), 1.5, '#214a6b', '#ffffff')
  }
}

/* ---------- places of worship ---------- */

/** A Hindu temple: a pillared hall in front and a tapering tower over the shrine. */
export function temple(k: Site, at: Here, s = 1, stone = '#f3e3c4', trim = '#c8502f', gold = '#e2a93b') {
  const { b, t } = k
  const box = (f: number, l: number, y: number, w: number, h: number, d: number, c: string) => at.box(b, f * s, l * s, y * s, w * s, h * s, d * s, c)
  b.on('plaster')
  for (let i = 0; i < 4; i++) box(0, 0, i * 0.35, 17 - i * 0.7, 0.36, 10.4 - i * 0.7, i % 2 ? '#d9c9ae' : '#e6d8bf')
  for (let i = 0; i < 4; i++) box(8.4 + (3 - i) * 0.4, 0, 0, 0.42, 0.35 * (i + 1), 4, '#d2c2a6')
  at.block(0, 0, 16 * s, 10 * s, 8)
  const y0 = 1.4
  // the shrine and its tower
  box(-3.8, 0, y0, 6.4, 5, 6.4, stone)
  for (const y of [1.6, 3.3, 5]) box(-3.8, 0, y0 + y - 0.2, 6.9, 0.3, 6.9, trim)
  const lean = Array.from({ length: 9 }, (_, i) => new THREE.Vector2((3.15 * Math.cos((i / 8) * 1.24)) * s, (i / 8) * 9 * s))
  at.add(b, new THREE.LatheGeometry(lean, 12), stone, -3.8 * s, 0, (y0 + 5) * s, 0, Math.PI / 12)
  for (let i = 0; i < 6; i++) {
    const [r, y] = [3.3 * Math.cos((i / 8) * 1.24 + 0.1), y0 + 5.4 + i * 1.12]
    at.add(b, cyl(r * s, (r + 0.12) * s, 0.24 * s, 12), i % 2 ? trim : gold, -3.8 * s, 0, y * s, 0, Math.PI / 12)
  }
  for (const [f, l] of [[-1.4, 2.5], [-1.4, -2.5], [-6.2, 2.5], [-6.2, -2.5]]) at.add(b, new THREE.ConeGeometry(0.9 * s, 3.4 * s, 8), stone, f * s, l * s, (y0 + 6.6) * s).add(b, ball(6, 5), gold, f * s, l * s, (y0 + 8.4) * s, 0, 0, 0, 0.22 * s, 0.3 * s, 0.22 * s)
  b.on('paint').finish(0.35, 0.6)
  at.add(b, new THREE.TorusGeometry(1.05 * s, 0.4 * s, 7, 14), gold, -3.8 * s, 0, (y0 + 14.2) * s, HALF).add(b, ball(10, 8), gold, -3.8 * s, 0, (y0 + 15.1) * s, 0, 0, 0, 0.55 * s, 0.7 * s, 0.55 * s).add(b, new THREE.ConeGeometry(0.16 * s, 1.2 * s, 6), gold, -3.8 * s, 0, (y0 + 16.2) * s)
  // saffron flag
  b.finish(0.8)
  at.box(b, -3.8 * s, 0, (y0 + 14) * s, 0.09, 5 * s, 0.09, '#8a6a3a').add(b, new THREE.ConeGeometry(0.75 * s, 2.2 * s, 3), '#f07818', -3.8 * s, 1.1 * s, (y0 + 18) * s, HALF, 0, 0, 1, 1, 0.1)
  // the hall
  b.on('plaster')
  for (const f of [-0.2, 2.4, 5, 7.4]) for (const l of [-3.6, 3.6]) at.add(b, cyl(0.28 * s, 0.34 * s, 3.6 * s, 10), stone, f * s, l * s, (y0 + 1.8) * s).box(b, f * s, l * s, y0 * s, 0.9 * s, 0.4 * s, 0.9 * s, trim).box(b, f * s, l * s, (y0 + 3.3) * s, 0.9 * s, 0.35 * s, 0.9 * s, trim)
  box(3.5, 0, y0 + 3.6, 9.4, 0.5, 8.6, trim)
  for (let i = 0; i < 5; i++) box(3.5, 0, y0 + 4.1 + i * 0.6, 8.4 - i * 1.7, 0.62, 7.6 - i * 1.5, i % 2 ? '#e8b04a' : stone)
  at.add(b.on('paint').finish(0.35, 0.6), ball(8, 6), gold, 3.5 * s, 0, (y0 + 7.4) * s, 0, 0, 0, 0.4 * s, 0.6 * s, 0.4 * s)
  // lamps inside, a bell, marigolds over the way in
  at.box(b.finish(0.6, 0, 1.6), -0.55 * s, 0, y0 * s, 0.1, 2.9 * s, 1.7 * s, '#f0a640')
  at.add(t.on('paint').finish(0.3, 0.8), cyl(0.1 * s, 0.32 * s, 0.5 * s, 9), '#c9973a', 6.4 * s, 0, (y0 + 2.7) * s)
  t.finish(0.9)
  for (let i = -8; i <= 8; i++) at.add(t, new THREE.OctahedronGeometry(0.17 * s), i % 2 ? '#f3981d' : '#f7c325', 7.75 * s, i * 0.42 * s, (y0 + 3.35 - Math.abs(Math.sin(i * 0.8)) * 0.5) * s)
}

/** A church with two towers over the door, on a flight of steps. */
export function church(k: Site, at: Here, s = 1, wall = '#e8dcc4', trim = '#b58f64', spire = '#7c4a3a') {
  const { b, t } = k
  b.on('plaster')
  for (let i = 0; i < 6; i++) at.box(b, (7.2 + (5 - i) * 0.55) * s, 0, 0, 0.6 * s, (i + 1) * 0.28 * s, (9 + (5 - i) * 0.9) * s, i % 2 ? '#cfc2ad' : '#d9cdb9')
  const y0 = 1.7
  at.box(b, -5 * s, 0, 0, 24 * s, y0 * s, 11 * s, '#bfb19b').block(-4 * s, 0, 24 * s, 11 * s, 10)
  at.box(b, -6 * s, 0, y0 * s, 21 * s, 7.4 * s, 8.6 * s, wall)
  const p = (f: number, l: number, y: number) => [at.at(f * s, l * s).x, at.y + y * s, at.at(f * s, l * s).z]
  const [e, ridge] = [y0 + 7.4, y0 + 11.6]
  b.quad([p(4.6, 4.9, e - 0.3), p(-16.8, 4.9, e - 0.3), p(-16.8, 0, ridge), p(4.6, 0, ridge)], spire).quad([p(-16.8, -4.9, e - 0.3), p(4.6, -4.9, e - 0.3), p(4.6, 0, ridge), p(-16.8, 0, ridge)], spire)
  // the front, with a rose window
  b.quad([p(5.1, 4.3, y0), p(5.1, -4.3, y0), p(5.1, -4.3, e), p(5.1, 4.3, e)], wall).quad([p(5.1, 4.3, e), p(5.1, -4.3, e), p(5.1, 0, ridge + 0.8), p(5.1, 0, ridge + 0.8)], wall).quad([p(-16.5, -4.3, e), p(-16.5, 4.3, e), p(-16.5, 0, ridge), p(-16.5, 0, ridge)], wall)
  at.box(b, 4.6 * s, 0, y0 * s, 1 * s, 7.4 * s, 8.6 * s, wall)
  for (const l of [-5.2, 5.2]) {
    at.box(b, 4 * s, l * s, 0, 3.6 * s, 15 * s, 3.6 * s, wall)
    for (const y of [y0 + 4, y0 + 8.6, 14.8]) at.box(b, 4 * s, l * s, y * s, 4 * s, 0.35 * s, 4 * s, trim)
    at.add(b, new THREE.ConeGeometry(2.6 * s, 7.6 * s, 4), spire, 4 * s, l * s, 18.9 * s, 0, Math.PI / 4)
    for (const [f, q] of [[-1.5, -1.5], [-1.5, 1.5], [1.5, -1.5], [1.5, 1.5]]) at.add(b, new THREE.ConeGeometry(0.35 * s, 1.8 * s, 4), trim, (4 + f) * s, (l + q) * s, 16 * s)
    at.box(b, 4 * s, l * s, 22.5 * s, 0.14 * s, 1.7 * s, 0.14 * s, '#f4efe4').box(b, 4 * s, l * s, 23.4 * s, 0.14 * s, 0.16 * s, 0.9 * s, '#f4efe4')
    for (const y of [y0 + 1, y0 + 5]) arched(at, b.on('paint').finish(0.4, 0, 0.8), 5.86 * s, l * s, y * s, 1.1 * s, 2.7 * s, '#c98a45', true)
    b.on('plaster')
  }
  b.on('paint').finish(0.35, 0, 1.1)
  at.add(b, new THREE.CircleGeometry(1.5 * s, 20), '#c26a4a', 5.16 * s, 0, (y0 + 7.6) * s, 0, HALF).add(b.finish(0.6), new THREE.TorusGeometry(1.55 * s, 0.17 * s, 6, 20), trim, 5.18 * s, 0, (y0 + 7.6) * s, 0, HALF)
  for (let i = 0; i < 4; i++) at.box(t.on('paint').finish(0.6), 5.24 * s, 0, (y0 + 7.55) * s, 0.06, 0.1 * s, 2.9 * s, trim).add(t, new THREE.BoxGeometry(0.06, 2.9 * s, 0.1 * s), trim, 5.24 * s, 0, (y0 + 7.6) * s, i * 0.785)
  for (const l of [-2.6, 0, 2.6]) arched(at, b.on('paint').finish(0.8), 5.18 * s, l * s, y0 * s, (l ? 1.5 : 2) * s, (l ? 3.2 : 4.3) * s, '#4a2f20', true)
  // stained glass and buttresses down both sides
  for (const f of [-14, -10.8, -7.6, -4.4, -1.2])
    for (const q of [-1, 1]) {
      arched(at.from(f * s, 0, q * HALF), b.on('paint').finish(0.3, 0, 1), 4.34 * s, 0, (y0 + 1.8) * s, 1.3 * s, 3.9 * s, ['#4f7fa8', '#c2683f', '#6f9a58'][Math.abs(Math.round(f)) % 3], true)
      at.box(b.on('plaster'), (f + 1.6) * s, q * 4.6 * s, y0 * s, 0.6 * s, 6 * s, 0.9 * s, trim)
    }
  at.box(b, 5 * s, 0, (ridge + 0.6) * s, 0.2 * s, 2.4 * s, 0.2 * s, '#f4efe4').box(b, 5 * s, 0, (ridge + 2) * s, 0.2 * s, 0.22 * s, 1.4 * s, '#f4efe4')
}

/** A mosque: arcade, dome and two minarets. */
export function mosque(k: Site, at: Here, s = 1, wall = '#f4f1e6', trim = '#2f7d56') {
  const { b } = k
  at.box(b.on('plaster'), 0, 0, 0, 13 * s, 0.7 * s, 17 * s, '#cfc6b6').box(b, -0.6 * s, 0, 0.7 * s, 10 * s, 6 * s, 14 * s, wall).box(b, -0.6 * s, 0, 6.7 * s, 10.5 * s, 0.4 * s, 14.5 * s, trim).block(0, 0, 13 * s, 17 * s, 8)
  for (const l of spread(5, 2.7)) {
    arched(at, b.on('paint').finish(0.7), 4.48 * s, l * s, 0.7 * s, 2 * s, 4.6 * s, trim, true)
    arched(at, b.finish(0.5, 0, 0.5), 4.54 * s, l * s, 0.7 * s, 1.6 * s, 4.2 * s, '#5d4a35', true)
  }
  b.on('plaster')
  for (const l of spread(14, 1)) at.box(b, 4.4 * s, l * s, 7.1 * s, 0.3 * s, 0.6 * s, 0.55 * s, wall)
  at.add(b, cyl(3.3 * s, 3.4 * s, 1.6 * s, 16), wall, -0.8 * s, 0, 7.9 * s).add(b, ball(18, 9, 0, 1.75), trim, -0.8 * s, 0, 9.5 * s, 0, 0, 0, 3.5 * s, 3.7 * s, 3.5 * s)
  at.add(b.on('paint').finish(0.35, 0.6), new THREE.ConeGeometry(0.2 * s, 2 * s, 6), '#e2b64a', -0.8 * s, 0, 14 * s)
  for (const l of [-6.6, 6.6]) {
    at.add(b.on('plaster'), cyl(0.85 * s, 1.05 * s, 15 * s, 10), wall, 3.9 * s, l * s, 7.5 * s)
    for (const y of [8, 14.4]) at.add(b, cyl(1.5 * s, 1.1 * s, 0.5 * s, 10), trim, 3.9 * s, l * s, y * s)
    at.add(b, cyl(0.6 * s, 0.6 * s, 2 * s, 8), wall, 3.9 * s, l * s, 15.7 * s).add(b, ball(10, 7, 0, 1.8), trim, 3.9 * s, l * s, 17 * s, 0, 0, 0, 0.95 * s, 1.25 * s, 0.95 * s)
  }
}

/* ---------- things every neighbourhood has ---------- */

/** Three floors of classrooms, corridors on the outside. */
export function school(k: Site, at: Here, long: number, name: string[], wall = '#f3d58a', trim = '#2f6b8f') {
  const { b, t } = k
  at.box(b.on('plaster'), -3.4, 0, 0, 7, 11, long, wall).box(b, -0.4, 0, 10.9, 14, 0.4, long + 1, trim).block(-2.6, 0, 9, long, 11)
  for (const y of [3.4, 7]) at.box(b, 1.1, 0, y, 2.4, 0.3, long, trim)
  for (const l of spread(Math.floor(long / 4) + 1, 4)) if (Math.abs(l) < long / 2) at.box(b, 2, l, 0, 0.4, 10.9, 0.4, wall)
  for (const y of [0, 3.7, 7.3]) {
    if (y) at.box(t.on('plaster'), 2, 0, y, 0.14, 1, long, '#f5efe2')
    for (const l of spread(Math.floor(long / 4), 4)) {
      at.panel(t.on('paint').finish(0.8), 0.14, l - 0.9, y + 0.1, 1, 2.2, '#5a3a25')
      panes(k, at, 0.12, y + 1.1, 1.2, 1.2, [l + 0.8])
    }
  }
  const q = at.at(2.3, 0)
  k.sign(name, q.x, 9.7, q.z, at.a, Math.min(long * 0.6, 14), 1.6, trim, '#ffffff', b)
  at.box(b.on('paint').finish(0.4, 0.6), 5.2, long * 0.3, 0, 0.1, 9, 0.1, '#d8d6d0')
  for (const [i, c] of ['#e8762a', '#f4f1ea', '#2f8a4c'].entries()) at.box(b.finish(0.8), 5.2, long * 0.3 + 0.95, 8.3 - i * 0.42, 0.03, 0.42, 1.8, c)
}

/** Fuel, air and a free windscreen wipe. */
export function pump(k: Site, at: Here, name: string, hue: string) {
  const { b, t, s } = k
  for (const l of [-4.4, 4.4]) at.box(b.on('plaster'), 0, l, 0, 0.6, 5, 0.6, '#eceae4').block(0, l, 1.4, 3.4, 2)
  at.box(b.on('paint').finish(0.4, 0.1), 0, 0, 5, 9, 0.9, 16, '#f6f5f1').box(b.finish(0.4, 0, 0.6), 0, 0, 5.15, 9.1, 0.5, 16.1, hue)
  for (const [f, turn] of [[4.6, 0], [-4.6, Math.PI]]) {
    const q = at.at(f, 0)
    k.sign([name], q.x, 5.4, q.z, at.a + turn, 8, 0.8, hue, '#ffffff')
  }
  at.box(b.finish(0.4, 0, 1.6), 0, 0, 4.96, 6, 0.05, 11, '#fff3d6')
  for (const l of [-4.4, 4.4]) {
    at.box(t.on('plaster'), 0, l, 0, 1.4, 0.2, 3.6, '#c9c2b6')
    for (const o of [-0.9, 0.9]) at.box(t.on('paint').finish(0.4), 0, l + o, 0.2, 0.7, 1.7, 0.9, '#f4f3ef').box(t.finish(0.4, 0, 0.5), 0, l + o, 1.35, 0.74, 0.4, 0.7, hue).box(s.on('paint').finish(0.7), 0.4, l + o + 0.3, 0.7, 0.05, 0.7, 0.06, '#17181c')
    k.stay(at.at(1.5, l).x, at.at(1.5, l).z, at.a, 'stand', MAN)
  }
  // the little office and the prices
  at.box(b.on('plaster'), -8, 0, 0, 4.4, 3.6, 9, '#f1ece2').box(b, -8, 0, 3.6, 5, 0.4, 9.6, hue).block(-8, 0, 4.4, 9, 3.6)
  panes(k, at, -5.8, 0.6, 1.8, 2.1, [-2.6, 0, 2.6])
  at.box(b.on('paint').finish(0.5, 0.2), 6, 8.6, 0, 0.3, 6.4, 2, '#eceae4').block(6, 8.6, 0.5, 2)
  const q = at.at(6.17, 8.6)
  k.sign(['पेट्रोल 103.5', 'DIESEL 90.0', 'CNG 77.0'], q.x, 4.8, q.z, at.a, 1.9, 2.4, '#ffffff', hue)
}

/** A bus stop with a bench, a route board and somebody who has been here a while. */
export function busStop(k: Site, at: Here, name: string) {
  const { t, s } = k
  t.on('paint').finish(0.45, 0.5)
  for (const l of [-2.1, 2.1]) at.box(t, -0.7, l, 0.1, 0.12, 2.6, 0.12, '#8a1f16')
  at.box(t.finish(0.5, 0.1), -0.2, 0, 2.7, 1.8, 0.14, 5, '#b3271f').box(t.finish(0.15, 0.2), -0.75, 0.6, 0.6, 0.05, 1.9, 2.8, '#9fb6bf').box(s.on('paint').finish(0.5, 0.5), -0.35, 0.6, 0.55, 0.45, 0.07, 2.6, '#a7abb1')
  const [p, q] = [at.at(-0.66, -1.45), at.at(0.74, 0)]
  k.picture(k.stock.signs.advert(...k.pick(ADVERTS)), p.x, 1.6, p.z, at.a, 1.2, 1.9)
  k.sign([name], q.x, 2.95, q.z, at.a, 3.6, 0.42, '#b3271f', '#ffffff')
  at.block(-0.75, 0, 0.3, 4.6, 2.6)
  for (const [f, l] of [[0.2, -0.7], [0.35, 1], [0.1, 2.5]]) k.stay(at.at(f, l).x, at.at(f, l).z, at.a + k.between(-0.7, 0.7), k.pick(['stand', 'text', 'call'] as const))
}

/** A slide, swings, a see-saw and the children on them. */
export function playground(k: Site, at: Here) {
  const { t } = k
  k.floor('sand', [at.at(-6, 6), at.at(6, 6), at.at(6, -6), at.at(-6, -6)], '#d9b98a', 0.15)
  t.on('paint').finish(0.5, 0.2)
  for (const l of [-2.6, 2.6]) for (const s of [-1, 1]) at.add(t, cyl(0.06, 0.06, 3, 6), '#d8432f', -3.6 + s * 0.65, l, 1.55, 0, 0, s * 0.42)
  at.box(t, -3.6, 0, 2.9, 0.1, 0.1, 5.4, '#d8432f')
  for (const l of [-1.4, 0, 1.4]) at.box(t, -3.6, l, 0.75, 0.3, 0.06, 0.55, '#2b6c9e').box(t, -3.6, l - 0.25, 0.8, 0.03, 2.1, 0.03, '#8d9096').box(t, -3.6, l + 0.25, 0.8, 0.03, 2.1, 0.03, '#8d9096')
  at.box(t, 1.6, -3.6, 1.9, 1.1, 0.12, 1.1, '#f1b21c').add(t, new THREE.BoxGeometry(3.6, 0.08, 0.7), '#2b8fc0', 3.6, -3.6, 1.1, 0, 0, -0.55)
  for (const [f, l] of [[1.1, -4.1], [2.1, -4.1], [1.1, -3.1], [2.1, -3.1]]) at.box(t, f, l, 0, 0.09, 3, 0.09, '#d8432f')
  for (let i = 0; i < 5; i++) at.box(t, 0.9 - i * 0.12, -3.6, 1.6 - i * 0.36, 0.1, 0.05, 0.8, '#8d9096')
  at.add(t, new THREE.ConeGeometry(1, 0.8, 4), '#3f9a58', 1.6, -3.6, 3.4, 0, Math.PI / 4).add(t, new THREE.BoxGeometry(3.4, 0.1, 0.35), '#f1b21c', 2.6, 2.6, 0.65, 0, 0, 0.16).box(t, 2.6, 2.6, 0, 0.3, 0.6, 0.3, '#d8432f')
  at.block(1.6, -3.6, 1.4, 1.4).block(-3.6, 0, 0.4, 5.6)
  for (const [f, l, act] of [[0, 0.6, 'jump'], [0.9, 1.4, 'stand'], [-0.6, 2.2, 'jump'], [4.6, -1.2, 'talk'], [-1.8, -2.2, 'stand']] as const) k.stay(at.at(f, l).x, at.at(f, l).z, k.r() * 6, act, LAD)
}

/** Three bowls of water, one over the other. */
export function fountain(k: Site, x: number, z: number, r = 4) {
  const { b } = k
  k.pond(k.oval(x, z, r, r, 18), 0.05, '#cbbfa8')
  b.on('plaster')
  for (const [w, y, h] of [[0.42, 0.7, 1.4], [0.26, 1.9, 1], [0.16, 2.7, 0.7]]) b.add(cyl(r * w * 0.35, r * w * 0.5, h, 10), '#d8ccb6', place(x, y, z)).add(cyl(r * w, r * w * 0.35, 0.35, 16), '#e4d9c4', place(x, y + h / 2 + 0.1, z))
  // the water itself
  b.on('paint').finish(0.1, 0, 0.35)
  for (let i = 0; i < 8; i++) b.add(new THREE.TorusGeometry(r * 0.34, 0.035, 4, 10, Math.PI), '#dff1f6', place(x + Math.cos(i * 0.785) * r * 0.36, 1.2, z + Math.sin(i * 0.785) * r * 0.36, 0, -i * 0.785, 0, 1, 1.6, 1))
  b.add(cyl(0.04, 0.1, 1.6, 6), '#e8f6fa', place(x, 3.7, z))
}

/** The overhead tank that fills every tap around it. */
export function tank(k: Site, x: number, z: number, h = 15, tone = '#cfc3b2') {
  const { b } = k
  b.on('plaster')
  for (let i = 0; i < 6; i++) b.add(cyl(0.3, 0.36, h, 7), tone, place(x + Math.cos(i * 1.047) * 3.1, h / 2, z + Math.sin(i * 1.047) * 3.1))
  for (const y of [h * 0.35, h * 0.7]) b.add(new THREE.TorusGeometry(3.1, 0.18, 5, 18), tone, place(x, y, z, HALF))
  b.add(cyl(4.4, 3.2, 1.6, 18), tone, place(x, h + 0.8, z)).add(cyl(4.4, 4.4, 3, 18), '#e2d8c8', place(x, h + 3.1, z)).add(new THREE.ConeGeometry(4.6, 1.3, 18), tone, place(x, h + 5.2, z))
  solid({ x, z, w: 6.6, d: 6.6, h })
}

/** An advertisement on steel legs, lit from below. */
export function hoarding(k: Site, at: Here, foot = 6, w = 12, h = 6, i = Math.floor(k.r() * ADVERTS.length)) {
  const { b } = k
  b.on('paint').finish(0.5, 0.5)
  for (const l of [-w * 0.3, w * 0.3]) at.box(b, -0.5, l, 0, 0.35, foot + h, 0.35, '#5b5e66').block(-0.5, l, 0.5, 0.5)
  at.box(b, -0.2, 0, foot, 0.25, h, w, '#3a3d42').box(b, 0.5, 0, foot - 0.35, 1.3, 0.1, w, '#6a6d74')
  const cell = k.stock.signs.advert(...ADVERTS[i % ADVERTS.length])
  const [p, q] = [at.at(-0.05, 0), at.at(-0.36, 0)]
  k.picture(cell, p.x, foot + h / 2, p.z, at.a, w - 0.3, h - 0.3, b)
  k.picture(k.stock.signs.advert(...ADVERTS[(i + 2) % ADVERTS.length]), q.x, foot + h / 2, q.z, at.a + Math.PI, w - 0.3, h - 0.3, b)
  for (const l of spread(4, w / 4)) at.box(k.t.on('paint').finish(0.4, 0, 3), 1.1, l, foot - 0.2, 0.25, 0.16, 0.5, '#fff0cf')
}

/** A tower that is not finished yet: slabs, props, bamboo and green netting, with a crane over it. */
export function skeleton(k: Site, x: number, z: number, w: number, d: number, floors: number) {
  const { b, t } = k
  solid({ x, z, w: w + 2, d: d + 2, h: 20 })
  for (let i = 0; i <= floors; i++) b.on('plaster').box(x, i * 3.3, z, w, 0.32, d, '#aaa39a')
  for (const u of [-1, -0.33, 0.33, 1]) for (const v of [-1, 0, 1]) b.box(x + (u * (w - 1)) / 2, 0, z + (v * (d - 1)) / 2, 0.7, floors * 3.3 + (Math.abs(u) === 1 ? 2 : 0), 0.7, '#9a938a')
  b.on('paint').finish(0.95)
  const net = Math.floor(floors * 0.6)
  for (const s of [-1, 1]) b.box(x + s * (w / 2 + 1), 3, z, 0.08, net * 3.3, d + 2, '#3f8f62').box(x, 3, z + s * (d / 2 + 1), w + 2, net * 3.3, 0.08, '#4a9a6b')
  t.on('paint').finish(0.9)
  for (const s of [-1, 1]) {
    for (let v = -d / 2 - 1; v <= d / 2 + 1; v += 2) t.box(x + s * (w / 2 + 1.15), 0, z + v, 0.09, floors * 3.3, 0.09, '#b08a4f')
    for (let y = 2; y < floors * 3.3; y += 2.2) t.box(x + s * (w / 2 + 1.15), y, z, 0.08, 0.08, d + 2.4, '#b08a4f')
  }
}

/* ---------- open ground ---------- */

/** A maidan with a match on. */
export function cricket(k: Site, p: Area) {
  const [x, z] = [(p.x1 + p.x2) / 2, (p.z1 + p.z2) / 2]
  k.floor('grass', p, '#dfe0b4', 0.13)
  const tall = p.z2 - p.z1 > p.x2 - p.x1
  const at = new Here(x, z, tall ? HALF : 0)
  k.floor('sand', [at.at(-11, 1.6), at.at(11, 1.6), at.at(11, -1.6), at.at(-11, -1.6)], '#c9a878', 0.15)
  for (const s of [-1, 1]) {
    for (const l of [-0.13, 0, 0.13]) at.box(k.s.on('paint').finish(0.8), s * 9, l, 0.13, 0.05, 0.75, 0.05, '#efe3c4')
    at.box(k.t.on('paint').finish(0.7), s * 7.8, 0, 0.16, 0.08, 0.01, 2.6, '#f2ede2')
  }
  const go = (f: number, l: number, act: 'bat' | 'bowl' | 'crouch' | 'stand' | 'halt', body: number, a = Math.atan2(-l, -f)) => k.stay(at.at(f, l).x, at.at(f, l).z, at.a + a, act, body)
  go(-8, 0.5, 'bat', BATTER, 0)
  go(9.6, -0.8, 'bowl', LAD, Math.PI)
  go(-11, 0, 'crouch', STUDENT, 0)
  const [rx, rz] = [((tall ? p.z2 - p.z1 : p.x2 - p.x1) / 2) * 0.72, ((tall ? p.x2 - p.x1 : p.z2 - p.z1) / 2) * 0.72]
  for (let i = 0; i < 7; i++) go(Math.cos(i * 0.9 + 0.4) * rx, Math.sin(i * 0.9 + 0.4) * rz, i % 3 ? 'stand' : 'crouch', i % 2 ? LAD : STUDENT)
}

/** A small pitch behind nets, lit at night. */
export function turf(k: Site, p: Area, lines = '#ffffff', green = '#5fae4e') {
  const { b, t } = k
  k.floor('grass', p, green, 0.13)
  const [x, z, w, d] = [(p.x1 + p.x2) / 2, (p.z1 + p.z2) / 2, p.x2 - p.x1, p.z2 - p.z1]
  const long = w > d
  k.mark(x, z, long ? 0.12 : w, long ? d : 0.12, lines)
  for (const s of [-1, 1]) k.mark(x + (s * (w - 0.6)) / 2, z, 0.12, d - 0.6, lines), k.mark(x, z + (s * (d - 0.6)) / 2, w - 0.6, 0.12, lines)
  t.on('paint').finish(0.7).add(new THREE.RingGeometry(1.9, 2.05, 24).rotateX(-HALF), lines, place(x, 0.15, z))
  t.finish(0.5, 0.5)
  for (const c of rect(p)) t.box(c.x, 0, c.z, 0.14, 6, 0.14, '#4c6a58')
  for (const s of [-1, 1]) {
    for (let i = 1; i < 6; i++) t.box(x, i, z + (s * d) / 2, w, 0.04, 0.04, '#6f8f7c').box(x + (s * w) / 2, i, z, 0.04, 0.04, d, '#6f8f7c')
    solid({ x: x + (s * w) / 2, z, w: 0.2, d, h: 5 })
    solid({ x, z: z + (s * d) / 2, w, d: 0.2, h: 5 })
    const g = long ? new Here(x + s * (w / 2 - 0.6), z, s > 0 ? Math.PI : 0) : new Here(x, z + s * (d / 2 - 0.6), s > 0 ? -HALF : HALF)
    for (const l of [-1.5, 1.5]) g.box(t, 0, l, 0.13, 0.09, 2, 0.09, '#ffffff')
    g.box(t, 0, 0, 2.05, 0.09, 0.09, 3.1, '#ffffff')
    b.on('paint').finish(0.4, 0, 5).box(p.x1 + 0.2, 6, z + s * d * 0.3, 0.3, 0.4, 0.9, '#fdf6e0').box(p.x2 - 0.2, 6, z + s * d * 0.3, 0.3, 0.4, 0.9, '#fdf6e0')
  }
  for (let i = 0; i < 6; i++) k.stay(k.between(p.x1 + 1.5, p.x2 - 1.5), k.between(p.z1 + 1.5, p.z2 - 1.5), k.r() * 6, i % 3 ? 'stand' : 'jump', i % 2 ? LAD : STUDENT)
}

/** Lawn, a path round it, hedges, beds and benches. */
export function garden(k: Site, p: Area, o: { trees?: number; middle?: 'fountain' | 'gazebo' | 'none' } = {}) {
  const { b } = k
  const { trees = 6, middle = 'fountain' } = o
  k.floor('sand', p, '#cfa27a', 0.12)
  const inner = shrink(p, 2.2)
  k.floor('grass', inner, '#b9d089', 0.15)
  const [x, z] = [(p.x1 + p.x2) / 2, (p.z1 + p.z2) / 2]
  const [w, d] = [inner.x2 - inner.x1, inner.z2 - inner.z1]
  k.floor('sand', { x1: x - 0.9, x2: x + 0.9, z1: inner.z1, z2: inner.z2 }, '#cfa27a', 0.17)
  k.floor('sand', { x1: inner.x1, x2: inner.x2, z1: z - 0.9, z2: z + 0.9 }, '#cfa27a', 0.17)
  if (middle === 'fountain') fountain(k, x, z, Math.min(3.4, Math.min(w, d) * 0.16))
  if (middle === 'gazebo') {
    b.on('plaster').add(cyl(3, 3.2, 0.5, 8), '#d8ccb6', place(x, 0.35, z))
    for (let i = 0; i < 8; i++) b.add(cyl(0.12, 0.14, 2.8, 7), '#f4efe4', place(x + Math.cos(i * 0.785) * 2.6, 1.9, z + Math.sin(i * 0.785) * 2.6))
    b.add(new THREE.ConeGeometry(3.6, 1.8, 8), '#a5482f', place(x, 4.2, z))
    solid({ x, z, w: 0.3, d: 0.3, h: 0.3 })
  }
  // hedges along the edge, broken where the paths come in
  const bush = (u: number, v: number) => k.put('bush', u, v, undefined, { s: k.between(0.75, 1), y: 0.1, soft: true, tone: k.pick(['#ffffff', '#e9f0c8', '#d6e8c2']) })
  for (let u = inner.x1; u <= inner.x2; u += 1.15) if (Math.abs(u - x) > 1.7) bush(u, inner.z1), bush(u, inner.z2)
  for (let v = inner.z1 + 1; v < inner.z2; v += 1.15) if (Math.abs(v - z) > 1.7) bush(inner.x1, v), bush(inner.x2, v)
  for (const [u, v] of [[-1, -1], [-1, 1], [1, -1], [1, 1]]) {
    const [cx, cz] = [x + (u * w) / 4, z + (v * d) / 4]
    const hue = k.pick(['#f2c230', '#e0506e', '#f6f3ea', '#b04fc0', '#ef7a2c'])
    for (let i = 0; i < 7; i++) k.put('bloom', cx + Math.cos(i * 1.05) * (i ? 1.1 : 0), cz + Math.sin(i * 1.05) * (i ? 1.1 : 0), undefined, { y: 0.12, soft: true, tone: hue })
    k.put('bench', x + u * (w / 2 - 1.1), z + v * d * 0.17, u > 0 ? Math.PI : 0)
  }
  for (let i = 0; i < trees; i++) {
    const [u, v] = [k.r() < 0.5 ? -1 : 1, k.r() < 0.5 ? -1 : 1]
    k.put(k.pick(['tree', 'tree', 'palm', 'rain'] as const), x + u * k.between(w * 0.3, w * 0.45), z + v * k.between(d * 0.28, d * 0.45), undefined, { s: k.between(0.85, 1.25), tone: k.pick(['#ffffff', '#f3e6b8', '#d8e8b4']) })
  }
  k.chat(x + 2.6, z - w * 0.12 - 2)
  k.stay(x - 1.4, z + 4.2, 1, 'stand', UNCLE)
}

/** Painted bays with cars in most of them. `a` is the way their noses point. */
export function carPark(k: Site, p: Area, a: number, full = 0.75, kinds: readonly ('car' | 'hatch' | 'taxi' | 'auto' | 'scooter' | 'bike' | 'bus' | 'truck')[] = ['car', 'car', 'hatch']) {
  k.floor('asphalt', p, '#ffffff', 0.12)
  const across = Math.abs(Math.cos(a)) > 0.7
  const [step, deep] = kinds[0] === 'bus' ? [3.6, 10.5] : kinds[0] === 'truck' ? [3.2, 7.4] : kinds[0] === 'scooter' || kinds[0] === 'bike' ? [1, 2.3] : kinds[0] === 'auto' ? [1.9, 3.4] : [2.7, 5]
  const [n, long] = across ? [Math.floor((p.z2 - p.z1) / step), p.x2 - p.x1] : [Math.floor((p.x2 - p.x1) / step), p.z2 - p.z1]
  // rows back to back, with room to drive between the pairs
  const rows: number[] = []
  for (let at = 0; at + deep <= long + 0.1; at += rows.length % 2 ? deep + 5.4 : deep) rows.push(at + deep / 2)
  rows.forEach((at, i) => {
    for (let j = 0; j < n; j++) {
      const u = (j + 0.5) * step
      const [x, z] = across ? [p.x1 + at, p.z1 + u] : [p.x1 + u, p.z1 + at]
      const lines = step > 2
      if (lines) k.mark(across ? x : x - step / 2, across ? z - step / 2 : z, across ? deep : 0.1, across ? 0.1 : deep)
      if (k.r() < full) k.put(k.pick(kinds), x, z, a + (i % 2 ? Math.PI : 0), { y: 0.1 })
    }
  })
}

/** Rows of vegetable sellers under coloured sheets. */
export function market(k: Site, p: Area, across = true) {
  k.floor('paving', p, '#a79c90', 0.12)
  const tones = ['#2f6fb0', '#d98a1f', '#3f8f5a', '#c2452f', '#e6dcc4', '#7a4f9a']
  const [w, d] = [p.x2 - p.x1, p.z2 - p.z1]
  const [rows, many] = across ? [Math.max(1, Math.floor(d / 4.6)), Math.floor(w / 3.1)] : [Math.max(1, Math.floor(w / 4.6)), Math.floor(d / 3.1)]
  for (let i = 0; i < rows; i++)
    for (let j = 0; j < many; j++) {
      const [u, v] = [(j + 0.5) * 3.1, ((i + 0.5) * (across ? d : w)) / rows]
      const [x, z] = across ? [p.x1 + u, p.z1 + v] : [p.x1 + v, p.z1 + u]
      const a = (across ? HALF : 0) + (i % 2 ? Math.PI : 0)
      if (k.r() < 0.08) continue
      k.put('veg', x, z, a, { tone: k.pick(tones), y: 0.12 })
      const at = new Here(x, z, a)
      k.stay(at.at(-0.95, 0).x, at.at(-0.95, 0).z, a, k.r() < 0.5 ? 'serve' : 'sell', k.r() < 0.5 ? UNCLE : MAN)
      if (k.r() < 0.55) k.stay(at.at(1.45, k.between(-0.6, 0.6)).x, at.at(1.45, 0).z, a + Math.PI, 'stand')
    }
}

/** Strings of paper flags from one side to the other. */
export function bunting(k: Site, x1: number, z1: number, x2: number, z2: number, y = 5.4) {
  const n = Math.max(6, Math.floor(Math.hypot(x2 - x1, z2 - z1) / 0.55))
  const a = Math.atan2(z2 - z1, x2 - x1)
  k.wire(x1, y, z1, x2, y, z2, 0.7)
  const b = k.t.on('paint').finish(0.9)
  for (let i = 0; i <= n; i++) {
    const t = i / n
    const [x, z, top] = [x1 + (x2 - x1) * t, z1 + (z2 - z1) * t, y - 2.8 * t * (1 - t)]
    const [c, s] = [Math.cos(a) * 0.17, Math.sin(a) * 0.17]
    b.quad([[x - c, top, z - s], [x + c, top, z + s], [x, top - 0.42, z], [x, top - 0.42, z]], ['#e8432f', '#f1b21c', '#2f8a4c', '#2b6c9e', '#e87ab0'][i % 5])
  }
}

/** A footpath in the air, with a roof like a long blue wave. */
export function skywalk(k: Site, line: P[], y = 5.6, tone = '#e9b92f', step = 11) {
  const { b, t } = k
  for (let i = 0; i + 1 < line.length; i++) {
    const [u, v] = [line[i], line[i + 1]]
    const long = Math.hypot(v.x - u.x, v.z - u.z)
    const at = new Here((u.x + v.x) / 2, (u.z + v.z) / 2, Math.atan2(v.z - u.z, v.x - u.x))
    at.box(b.on('plaster'), 0, 0, y, long + 3, 0.4, 3.4, '#b9b2a8').box(b.on('paint').finish(0.45, 0.3), 0, 0, y + 3.2, long + 3.4, 0.14, 4.2, tone)
    for (const s of [-1, 1]) at.box(b, 0, s * 1.65, y + 0.4, long + 3, 1, 0.08, '#2f6fb0').box(b, 0, s * 2.1, y + 2.9, long + 3.4, 0.35, 0.1, '#2f6fb0')
    t.on('paint').finish(0.45, 0.5)
    for (let f = -long / 2; f <= long / 2; f += 3) for (const s of [-1, 1]) at.box(t, f, s * 1.65, y + 1.4, 0.1, 1.9, 0.1, '#8d9096')
    for (let f = -long / 2 + 2; f <= long / 2 - 1; f += step) at.add(b.on('plaster'), cyl(0.42, 0.42, y, 10), '#b9b2a8', f, 0, y / 2).block(f, 0, 0.9, 0.9, y)
    at.box(b.on('paint').finish(0.4, 0, 1.2), 0, 0, y + 3.14, long, 0.05, 0.25, '#fff3d6')
  }
}

/** Three lines of welcome on an arch over the way in. */
export function archway(k: Site, at: Here, wide: number, high: number, lines: string[], stone = '#e0b27a', trim = '#b5693f') {
  const { b } = k
  b.on('plaster')
  for (const s of [-1, 1]) {
    at.box(b, 0, s * (wide / 2 + 0.9), 0, 1.8, high, 1.8, stone).box(b, 0, s * (wide / 2 + 0.9), high, 2.2, 0.4, 2.2, trim).box(b, 0, s * (wide / 2 + 0.9), 0, 2.2, 0.9, 2.2, trim)
    at.add(b, ball(12, 7, 0, 1.6), stone, 0, s * (wide / 2 + 0.9), high + 0.4, 0, 0, 0, 1, 1.2, 1).block(0, s * (wide / 2 + 0.9), 2, 2, high)
  }
  const span = path([[-wide / 2 - 0.1, 0], [wide / 2 + 0.1, 0], [wide / 2 + 0.1, 2.6], [-wide / 2 - 0.1, 2.6]])
  const cut = new THREE.Path()
  cut.moveTo(-wide / 2 + 0.2, 0.001)
  cut.quadraticCurveTo(0, 1.5, wide / 2 - 0.2, 0.001)
  span.holes.push(cut)
  at.add(b, new THREE.ExtrudeGeometry(span, { depth: 1.1, bevelEnabled: false, curveSegments: 10 }).translate(0, 0, -0.55), stone, 0, 0, high - 2, 0, HALF).box(b, 0, 0, high + 0.55, 1.5, 0.35, wide + 0.6, trim)
  for (const [f, turn] of [[0.8, 0], [-0.8, Math.PI]]) {
    const q = at.at(f, 0)
    k.sign(lines, q.x, high + 1.9, q.z, at.a + turn, wide * 0.92, 2.3, trim, '#fff4dc', b, turn ? 0 : 0.2)
  }
}

/** Chhatrapati Shivaji Maharaj on horseback, as he stands at so many corners of the city. */
export function rider(k: Site, at: Here) {
  const { b } = k
  at.box(b.on('plaster'), 0, 0, 0, 5.4, 0.7, 4, '#a89a88').box(b, 0, 0, 0.7, 3.6, 2.6, 2.2, '#8a5a44').box(b, 0, 0, 3.3, 4, 0.25, 2.6, '#c9b79c').block(0, 0, 5.4, 4, 4)
  const bronze = '#5d4a32'
  b.on('paint').finish(0.38, 0.75)
  const y = 3.55
  at.add(b, ball(10, 8), bronze, 0, 0, y + 1.75, 0, 0, 0, 1.15, 0.52, 0.44).add(b, cyl(0.24, 0.42, 1.3, 8), bronze, 1.15, 0, y + 2.3, 0, 0, -0.7).add(b, ball(8, 6), bronze, 1.72, 0, y + 2.75, 0, 0, -0.6, 0.45, 0.2, 0.17)
  for (const [f, l, lean, h] of [[0.75, 0.24, 0.9, 1.2], [0.8, -0.24, 0.1, 1.5], [-0.8, 0.24, -0.12, 1.5], [-0.85, -0.24, -0.2, 1.5]]) at.add(b, cyl(0.15, 0.09, h, 6), bronze, f + lean * 0.4, l, y + 0.85 + (lean > 0.5 ? 0.35 : 0), 0, 0, lean)
  at.add(b, cyl(0.1, 0.03, 1.1, 5), bronze, -1.3, 0, y + 1.4, 0, 0, -0.5).add(b, cyl(0.26, 0.34, 0.95, 8), bronze, -0.05, 0, y + 2.6).add(b, ball(8, 6), bronze, 0, 0, y + 3.28, 0, 0, 0, 0.2, 0.24, 0.2).add(b, new THREE.ConeGeometry(0.27, 0.4, 8), bronze, -0.03, 0, y + 3.55)
  at.add(b, new THREE.BoxGeometry(0.05, 1.5, 0.07), '#b9b2a4', 0.75, 0.5, y + 3.4, 0, 0, -0.75)
}

/** A policeman and his striped barrier. */
export function checkpoint(k: Site, at: Here, wide: number) {
  for (let i = 0; i < 6; i++) at.box(k.t.on('paint').finish(0.5), 0, (i - 2.5) * (wide / 6), 0.85, 0.1, 0.3, wide / 6, i % 2 ? '#f4f1ea' : '#c42a18')
  for (const l of [-wide / 2 + 0.3, wide / 2 - 0.3]) at.box(k.t, 0, l, 0, 0.5, 0.85, 0.1, '#5b5e66')
  at.block(0, 0, 0.5, wide)
  k.stay(at.at(1, wide / 2 + 0.6).x, at.at(1, wide / 2 + 0.6).z, at.a, 'direct', COP)
  k.stay(at.at(-0.8, -wide / 2 + 0.8).x, at.at(-0.8, -wide / 2 + 0.8).z, at.a, 'stand', k.r() < 0.5 ? COP : GIRL)
}

/* ---------- somewhere to stay ---------- */

/** A seafront hotel: a balcony for every room, a porch for the cars, its name in lights. `d` is how wide it is. */
export function hotel(k: Site, at: Here, d: number, h: number, name: string, wall = '#f6ecdc', trim = '#c9824a') {
  const { b, t } = k
  const w = 13
  const top = 5 + Math.round((h - 5) / 3.2) * 3.2
  at.box(b.on('plaster'), 0, 0, 0, w + 2, 4.7, d + 1, wall).box(b, 0, 0, 4.7, w + 2.8, 0.35, d + 1.8, trim).block(0, 0, w + 2, d + 1, h)
  k.prism([at.at(-w / 2, d / 2), at.at(w / 2, d / 2), at.at(w / 2, -d / 2), at.at(-w / 2, -d / 2)], 5, top, 'faceB', wall)
  for (let y = 5; y < top; y += 3.2) {
    at.box(b.on('plaster'), w / 2 + 0.6, 0, y, 1.3, 0.22, d, '#fffaf0').box(t.on('paint').finish(0.12, 0.2), w / 2 + 1.2, 0, y + 0.22, 0.05, 0.9, d - 0.2, '#a9c6cf').box(t.finish(0.4, 0.4), w / 2 + 1.22, 0, y + 1.12, 0.08, 0.07, d, '#e9ebee')
  }
  for (const l of spread(Math.floor(d / 4) + 1, 4)) if (Math.abs(l) <= d / 2) at.box(b.on('plaster'), w / 2 + 0.55, l, 5, 1.2, top - 5, 0.18, '#fffaf0')
  at.box(b, 0, 0, top, w + 1.6, 0.5, d + 1, trim).box(b, -1, 0, top + 0.5, w * 0.5, 3, d * 0.4, wall)
  // the porch
  at.box(b, w / 2 + 5, 0, 4.4, 8, 0.5, 9.4, trim)
  for (const l of [-4.2, 4.2]) at.add(b, cyl(0.28, 0.32, 4.4, 10), '#fffaf0', w / 2 + 8.4, l, 2.2).block(w / 2 + 8.4, l, 0.7, 0.7)
  at.panel(b.on('paint').finish(0.3, 0, 1.1), w / 2 + 1.04, 0, 0.1, d * 0.72, 3.6, '#f0c987').box(b.finish(0.4, 0, 1.6), w / 2 + 5, 0, 4.36, 5, 0.05, 6, '#fff3d6')
  for (const l of spread(Math.floor((d * 0.72) / 2.4), 2.4)) at.box(t.on('paint').finish(0.4, 0.5), w / 2 + 1.08, l, 0.1, 0.08, 3.6, 0.1, '#6a4a30')
  const [p, q] = [at.at(w / 2 + 9.05, 0), at.at(w * 0.25 + 0.2, 0)]
  k.sign([name], p.x, 4.65, p.z, at.a, 8.6, 0.8, trim, '#ffffff', b)
  k.sign([name], q.x, top + 2.4, q.z, at.a, Math.min(d * 0.4, name.length * 1.1), 1.9, '#141a22', '#ffcf7a', b)
  for (const l of [-1, 1]) for (const f of [2.5, 6, 9.5]) k.put('palm', at.at(w / 2 + f, l * (d / 2 - 1)).x, at.at(w / 2 + f, l * (d / 2 - 1)).z, undefined, { s: k.between(0.7, 0.9) })
  k.stay(at.at(w / 2 + 2, 1.6).x, at.at(w / 2 + 2, 1.6).z, at.a, 'stand', MAN)
}

/** A pool with loungers and umbrellas round it. */
export function pool(k: Site, x: number, z: number, rx: number, rz: number) {
  k.floor('paving', { x1: x - rx - 2.4, x2: x + rx + 2.4, z1: z - rz - 2.4, z2: z + rz + 2.4 }, '#f1e2cc', 0.14)
  k.pond(k.oval(x, z, rx, rz, 22), 0.03, '#eef2f0')
  k.b.on('paint').finish(0.2, 0, 0.12).floor(k.oval(x, z, rx - 0.1, rz - 0.1, 22), 0.1, '#58b8cf')
  for (const s of [-1, 1])
    for (let u = -rx + 1; u <= rx - 1; u += 2.7) {
      k.put('parasol', x + u, z + s * (rz + 1.5), 0, { s: 0.9, tone: k.pick(['#e8b04a', '#ffffff', '#d8604a', '#4aa0a8']) })
      k.t.on('paint').finish(0.8).box(x + u + 1.3, 0.35, z + s * (rz + 1.4), 0.65, 0.09, 1.8, '#ffffff')
    }
}

/** A single-screen cinema with this week's pictures up over the door. */
export function talkies(k: Site, at: Here, d: number, name: string, wall = '#e8c79a', trim = '#a8321f') {
  const { b, t } = k
  at.box(b.on('plaster'), -7, 0, 0, 14, 13, d, wall).box(b, 0.3, 0, 9.4, 0.8, 5, d + 0.4, trim).box(b, 1.4, 0, 4, 3, 0.4, d, trim).block(-7, 0, 14, d, 13)
  for (let i = -2; i <= 2; i++) at.box(b, 0.75, i * 0.9, 4.4, 0.5, 11.5 - Math.abs(i) * 1.1, 0.7, i % 2 ? '#fff4dc' : trim)
  at.box(b.on('paint').finish(0.3, 0, 1.4), 1.4, 0, 3.94, 2.4, 0.06, d - 2, '#ffe6b0').panel(b.finish(0.3, 0, 0.8), 0.05, 0, 0.1, d * 0.5, 3.4, '#f0b45a')
  const wide = (d - 4) / 4
  const q = (l: number, f = 0.76) => at.at(f, l)
  FILMS.forEach((f, i) => {
    const p = q((i < 2 ? -1 : 1) * (2.4 + wide * ((i % 2) + 0.5)), 0.1)
    k.picture(k.stock.signs.film(...f), p.x, 7, p.z, at.a, wide - 0.5, 4.6, b)
  })
  k.sign([name], q(0, 1.02).x, 16.2 - 3.6, q(0, 1.02).z, at.a, 9, 1.5, '#1a1016', '#ffcf5a', b)
  for (let l = -d / 2 + 0.6; l < d / 2; l += 0.7) at.box(t.on('paint').finish(0.3, 0, 4), 2.95, l, 4.15, 0.1, 0.12, 0.12, l % 1.4 < 0.7 ? '#ffd23f' : '#ff7a4a')
  for (let i = 0; i < 7; i++) k.stay(q((i - 3) * 0.75, 3.4 + (i % 2) * 0.2).x, q((i - 3) * 0.75, 3.4).z, at.a + HALF, i % 3 ? 'stand' : 'text')
}

/** The wheel that comes with every fair. */
export function wheel(k: Site, at: Here, r = 10) {
  const { b } = k
  b.on('paint').finish(0.5, 0.4)
  for (const f of [-1.9, 1.9]) for (const s of [-1, 1]) at.add(b, new THREE.CylinderGeometry(0.16, 0.22, Math.hypot(r + 1.6, r * 0.45), 7), '#2f5f9e', f, (s * r * 0.45) / 2, (r + 1.6) / 2, s * Math.atan2(r * 0.45, r + 1.6))
  at.block(0, 0, 5, r, 3)
  const w = new Blocks()
  w.finish(0.4, 0.4)
  for (const f of [-1.3, 1.3]) {
    for (const q of [r, r * 0.72]) w.add(new THREE.TorusGeometry(q, 0.09, 5, 40), f > 0 ? '#e8432f' : '#f1b21c', place(f, 0, 0, 0, HALF))
    for (let i = 0; i < 12; i++) w.add(new THREE.BoxGeometry(0.07, r * 2, 0.07), i % 2 ? '#e9ebee' : '#e8432f', place(f, 0, 0, (i * Math.PI) / 12))
    w.finish(0.4, 0, 4)
    for (let i = 0; i < 36; i++) w.box(f * 1.06, Math.cos(i * 0.1745) * r - 0.09, Math.sin(i * 0.1745) * r, 0.1, 0.2, 0.2, ['#ff5a7a', '#ffd23f', '#5affc0', '#6ab4ff'][i % 4])
    w.finish(0.4, 0.4)
  }
  w.add(new THREE.CylinderGeometry(0.4, 0.4, 4.2, 10), '#2f5f9e', place(0, 0, 0, 0, 0, HALF))
  for (let i = 0; i < 12; i++) w.box(0, Math.cos((i * Math.PI) / 6) * r - 0.05, Math.sin((i * Math.PI) / 6) * r, 2.6, 0.1, 0.1, '#e9ebee')
  const cabin = new Blocks()
  cabin.finish(0.5, 0.1).box(0, -1.9, 0, 1.7, 0.9, 1.5, '#ffffff').finish(0.5, 0.1, -1).box(0, -1.9, 0, 1.75, 0.2, 1.55, '#2f5f9e').add(new THREE.ConeGeometry(1.3, 0.6, 8), '#f1b21c', place(0, -0.35, 0))
  for (const f of [-0.75, 0.75]) for (const l of [-0.65, 0.65]) cabin.box(f, -1.1, l, 0.05, 0.75, 0.05, '#e9ebee')
  k.stock.turning.push({ b: w, x: at.x, y: r + 1.9, z: at.z, a: at.a, rate: 1.3, hung: { b: cabin, n: 12, r } })
}

/** Painted horses under a striped roof. */
export function carousel(k: Site, x: number, z: number, r = 4) {
  k.b.on('plaster').add(cyl(r + 0.4, r + 0.5, 0.3, 24), '#d8604a', place(x, 0.3, z))
  solid({ x, z, w: r * 1.7, d: r * 1.7, h: 3 })
  const c = new Blocks()
  c.finish(0.6).add(cyl(0.5, 0.6, 3.6, 12), '#f4e2b8', place(0, 1.8, 0))
  for (let i = 0; i < 16; i++) {
    const g = new THREE.ConeGeometry(r + 0.3, 1.7, 2, 1, true, (i * Math.PI) / 8, Math.PI / 8)
    c.add(g, i % 2 ? '#fff4dc' : '#e8432f', place(0, 4.4, 0))
  }
  for (let i = 0; i < 10; i++) {
    const a = (i * Math.PI) / 5
    const q = new THREE.Matrix4().multiplyMatrices(place(Math.cos(a) * (r - 0.8), 1.1 + (i % 2) * 0.35, Math.sin(a) * (r - 0.8), 0, -a - HALF), new THREE.Matrix4())
    const hue = ['#ffffff', '#6a4a30', '#e8b04a', '#3c3f45'][i % 4]
    c.finish(0.5).add(ball(8, 6), hue, new THREE.Matrix4().multiplyMatrices(q, place(0, 0.1, 0, 0, 0, 0, 0.62, 0.3, 0.26))).add(new THREE.BoxGeometry(0.22, 0.7, 0.2), hue, new THREE.Matrix4().multiplyMatrices(q, place(0.55, 0.5, 0, 0, 0, -0.5))).add(new THREE.BoxGeometry(0.5, 0.22, 0.2), hue, new THREE.Matrix4().multiplyMatrices(q, place(0.82, 0.8, 0, 0, 0, -0.3)))
    for (const [f, l] of [[0.4, 0.14], [0.4, -0.14], [-0.4, 0.14], [-0.4, -0.14]]) c.add(new THREE.BoxGeometry(0.1, 0.7, 0.1), hue, new THREE.Matrix4().multiplyMatrices(q, place(f, -0.4, l, 0, 0, f * 0.5)))
    c.finish(0.3, 0.8).add(new THREE.CylinderGeometry(0.035, 0.035, 3.2, 5), '#e2b64a', place(Math.cos(a) * (r - 0.8), 2, Math.sin(a) * (r - 0.8)))
  }
  c.finish(0.4, 0, 3)
  for (let i = 0; i < 24; i++) c.box(Math.cos(i * 0.262) * (r + 0.1), 3.5, Math.sin(i * 0.262) * (r + 0.1), 0.14, 0.14, 0.14, i % 2 ? '#ffd23f' : '#ff8ab0')
  k.stock.turning.push({ b: c, x, y: 0.4, z, a: 0, rate: 5, flat: true })
}

/* ---------- more ways to live ---------- */

/** Four floors of one-room homes along open galleries, with the washing out and somebody always looking down. */
export function chawl(k: Site, at: Here, long: number, floors = 4, tone = '#c9a27a', wood = '#5f4330') {
  const { b, t, s } = k
  const h = floors * 3.1
  at.box(b.on('plaster'), -3.2, 0, 0, 6.4, h, long, tone).block(-2.2, 0, 8.4, long, h)
  tiles(at.from(-2.2, 0), b, h, 8.6, long, 2.3)
  const doors = spread(Math.floor(long / 3.3), 3.3)
  for (let i = 0; i < floors; i++) {
    const y = i * 3.1
    if (i) at.box(b.on('plaster'), 0.95, 0, y - 0.2, 1.9, 0.2, long, '#b9a58c')
    for (const l of doors) {
      at.panel(t.on('paint').finish(0.8), 0.03, l - 0.8, y + 0.05, 1, 2.1, k.pick(['#3c6a5a', '#7a3f2c', '#2f5f86', '#a5782f', '#54432f']))
      if (k.r() < 0.3) at.panel(t.finish(0.6, 0, 0.8), 0.04, l + 0.6, y + 1, 1, 1.1, '#e6aa5c')
      else at.panel(t.finish(0.2, 0.2), 0.04, l + 0.6, y + 1, 1, 1.1, '#27333b')
    }
    if (!i) continue
    // the railing, and everything that hangs from it
    t.on('paint').finish(0.8)
    at.box(t, 1.86, 0, y + 0.95, 0.09, 0.09, long, wood).box(t, 1.86, 0, y + 0.1, 0.07, 0.07, long, wood)
    for (let l = -long / 2 + 0.2; l < long / 2; l += 0.42) at.box(s.on('paint').finish(0.8), 1.86, l, y + 0.1, 0.045, 0.88, 0.045, wood)
    for (let l = -long / 2 + 0.6; l < long / 2 - 0.6; l += 1.05) if (k.r() < 0.5) at.box(t, 1.95, l, y + 0.98 - 0.95, 0.03, 0.95, k.between(0.5, 0.95), k.pick(['#e8e3d6', '#c43b2f', '#2f7a68', '#e0932f', '#2c5c8f', '#8a3a72', '#f1d9a0']))
    if (k.r() < 0.8) {
      const q = at.at(1.35, k.between(-long / 2 + 1, long / 2 - 1))
      k.stay(q.x, q.z, at.a, k.pick(['stand', 'call', 'talk', 'text'] as const), k.pick([UNCLE, 4, 5, LAD]), 0, y - 0.1)
    }
  }
  for (const l of spread(Math.floor(long / 3.3) + 1, 3.3)) if (Math.abs(l) <= long / 2) at.box(b.on('paint').finish(0.8), 1.86, l, 0, 0.15, h, 0.15, wood)
  // the back has only windows and pipes
  const back = at.from(-6.4, 0, Math.PI)
  for (let i = 0; i < floors; i++) panes(k, back, 0, i * 3.1 + 1.1, 1, 1.1, doors, '#8a6a4a')
  for (const l of [-long * 0.3, long * 0.22]) back.box(t.on('paint').finish(0.7), 0.12, l, 0, 0.13, h, 0.13, '#2c2d31')
}

/** The new-old towers by Powai Lake: columns at the foot, columns at the top, and a dome over it all. */
export function palace(k: Site, x: number, z: number, w: number, d: number, h: number, a = 0, dome = '#7f8f86') {
  const { b, t } = k
  const at = new Here(x, z, a)
  const [cream, trim, dark] = ['#efe0c6', '#fbf3e2', '#3a4248']
  const top = 7.4 + Math.round((h - 7.4) / 3.2) * 3.2
  at.box(b.on('plaster'), 0, 0, 0, w, 7, d, '#d9c6a6').box(b, 0, 0, 6.9, w + 2.6, 0.6, d + 2.6, trim).block(0, 0, w + 2, d + 2, h)
  for (const [turn, out, wide] of [[0, w / 2, d], [HALF, d / 2, w], [Math.PI, w / 2, d], [-HALF, d / 2, w]] as const) {
    const g = at.from(0, 0, turn)
    const n = Math.max(3, Math.round(wide / 3.8))
    for (const l of spread(n, wide / n)) {
      arched(g, b.on('paint').finish(0.2, 0.2, 0.25), out + 0.04, l, 0.2, wide / n - 1.3, 5.6, k.r() < 0.4 ? '#c9925a' : dark)
      if (l !== spread(n, wide / n)[n - 1]) g.add(b.on('plaster'), cyl(0.34, 0.4, 6.8, 9), trim, out + 1, l + wide / n / 2, 3.4)
    }
    // columns and a gable up in the air
    for (const l of spread(4, wide * 0.2)) g.add(b.on('plaster'), cyl(0.42, 0.42, 6.4, 8), trim, out + 0.5, l, top - 3.2)
    g.box(b, out + 0.45, 0, top, 1.5, 0.7, wide * 0.72, trim)
    const p = (l: number, y: number) => {
      const q = g.at(out + 0.9, l)
      return [q.x, y, q.z]
    }
    const v = wide * 0.36
    b.quad([p(v, top + 0.7), p(-v, top + 0.7), p(0, top + 0.7 + wide * 0.16), p(0, top + 0.7 + wide * 0.16)], trim)
    for (const [y, c] of [[top * 0.36, trim], [top * 0.66, trim]] as const) g.box(b, out + 0.12, 0, y, 0.4, 0.5, wide + 0.4, c)
    t.on('plaster')
    for (let y = 10.6; y < top - 7; y += 3.2) for (const l of [-0.3, 0.3]) g.box(t, out + 0.5, l * wide, y, 1, 0.9, wide * 0.17, trim)
  }
  k.prism([at.at(-w / 2, d / 2), at.at(w / 2, d / 2), at.at(w / 2, -d / 2), at.at(-w / 2, -d / 2)], 7.4, top, 'faceB', cream)
  // corners rounded off with drums, each with a cap
  for (const [f, l] of [[w / 2, d / 2], [w / 2, -d / 2], [-w / 2, d / 2], [-w / 2, -d / 2]]) {
    at.add(b.on('plaster'), cyl(1.25, 1.25, top - 5, 10), cream, f * 0.96, l * 0.96, 7.4 + (top - 5) / 2).add(b, cyl(1.7, 1.4, 0.5, 10), trim, f * 0.96, l * 0.96, top + 2.6)
    at.add(b.on('paint').finish(0.4, 0.5), ball(10, 5, 0, 1.57), dome, f * 0.96, l * 0.96, top + 2.8, 0, 0, 0, 1.4, 1.7, 1.4)
  }
  const r = Math.min(w, d) * 0.27
  at.add(b.on('plaster'), cyl(r, r + 0.4, 4.6, 14), cream, 0, 0, top + 2.3)
  for (let i = 0; i < 10; i++) at.add(b, cyl(0.24, 0.24, 3.6, 6), trim, Math.cos(i * 0.628) * (r + 0.7), Math.sin(i * 0.628) * (r + 0.7), top + 2.4)
  at.add(b, cyl(r + 1.1, r + 1.1, 0.5, 18), trim, 0, 0, top + 4.7).add(b.on('paint').finish(0.4, 0.5), ball(18, 8, 0, 1.57), dome, 0, 0, top + 4.9, 0, 0, 0, r + 0.5, r + 1.1, r + 0.5)
  at.add(b, new THREE.ConeGeometry(0.22, 2.6, 6), '#d9b45a', 0, 0, top + r + 7).add(b.finish(0.4, 0, 6), ball(6, 4), '#ff3322', 0, 0, top + r + 8.4, 0, 0, 0, 0.2, 0.2, 0.2)
  return top
}

/** Rows of spinach and radish, on any ground nobody has built on yet. */
export function crops(k: Site, p: Area, across = false) {
  const { t } = k
  k.floor('sand', p, '#6d5038', 0.15)
  const tones = ['#5f8f3f', '#79a64a', '#4a7d3c', '#8db255']
  const [from, to] = across ? [p.z1, p.z2] : [p.x1, p.x2]
  let i = 0
  for (let v = from + 0.6; v < to - 0.4; v += 1.15, i++) {
    if (i % 7 === 6) continue
    const [w, d] = across ? [p.x2 - p.x1 - 0.8, 0.62] : [0.62, p.z2 - p.z1 - 0.8]
    const n = Math.max(1, Math.round(Math.max(w, d) / 7))
    for (let q = 0; q < n; q++) {
      const off = ((q + 0.5) / n - 0.5) * Math.max(w, d)
      const [x, z] = across ? [(p.x1 + p.x2) / 2 + off, v] : [v, (p.z1 + p.z2) / 2 + off]
      t.on('canopy').box(x, 0.14, z, across ? w / n - 0.4 : w, 0.22 + (i % 3) * 0.1, across ? d : d / n - 0.4, tones[(i + (q >> 1)) % 4])
    }
  }
}

/** A tent of blue sheets over whatever is being sold, sorted or slept under. */
export function lean(k: Site, at: Here, w: number, d: number, h: number, tone: string) {
  const { b } = k
  const p = (f: number, l: number, y: number) => [at.at(f, l).x, at.y + y, at.at(f, l).z]
  b.on('paint').finish(0.8).quad([p(w / 2, d / 2, h), p(w / 2, -d / 2, h), p(-w / 2, -d / 2, h + 0.7), p(-w / 2, d / 2, h + 0.7)], tone)
  for (const [f, l] of [[-1, -1], [-1, 1], [1, -1], [1, 1]]) at.box(k.t.on('paint').finish(0.9), (f * w) / 2, (l * d) / 2, 0, 0.09, h + (f < 0 ? 0.7 : 0), 0.09, '#9b7a4a')
}
