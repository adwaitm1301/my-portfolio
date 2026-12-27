import * as THREE from 'three'
import type { Blocks } from '../shared/kit'
import { place } from '../shared/models'
import { COP, LAD, MAN, UNCLE } from './crowd'
import * as L from './land'
import { garden, glass, highrise } from './props'
import { kerb } from './roads'
import { Here, type Site } from './site'
import { flock } from './tracks'

/* Across the harbour: the sea bridge, and where it comes down in Navi Mumbai. Mostly green, so it costs next to nothing. */

const [E, S, W, N] = [0, Math.PI / 2, Math.PI, -Math.PI / 2]
const HALF = Math.PI / 2
const { x: X, z: Z, r: R, half: WIDE } = L.ROUND
const { x1: X1, x2: X2, z1: Z1, z2: Z2 } = L.NAVI
const { QUAY, shore } = L

/** Smooth ground, `h` metres up at each spot. */
export function mound(b: Blocks, x1: number, x2: number, z1: number, z2: number, n: number, m: number, color: string, h: (x: number, z: number) => number) {
  const g = new THREE.PlaneGeometry(x2 - x1, z2 - z1, n, m).rotateX(-HALF).translate((x1 + x2) / 2, 0, (z1 + z2) / 2)
  const p = g.getAttribute('position')
  for (let i = 0; i < p.count; i++) p.setY(i, h(p.getX(i), p.getZ(i)))
  g.computeVertexNormals()
  const uv = g.getAttribute('uv')
  for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i), p.getZ(i))
  b.add(g, color)
}

/* ---------- over the water ---------- */

export function setu(k: Site) {
  const { b } = k
  // a lamp on each side every so often, all the way across
  for (let i = 0, x = 540; x < X1; i++, x += 36) {
    const s = i % 2 ? 1 : -1
    if (s < 0 && Math.abs(x - L.RING) < 20) continue
    k.put('lamp', x, Z + s * 10.35, s > 0 ? N : S, { y: L.lift(x, Z) + 0.9, soft: true })
  }
  const over = (x: number, lines: string[], back: string[]) => {
    const y = L.lift(x, Z)
    b.on('paint').finish(0.4, 0.6)
    for (const s of [-1, 1]) b.box(x, y, Z + s * 10.7, 0.4, 8.2, 0.4, '#8d9399')
    b.box(x, y + 7.6, Z, 0.35, 0.35, 21.6, '#8d9399').box(x, y + 6.2, Z, 0.3, 0.3, 21.6, '#8d9399')
    k.sign(lines, x - 0.3, y + 7, Z - 4.4, W, 11, 2.4, '#1c6b47', '#ffffff', b, 0.12)
    k.sign(back, x + 0.3, y + 7, Z + 4.4, E, 11, 2.4, '#1c6b47', '#ffffff', b, 0.12)
  }
  over(526, ['अटल सेतू  शिवडी - न्हावा शेवा', 'ATAL SETU · NAVI MUMBAI'], ['मुंबई', 'SEWRI · DADAR · CSMT'])
  over(1238, ['नवी मुंबईत आपले स्वागत आहे', 'WELCOME TO NAVI MUMBAI'], ['अटल सेतू, मुंबई', 'ATAL SETU · MUMBAI'])

  // mud that shows at low tide, and who comes for it
  for (const [x, z, w, d] of [[612, -392, 60, 17], [668, -286, 46, 13], [1168, -386, 44, 15], [1196, -282, 36, 13]]) b.on('sand').add(new THREE.SphereGeometry(1, 18, 5, 0, Math.PI * 2, 0, HALF), '#6d5a48', place(x, -1.75, z, 0, 0, 0, w, 0.6, d))
  flock(k, 60, 576, 648, -402, -382, -1.34)
  flock(k, 34, 640, 694, -292, -280, -1.34)
  flock(k, 40, 1140, 1196, -394, -378, -1.34)
  flock(k, 26, 1174, 1216, -288, -276, -1.34)
  for (const [x, z, a] of [[640, -520, 0.4], [806, -262, 2.6], [910, -404, 0.2], [1010, -272, 3.3], [1070, -396, 5.9], [860, -196, 1.1]]) k.put('boat', x, z, a, { y: -1.5, soft: true, tone: k.pick(['#2f6fb0', '#c43b2f', '#3f8a55', '#e0932f']) })
  ship(b, new Here(880, -118, 0.12), '#26405e', 4)

  const { x: ex, z: ez, rx, rz } = L.ISLAND
  mound(b.on('canopy'), ex - rx, ex + rx, ez - rz, ez + rz, 18, 10, '#9fb56a', (x, z) => {
    const d = Math.hypot((x - ex) / rx, (z - ez) / rz)
    const two = 30 * Math.exp(-(((x - ex + 38) / 40) ** 2) - ((z - ez) / 34) ** 2) + 24 * Math.exp(-(((x - ex - 44) / 34) ** 2) - ((z - ez + 4) / 30) ** 2)
    return d > 1 ? -4 : (1 - d ** 5) * (two + 4 + Math.sin(x * 0.19 + z * 0.23) * 1.6) - 2
  })
  b.on('plaster').box(ex - 6, -1.6, ez - rz - 14, 3.4, 1.9, 36, '#b8aea2')
  k.put('boat', ex + 1, ez - rz - 28, N, { y: -1.5, soft: true, tone: '#f1efe9' })
  for (let i = 0; i < 9; i++) k.put('palm', ex - 40 + i * 9, ez - rz + 11 + (i % 3) * 3, undefined, { y: 0.8, soft: true, s: k.between(0.9, 1.3) })
}

/** A container ship, with its bow the way it is facing. */
export function ship(b: Blocks, at: Here, hue: string, rows: number) {
  const long = 26 + rows * 14
  b.on('paint').finish(0.6, 0.2)
  at.box(b, -4, 0, -2.2, long, 6.6, 15, hue).box(b, -4, 0, -2.2, long + 0.1, 1.5, 15.1, '#7a2a24')
  // the bow comes to a point
  const [p, q, r] = [at.at(long / 2 - 4, 7.5), at.at(long / 2 + 8, 0), at.at(long / 2 - 4, -7.5)]
  for (const [u, v] of [[p, q], [q, r]]) b.quad([[u.x, -2.2, u.z], [v.x, -2.2, v.z], [v.x, 5.4, v.z], [u.x, 4.4, u.z]], hue)
  b.quad([[p.x, 4.4, p.z], [q.x, 5.4, q.z], [q.x, 5.4, q.z], [r.x, 4.4, r.z]], '#8d9096')
  at.box(b, -4 - long / 2 + 5, 0, 4.4, 6, 11, 13, '#f1efe9').box(b, -4 - long / 2 + 5, 0, 12.4, 6.3, 1.3, 14.6, '#22313c').box(b, -4 - long / 2 + 1.6, 0, 15.4, 2.6, 4, 3, '#d8622a')
  const tones = ['#b8432f', '#2f6fb0', '#d9a441', '#3f8a63', '#d8d6cf', '#6a4a8a', '#c86a2e']
  for (let i = 0; i < rows * 2; i++)
    for (let l = 0; l < 3; l++) {
      const high = 1 + ((i * 7 + l * 5) % 3)
      at.box(b, long / 2 - 9 - i * 6.6, (l - 1) * 4.6, 4.4, 6.1, high * 2.5, 4.4, tones[(i * 3 + l * 2) % 7])
    }
}

/** The tall cranes that lift boxes off the ships, reaching out the way they face. */
function gantry(b: Blocks, at: Here, hue: string) {
  b.on('paint').finish(0.5, 0.3)
  for (const f of [-7, 7]) for (const l of [-8, 8]) at.box(b, f, l, 0, 1.1, 30, 1.1, hue).block(f, l, 1.4, 1.4)
  for (const f of [-7, 7]) at.box(b, f, 0, 13, 0.9, 1.2, 16, hue).box(b, f, 0, 28.6, 0.9, 1.4, 16, hue)
  for (const l of [-3, 3]) at.box(b, 10, l, 29.6, 62, 1.5, 0.8, hue)
  for (let f = -18; f < 42; f += 6) at.box(b, f, 0, 30, 0.4, 0.4, 6, hue)
  at.box(b, -4, 0, 31, 9, 4, 6, '#e9ebee').box(b, 5, 0, 30, 0.8, 15, 0.8, hue)
  const [p, q] = [at.at(5, 0), at.at(38, 0)]
  b.add(new THREE.CylinderGeometry(0.16, 0.16, 36.2, 4), hue, place((p.x + q.x) / 2, 38, (p.z + q.z) / 2, 0, -at.a).multiply(place(0, 0, 0, 0, 0, HALF - 0.42)))
  at.box(b, 24, 0, 27.8, 3, 1.6, 4, '#26343c').box(b, 24, -1.2, 15, 0.08, 13, 0.08, '#2b2d32').box(b, 24, 1.2, 15, 0.08, 13, 0.08, '#2b2d32').box(b, 24, 0, 12.6, 2.4, 2.5, 6, '#2f6fb0')
}

/* ---------- the other side ---------- */

/** One petal, seen from either side: wide in the middle, cupped, and pointed at the tip. */
function petal(b: Blocks, at: Here, wide: number, high: number, out: number, color: string) {
  for (const s of [1, -1]) {
    const g = new THREE.PlaneGeometry(2, 1, 4, 6)
    const p = g.getAttribute('position')
    for (let i = 0; i < p.count; i++) {
      const [u, v] = [p.getX(i) * s, p.getY(i) + 0.5]
      const w = (1 - v ** 3.4) * (0.56 + v * (1 - v) * 1.75)
      p.setXYZ(i, out * v ** 1.7 + (1 - u * u) * -0.09 * wide * (1 - v), high * (v - 0.16 * v ** 3), (u * w * wide) / 2)
    }
    g.computeVertexNormals()
    at.add(b, g, color, 0, 0, 0)
  }
}

/** A flamingo as tall as a house. */
function bird(b: Blocks, at: Here, s: number, bow: number) {
  b.on('paint').finish(0.45)
  const pink = '#f0899c'
  const ball = (r: number) => new THREE.SphereGeometry(r, 12, 9)
  for (const l of [-0.22, 0.24]) at.add(b, new THREE.CylinderGeometry(0.07, 0.09, 3.4, 6), '#e4677f', 0, l * s, 1.7 * s, 0, 0, 0, s, s, s)
  at.add(b, ball(1), pink, 0, 0, 4 * s, 0, 0, 0.12, 1.5 * s, 0.86 * s, 0.82 * s)
  at.add(b, new THREE.ConeGeometry(0.62, 1.5, 9), '#e86f88', -1.5 * s, 0, 3.95 * s, 0, 0, HALF + 0.2, s, s, s)
  const line = new THREE.CatmullRomCurve3([[1.1, 4.3], [1.85, 4.9], [1.7, 5.9], [1.25, 6.7], [1.6, 7.5 - bow], [2.2, 7.55 - bow * 1.2]].map(([x, y]) => new THREE.Vector3(x, y, 0)))
  at.add(b, new THREE.TubeGeometry(line, 16, 0.21, 7), pink, 0, 0, 0, 0, 0, 0, s, s, s)
  at.add(b, ball(0.36), pink, 2.3 * s, 0, (7.55 - bow * 1.2) * s, 0, 0, 0, 1.2 * s, s, 0.9 * s)
  at.add(b, new THREE.ConeGeometry(0.2, 0.95, 7), '#1c1a1e', 2.75 * s, 0, (7.22 - bow * 1.2) * s, 0, 0, Math.PI + 0.62, s, s, s)
}

/** The new airport: a lotus with its feet in the runway. */
function terminal(k: Site) {
  const { b, t } = k
  const at = new Here(1463, Z, W)
  const [deep, wide, h] = [34, 112, 12]
  const p = [[deep / 2, -wide / 2], [-deep / 2, -wide / 2], [-deep / 2, wide / 2], [deep / 2, wide / 2]].map(([f, l]) => at.at(f, l))
  k.prism(p, 0.1, h, 'glass', '#dfe8ff', '#eef0ee')
  at.block(0, 0, deep, wide, h)
  const front = deep / 2
  t.on('paint').finish(0.12, 0.4, 0.5)
  for (let l = -44; l <= 44; l += 11) at.box(t, front + 0.1, l, 0.1, 0.3, 3.1, 4.4, '#2c3f4c').box(t, front + 0.3, l, 3.3, 1.2, 0.16, 5, '#f7f4ec')
  // columns that open out as they go up
  for (let l = -49.5; l <= 49.6; l += 11) {
    const g = new THREE.CylinderGeometry(3.7, 0.65, h, 10, 5, true)
    const v = g.getAttribute('position')
    for (let i = 0; i < v.count; i++) {
      const u = v.getY(i) / h + 0.5
      const r = 0.65 + 3.05 * u ** 2.8
      const now = Math.hypot(v.getX(i), v.getZ(i))
      v.setX(i, (v.getX(i) / now) * r), v.setZ(i, (v.getZ(i) / now) * r)
    }
    g.computeVertexNormals()
    const q = at.at(front + 5, l)
    b.on('paint').finish(0.5).add(g, '#f7f4ec', place(q.x, h / 2, q.z))
    L.post(q.x, q.z, 0.8)
  }
  b.on('paint').finish(0.5)
  at.box(b, 2, 0, h, deep + 14, 0.8, wide + 8, '#f7f4ec')
  // the petals, in rows, each one between two of the row in front, lit from below
  b.on('paint').finish(0.55, 0, 0.35)
  const roof = new Here(at.x, at.z, W, h + 0.5)
  const rows: [number, number, number, number, number, string][] = [[front + 6, 11, 10.6, 8.5, 2.6, '#fdf6ee'], [front - 3, 10, 11, 13, 2, '#f8dfe0'], [front - 13, 9, 11.4, 17.5, 1.4, '#fffaf4']]
  for (const [f, n, step, high, out, tone] of rows) for (let i = 0; i < n; i++) petal(b, roof.from(f, (i - (n - 1) / 2) * step), step * 1.16, high - Math.abs(i - (n - 1) / 2) * 0.7, out, tone)
  const name = at.at(front + 9.2, 0)
  k.sign(['नवी मुंबई आंतरराष्ट्रीय विमानतळ', 'NAVI MUMBAI INTERNATIONAL AIRPORT'], name.x, h + 0.2, name.z, W, 34, 3, '#14202b', '#ffe6b8', b, 0.3)
  /* gates, a taxiway and a runway, as long as the one across the bay */
  for (let v = Z - 110; v < Z + 190; v += 50) k.floor('asphalt', { x1: 1484, x2: 1574, z1: v, z2: v + 50 }, '#e4e2dc', 0.09)
  for (let v = Z - 222; v < Z + 220; v += 40) k.floor('asphalt', { x1: 1574, x2: 1606, z1: v, z2: Math.min(Z + 220, v + 40) }, '#ffffff', 0.1)
  for (let v = Z - 196; v < Z + 200; v += 16) k.mark(1590, v, 0.8, 8, '#f2f2f2', 0.115)
  for (const v of [Z - 212, Z + 210]) for (let o = -12; o <= 12; o += 3) k.mark(1590 + o, v, 1.4, 10, '#f2f2f2', 0.115)
  for (let v = Z - 104; v < Z + 176; v += 5) k.mark(1552, v, 0.2, 3.6, '#f0bb22', 0.105)
  b.on('paint').finish(0.3, 0, 5)
  for (let v = Z - 220; v < Z + 220; v += 14) for (const o of [1574.4, 1605.6]) b.box(o, 0.1, v, 0.3, 0.25, 0.3, Math.abs(v - Z) > 196 ? '#7dff9a' : '#fff3c9')
  for (const v of [Z - 60, Z - 20, Z + 20, Z + 60]) {
    for (let u = 1494; u < 1530; u += 5) k.mark(u, v, 3.4, 0.22, '#f0bb22', 0.105)
    b.on('paint').finish(0.4, 0.3).add(new THREE.BoxGeometry(12, 2.8, 2.8), '#d8dee2', place(1487.4, 5.2, v + 4.4, 0, -0.2)).box(1494, 3.7, v + 3.4, 3, 3.2, 3.4, '#aab4ba').box(1489, 0, v + 4.2, 0.9, 3.9, 0.9, '#8d9399')
    for (let i = 0; i < 4; i++) t.on('paint').finish(0.5, 0.2).box(1493 + i * 2.6, 0.3, v - 13.6, 2.2, 1.5, 1.5, i ? ['#c98a3a', '#3a6fa8', '#8d9096'][i % 3] : '#f1b21c')
    k.stay(1492, v - 4, E, 'direct', undefined)
  }

  // cabs at the kerb, and people with bags
  for (let i = 0; i < 9; i++) k.put(i % 3 === 1 ? 'car' : 'taxi', 1428.6, Z - 38 + i * 9.4, N)
  k.mill({ x1: 1433, x2: 1437, z1: Z - 44, z2: Z + 44 }, 10, ['stand', 'call', 'text', 'hail'])
  k.stay(1431, Z + 47, W, 'direct', COP)
}

export function navi(k: Site) {
  const { b, t } = k
  /* the ground, as far as the haze */
  for (let z = -1400; z < 160; ) {
    const n = z < QUAY ? Math.min(QUAY, z + 20) : z + 60
    b.on('grass').quad([[shore(n - 0.01), 0.05, n], [1760, 0.05, n], [1760, 0.05, z], [shore(z), 0.05, z]], (z / 20) % 3 ? '#b7c987' : '#aebf7c')
    b.on('plaster').quad([[shore(z), 0.5, z], [shore(n - 0.01), 0.5, n], [shore(n - 0.01) - 4.4, -2.5, n], [shore(z) - 4.4, -2.5, z]], '#8a8078')
    z = n
  }
  b.on('plaster').box((shore(QUAY) + 1434) / 2, -3, QUAY, 1434 - shore(QUAY), 3.25, 1.2, '#a39b90')
  // the hills behind Belapur
  mound(b.on('canopy'), 1628, 1760, -1400, 180, 4, 40, '#8fae62', (x, z) => {
    const u = (x - 1628) / 132
    return Math.sin(Math.min(1, u * 1.25) * HALF) * (34 + 26 * Math.sin(z * 0.0125 + 1) ** 2 + 9 * Math.sin(z * 0.041) + 5 * Math.sin(z * 0.09 + x * 0.03)) - 0.3
  })

  /* roads */
  const arc = (r: number, a1: number, a2: number, n: number) => Array.from({ length: n + 1 }, (_, i) => ({ x: X + Math.cos(a1 + ((a2 - a1) * i) / n) * r, z: Z + Math.sin(a1 + ((a2 - a1) * i) / n) * r }))
  b.on('asphalt').strip(arc(R, 0, Math.PI * 2, 56).slice(0, 56), -WIDE, WIDE, 0.08, '#ffffff', true)
  const mouth = [{ x: X1 - 2, z: Z + 10 }, { x: 1276, z: Z + 10 }, ...arc(R + 1, Math.PI * 0.74, Math.PI * 1.26, 12), { x: 1276, z: Z - 10 }, { x: X1 - 2, z: Z - 10 }]
  k.floor('asphalt', mouth, '#ffffff', 0.075)
  k.floor('asphalt', { x1: 1410, x2: 1431.5, z1: Z - 52, z2: Z + 52 }, '#ffffff', 0.075)
  k.floor('paving', { x1: 1431.5, x2: 1447, z1: Z - 60, z2: Z + 60 }, '#c9bfb4', 0.11)
  // kerbs, broken where a road comes in, and a green wedge that sorts out who goes where
  kerb(t, arc(R - WIDE, 0, Math.PI * 2, 60).slice(0, 60))
  const open = Math.asin(24 / (R + WIDE))
  kerb(t, arc(R + WIDE, Math.PI + 0.86, Math.PI * 2 - open * 1.9, 26), false)
  kerb(t, arc(R + WIDE, open * 1.9, Math.PI - 0.86, 26), false)
  const wedge = [{ x: 1284, z: Z }, { x: 1297, z: Z + 7.4 }, { x: 1295.6, z: Z }, { x: 1297, z: Z - 7.4 }]
  k.floor('grass', wedge, '#c6d68c', 0.17)
  kerb(t, wedge)
  for (let i = 0; i < 44; i++) {
    const a = (i / 44) * Math.PI * 2
    k.mark(X + Math.cos(a) * R, Z + Math.sin(a) * R, 3, 0.16, '#e9e4da', 0.1, a + HALF)
  }
  for (let x = 1254; x < 1280; x += 9) k.mark(x, Z, 4.5, 0.16, '#e9e4da', 0.1)
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2 + 0.31
    k.put('lamp', X + Math.cos(a) * (R + WIDE + 1.4), Z + Math.sin(a) * (R + WIDE + 1.4), a + Math.PI)
  }

  /* the middle: lawns, palms, and the birds the city is known for */
  k.pond(k.oval(X, Z, 13, 13, 22), 0.05, '#d8cdb8')
  b.on('plaster').add(new THREE.CylinderGeometry(3.6, 4.4, 0.9, 12), '#d8cdb8', place(X, 0.45, Z))
  bird(b, new Here(X - 0.6, Z - 1.4, W - 0.35, 0.8), 1.15, 0)
  bird(b, new Here(X + 1.2, Z + 1.6, W + 0.5, 0.8), 0.92, 1.9)
  for (let i = 0; i < 12; i++) k.put('palm', X + Math.cos(i * 0.5236) * 35, Z + Math.sin(i * 0.5236) * 35, undefined, { s: k.between(0.95, 1.2) })
  for (let i = 0; i < 40; i++) {
    const a = (i / 40) * Math.PI * 2
    k.put('bloom', X + Math.cos(a) * 17.5, Z + Math.sin(a) * 17.5, undefined, { soft: true, tone: ['#f2c230', '#e0506e', '#f6f3ea'][i % 3] })
  }
  b.on('plaster').box(X - 24, 0, Z, 1, 1, 21, '#d8cdb8')
  L.solid({ x: X - 24, z: Z, w: 1.2, d: 21, h: 3 })
  k.sign(['नवी मुंबई', 'NAVI MUMBAI · FLAMINGO CITY'], X - 24.2, 2.7, Z, W, 20, 3.6, '#0f5f58', '#ffe3ea', b, 0.4)
  k.snap(X - 29, Z - 4, W)
  k.snap(X - 29, Z + 5, W)
  for (const [x, z] of [[X + 22, Z - 9], [X - 8, Z + 24]]) k.stay(x, z, k.r() * 6, 'crouch', UNCLE)

  terminal(k)

  /* north: a lake full of the real ones, and a garden to watch them from */
  k.pond(k.oval(1372, -424, 40, 15, 22), 0.03, '')
  flock(k, 46, 1342, 1402, -434, -414, 0.06)
  for (let i = 0; i < 20; i++) k.put('mangrove', 1372 + Math.cos(i * 0.314) * k.between(42, 45), -424 + Math.sin(i * 0.314) * k.between(17, 19), undefined, { s: k.between(0.7, 1), soft: true })
  k.sign(['फ्लेमिंगो तलाव', 'FLAMINGO LAKE'], 1331, 2.6, -404, S, 5, 1.5, '#2f6b45', '#ffffff', t, 0.14)
  garden(k, { x1: 1301, x2: 1329, z1: -446, z2: -402 }, { trees: 6, middle: 'gazebo' })
  for (const r of L.SOUTHWARD) {
    k.floor('asphalt', { x1: r.x - r.half, x2: r.x + r.half, z1: r.z1 + 7, z2: r.x === L.PALM ? Z - 9 : Z - 51 }, '#ffffff', 0.08)
    for (let z = r.z1 + 14; z < r.z2 - 16; z += 7) for (const o of [-0.16, 0.16]) k.mark(r.x + o, z, 0.11, 7, '#e0ae2e', 0.1)
    for (const s of [-1, 1]) {
      kerb(t, [{ x: r.x + s * r.half, z: r.z1 + 9 }, { x: r.x + s * r.half, z: Z - (r.x === L.PALM ? 14 : 56) }], false)
      for (let z = r.z1 + 18; z < Z - 60; z += 27) k.put('lamp', r.x + s * (r.half + 0.9), z, s > 0 ? W : E)
      for (let z = r.z1 + 26; z < Z - 60; z += 13.5) if (Math.abs(((z - r.z1 - 18) % 27)) > 4) k.put('palm', r.x + s * (r.half + 1.6), z, undefined, { s: k.between(0.9, 1.15) })
    }
  }

  /* south: the docks */
  const boxes = ['#b8432f', '#2f6fb0', '#d9a441', '#3f8a63', '#d8d6cf', '#c86a2e']
  k.floor('asphalt', { x1: 1262, x2: 1412, z1: -258, z2: QUAY }, '#e6dfd4', 0.085)
  for (const [x, z] of [[1278, -246], [1300, -246], [1386, -246], [1300, -232], [1322, -232], [1344, -232], [1366, -232], [1278, -232], [1388, -232]]) {
    const high = 2 + Math.floor(k.r() * 2)
    for (let i = 0; i < 2; i++) for (let y = 0; y < high; y++) k.put('crate', x + i * 6.4, z, 0, { y: 0.1 + y * 2.6, soft: true, tone: k.pick(boxes) })
    L.solid({ x: x + 3.2, z, w: 12.8, d: 2.6, h: high * 2.6 })
  }
  for (const [x, hue] of [[1296, '#d8622a'], [1346, '#2f6fb0'], [1392, '#d8622a']] as const) gantry(b, new Here(x, -207.4, S), hue)
  ship(b, new Here(1344, -184, E), '#1f3b57', 6)
  k.sign(['न्हावा शेवा बंदर', 'NHAVA SHEVA PORT'], 1344, 3.4, -258.4, N, 14, 2.2, '#14315a', '#ffffff', b, 0.3)
  b.on('paint').finish(0.5, 0.4)
  for (const x of [1338.6, 1349.4]) b.box(x, 0, -258.2, 0.3, 2.4, 0.3, '#5b5e66')
  k.put('truck', 1330, -242, E, { tone: '#e0932f' })
  k.put('truck', 1356, -221, W, { tone: '#2f7d4f' })
  for (const [x, z] of [[1326, -238], [1372, -223], [1290, -238]]) k.stay(x, z, k.r() * 6, k.pick(['direct', 'stand', 'talk'] as const), k.pick([MAN, LAD]))

  /* a low wall along the water, and the towers that have come up behind */
  for (const [z1, z2] of [[Z1, Z - 11], [Z + 11, Z2]]) k.wall([{ x: X1 + 0.6, z: z1 }, { x: X1 + 0.6, z: z2 }], 0.8, '#cfc4b4')
  k.wall([{ x: X1 + 1, z: Z2 }, { x: X2 - 1, z: Z2 }], 0.8, '#cfc4b4')
  for (let z = -1390; z < -210; z += 7) if (Math.abs(z - Z) > 16 && Math.abs(z - L.AIROLI.z) > 13) k.put('mangrove', shore(z) - k.between(1, 6), z, undefined, { y: -1.1, soft: true, s: k.between(0.8, 1.25) })
  const flats: [number, number, number][] = [[1314, -484, 58], [1346, -500, 74], [1380, -484, 66], [1322, -556, 70], [1362, -552, 88], [1398, -548, 62], [1446, -500, 84], [1446, -552, 72], [1476, -482, 60], [1476, -530, 78], [1506, -470, 78]]
  for (const [i, [x, z, h]] of flats.entries()) highrise(k, x, z, 19, 19, h, i, (i % 3) * 0.3)
  glass(k, 1550, -462, 30, 24, 52, '#cfe0ea', { round: 4, name: 'RUNWAY HOTEL' })
  for (let i = 0; i < 26; i++) k.put(k.pick(['tree', 'rain', 'palm'] as const), k.pick([k.between(1301, 1408), k.between(1434, 1560)]), k.between(-575, -462), undefined, { soft: true, s: k.between(0.9, 1.4) })
}
