import * as THREE from 'three'
import { Blocks } from '../shared/kit'
import { place } from '../shared/models'
import { AUNTY, BATTER, COP, DOG, LAD, MAN, UNCLE, WOMAN } from './crowd'
import { stall } from './juhu'
import * as L from './land'
import { arched, archway, busStop, cottage, hoarding, lean, shed, temple } from './props'
import { kerbside } from './roads'
import { Here, type Site } from './site'
import { flock } from './tracks'

/* The edge of the city that is still mostly water and green: the fishing village at Versova, the mangroves
   and the fort at Madh, the golden pagoda at Gorai, and the salt pans. */

const HALF = Math.PI / 2
const [N, S, E, W] = [-HALF, HALF, 0, Math.PI]
const block = (id: string) => L.BLOCKS.find((q) => q.id === id)!

export function coast(k: Site) {
  versova(k)
  madh(k)
}
export function gorai(k: Site) {
  vipassana(k)
  salt(k)
}

/** Trees in no particular order, wherever nothing else stands. */
export function wild(k: Site, n: number, x1: (z: number) => number, x2: number, z1: number, z2: number, kinds: readonly ('tree' | 'rain' | 'palm' | 'bush' | 'mangrove' | 'mast')[]) {
  for (let i = 0; i < n; i++) {
    const z = k.between(z1, z2)
    const x = k.between(x1(z) + 3, x2)
    if (L.blocked(x, z, 1.6) || k.ways.some((w) => Math.hypot(w.x - x, w.z - z) < w.r)) continue
    k.put(k.pick(kinds), x, z, undefined, { s: k.between(0.8, 1.2) })
  }
}

/* ---------- Versova ---------- */

/** A fishing boat big enough to stay out for a week, flags and all. */
export function trawler(k: Site, at: Here, hue: string) {
  const { b, t } = k
  at.add(b.on('paint').finish(0.55), new THREE.BoxGeometry(14, 2.2, 4, 7, 1, 2), hue, 0, 0, 0.7, 0, 0, 0, 1, 1, 1, (v) => {
    const f = v.x / 7
    v.z *= f > 0 ? 1 - f * f * 0.96 : 1 - f * f * 0.22
    v.z *= v.y < 0 ? 0.62 : 1
    v.y += f * f * (f > 0 ? 1.5 : 0.5)
  })
  at.box(b, 0, 0, 1.55, 11, 0.12, 3.2, '#8a6a4a').box(b, -3.4, 0, 1.6, 3.4, 2.3, 2.5, '#f4efe2').box(b, -3.4, 0, 3.9, 3.9, 0.16, 3, hue).box(b.finish(0.15, 0.2, 0.3), -1.66, 0, 2.8, 0.06, 0.8, 2, '#26343c')
  t.on('paint').finish(0.8)
  for (const f of [-1, 4.4]) at.box(t, f, 0, 1.6, 0.14, 6.6, 0.14, '#6a4e36')
  const [p, q] = [at.at(-1, 0), at.at(4.4, 0)]
  k.wire(p.x, at.y + 8, p.z, q.x, at.y + 8, q.z, 0.3)
  for (let i = 0; i < 5; i++) at.box(t, -0.3 + i * 1.1, 0, 7.4 - Math.sin((i / 4) * Math.PI) * 0.25, 0.5, 0.6, 0.03, ['#f07818', '#ffffff', '#3f9a58', '#e8432f', '#f1b21c'][i])
}

function versova(k: Site) {
  const { b, t } = k
  const q = block('versova')
  k.floor('sand', L.outline(q, -1.6, 4), '#d6c09a', 0.125)
  k.floor('paving', { x1: -84, x2: -40, z1: -997, z2: -987 }, '#c2ad92', 0.14)
  // the village, painted fresh every year before the coconut festival
  const tones = ['#e9c46a', '#5fb0c4', '#e07a5f', '#8fc48a', '#d98ab0', '#f4f1de', '#7f9fd8', '#f0a24a']
  for (const [i, x] of [-46.4, -58.4, -70.4].entries())
    for (let z = -1050; z < -932; z += 10.6) if (Math.abs(z + 992) > 9) cottage(k, new Here(x, z, i === 1 ? W : E), 6.4, 7.8, 1 + Math.floor(k.r() * 2.3), k.pick(tones))
  archway(k, new Here(-41.4, -992, E), 9, 5.6, ['वेसावा कोळीवाडा', 'VERSOVA FISHING VILLAGE'], '#e9c46a', '#2b6fa0')
  k.ways.push({ x: -36.5, z: -992, r: 7 })
  temple(k, new Here(-78, -1010, N), 0.5, '#fff4e0', '#2b8fc0')
  // the catch, hung up to dry
  for (let i = 0; i < 9; i++) {
    const at = new Here(-88, -1048 + i * 5.2, 0)
    if (Math.abs(at.z + 992) < 7) continue
    for (const f of [-4, 4]) at.box(t.on('paint').finish(0.85), f, 0, 0, 0.12, 2.6, 0.12, '#a5783f')
    at.box(t, 0, 0, 2.5, 8.2, 0.1, 0.1, '#a5783f').box(t, 0, 0, 1.4, 8.2, 0.1, 0.1, '#a5783f')
    for (const y of [1.9, 0.8]) at.box(t.finish(0.5, 0.3), 0, 0, y, 7.8, 0.6, 0.07, y > 1 ? '#c9c4b8' : '#b8b3aa')
  }
  // boats pulled up on the sand, and nets that need mending
  for (let i = 0; i < 13; i++) {
    const z = -1054 + i * 10
    if (Math.abs(z + 978) < 8) continue
    k.put('boat', L.west(z) + 6.5 + (i % 3) * 1.4, z, W + k.between(-0.3, 0.3), { tone: k.pick(['#2b6c9e', '#d8432f', '#3f9a58', '#e0a12d', '#e9e4da']) })
    if (i % 3 === 0) b.on('paint').finish(0.95).add(new THREE.SphereGeometry(1, 9, 4, 0, 6.3, 0, 1.6), k.pick(['#2f8f8a', '#3f7fb0', '#c98a4a']), place(L.west(z) + 14.6, 0.1, z + 4, 0, i, 0, 1.9, 0.7, 1.3))
    if (i % 3 === 1) for (let j = 0; j < 3; j++) k.stay(L.west(z) + 14 + Math.cos(j * 2.1), z + 4 + Math.sin(j * 2.1), j * 2.1 + Math.PI, 'crouch', k.pick([MAN, UNCLE, AUNTY, WOMAN]))
  }
  // the auction, under one big roof, over by eight in the morning and still going at noon
  shed(k, new Here(-86, -958, E), 13, 26, 5.4, '#7fb0c4', ['मासळी बाजार', 'FISH MARKET'])
  for (let i = 0; i < 6; i++) k.stay(-77, -968 + i * 4, E, i % 2 ? 'serve' : 'sit', k.pick([AUNTY, WOMAN]))
  for (let i = 0; i < 5; i++) k.stay(-75, -967 + i * 4, W, k.pick(['stand', 'talk', 'call'] as const))
  k.put('drums', -77, -974, 0, { tone: '#2b6fd0' })
  // out along the jetty to the trawlers
  const pier = new Here(L.west(-978), -978, W)
  for (let f = -5; f < 44; f += 7) pier.box(b.on('plaster'), f, 0, -0.05, 7.05, 0.4, 5, '#a9a198')
  for (let f = 2; f < 44; f += 8) for (const l of [-2, 2]) pier.box(b, f, l, -4, 0.6, 4.2, 0.6, '#8a8178')
  for (const [f, l, hue] of [[14, -6.2, '#2b6c9e'], [32, -6.4, '#c23a2c'], [22, 6.4, '#2f8f6a'], [40, 6.6, '#e0a12d']] as const) trawler(k, new Here(pier.at(f, l).x, pier.at(f, l).z, W, -1.75), hue)
  for (let i = 0; i < 6; i++) k.stay(pier.at(4 + i * 6, (i % 2) * 2 - 1).x, pier.at(4 + i * 6, (i % 2) * 2 - 1).z, k.r() * 6, k.pick(['stand', 'talk', 'crouch', 'call'] as const), k.pick([MAN, UNCLE, LAD]), 0, 0.25)
  k.stay(-60, -990, W, 'stand', DOG)
  k.stay(-80, -1030, S, 'bat', BATTER)
  k.stay(-80, -1020, N, 'bowl', LAD)
  k.mill({ x1: -82, x2: -44, z1: -996, z2: -988 }, 12)
  wild(k, 46, L.west, -40, -1056, -928, ['palm', 'palm', 'palm', 'tree'])
  busStop(k, new Here(-37.8, -1012, E), 'VERSOVA VILLAGE · 221')
  kerbside(k, q, { trees: ['palm', 'tree'], each: 10, carts: 15, park: ['scooter', 'auto', 'truck'], wires: true })
}

/* ---------- Madh ---------- */

/** Mostly mangroves, with a way to walk through them, and a fort at the water. */
function madh(k: Site) {
  const { b, t } = k
  const q = block('madh')
  k.floor('grass', L.outline(q, -1.6, 4), '#b3c078', 0.125)
  // the creek
  const [x, z] = [-72, -1158]
  k.floor('sand', k.oval(x, z, 29, 31, 22), '#7a6751', 0.14)
  const bank = k.oval(x, z, 25, 27, 22)
  k.stock.water.push({ p: bank, y: 0.16 })
  bank.forEach((p, i) => {
    const c = bank[(i + 1) % bank.length]
    const at = new Here((p.x + c.x) / 2, (p.z + c.z) / 2, Math.atan2(c.z - p.z, c.x - p.x))
    if (Math.abs(at.z - z) > 5) at.block(0, 0, Math.hypot(c.x - p.x, c.z - p.z), 0.6, 0.6)
    k.put('mangrove', at.x + (at.x - x) * 0.05, at.z + (at.z - z) * 0.05, undefined, { s: k.between(0.9, 1.3), y: 0.1, soft: true })
    if (i % 2) k.put('mangrove', at.x - (at.x - x) * 0.16, at.z - (at.z - z) * 0.16, undefined, { s: k.between(0.7, 1), y: 0.02, soft: true })
  })
  // boards laid across it, just above the water
  for (let f = -30; f < 31; f += 2) b.on('paint').finish(0.85).box(x + f, 0.05, z, 1.9, 0.15, 3.4, f % 4 ? '#8a6a4a' : '#7d5f42')
  for (const s of [-1.75, 1.75]) {
    t.on('paint').finish(0.8).box(x, 1.05, z + s, 58, 0.09, 0.09, '#6a4e36')
    for (let f = -28; f <= 28; f += 4) t.box(x + f, 0, z + s, 0.12, 1.1, 0.12, '#6a4e36')
    L.solid({ x, z: z + s, w: 58, d: 0.2, h: 1.1 })
  }
  k.sign(['कांदळवन उद्यान', 'MANGROVE PARK'], -40.4, 3, z + 5, E, 4.6, 1.3, '#2f6b4f', '#ffffff', b, 0.14)
  for (const s of [3, 7]) b.on('paint').finish(0.7).box(-40.5, 0, z + s, 0.16, 3.6, 0.16, '#6a4e36')
  k.ways.push({ x: -36.5, z, r: 5 })
  for (let i = 0; i < 7; i++) k.stay(x + k.between(-22, 24), z + k.pick([-1, 1]), k.pick([N, S]), k.pick(['photo', 'stand', 'photo', 'text'] as const))
  flock(k, 14, x - 14, x + 14, z + 7, z + 20, 0.08)

  // the fort
  const [fx, fz, w, d] = [-88, -1096, 30, 34]
  const [stone, light] = ['#857562', '#a8977e']
  for (const [u, v, a, long] of [[0, d / 2, 0, w], [0, -d / 2, 0, w], [w / 2, 0, HALF, d], [-w / 2, 0, HALF, d]] as const) {
    const at = new Here(fx + u, fz + v, a)
    const gate = u > 0
    for (const s of gate ? [-1, 1] : [0]) {
      const [l, m] = gate ? [(long - 5) / 2, s * (long + 5) * 0.25] : [long, 0]
      at.box(b.on('plaster'), m, 0, 0, l, 5.4, 1.6, stone).block(m, 0, l, 1.6, 5)
      for (let f = -l / 2 + 1; f < l / 2; f += 2) at.box(t.on('plaster'), m + f, 0, 5.4, 1.1, 0.9, 1.5, light)
    }
  }
  for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
    b.on('plaster').add(new THREE.CylinderGeometry(3.4, 4, 7, 12), stone, place(fx + (u * w) / 2, 3.5, fz + (v * d) / 2)).add(new THREE.CylinderGeometry(3.7, 3.7, 0.6, 12), light, place(fx + (u * w) / 2, 7.1, fz + (v * d) / 2))
    L.post(fx + (u * w) / 2, fz + (v * d) / 2, 4)
  }
  const door = new Here(fx + w / 2, fz, E)
  door.box(b.on('plaster'), 0, 0, 5, 2.2, 2, 6.4, light)
  arched(door, b.on('paint').finish(0.9), 1.16, 0, 0, 4.6, 5, '#2a1c14', true)
  k.sign(['मढ किल्ला', 'MADH FORT'], door.at(1.2, 0).x, 6, fz, E, 4.4, 1, '#5a3a25', '#ffe9c0', b)
  b.on('paint').finish(0.7).box(fx - 6, 0, fz, 0.14, 13, 0.14, '#7a6a4a').add(new THREE.ConeGeometry(1.1, 3.2, 3), '#f07818', place(fx - 4.6, 12.2, fz, 0, 0, -HALF, 1, 1, 0.08))
  for (const [u, v] of [[-7, -9], [8, 9], [-9, 10]]) k.put('rain', fx + u, fz + v, undefined, { s: 0.85 })
  k.snap(fx + 25, fz, W)
  k.mill({ x1: fx - 10, x2: fx + 10, z1: fz - 10, z2: fz + 10 }, 4, ['photo', 'stand', 'pose'])
  k.ways.push({ x: fx + 26, z: fz, r: 8 })
  wild(k, 90, L.west, -41, -1196, -1064, ['tree', 'palm', 'rain', 'bush', 'tree'])
  kerbside(k, q, { trees: ['tree', 'rain', 'palm'], each: 8, carts: 26, park: ['auto', 'bike'], wires: true })
}

/* ---------- Gorai ---------- */

/** One bell-shaped golden tower, `s` times the big one. */
function pagoda(k: Site, x: number, z: number, s: number) {
  const { b } = k
  const line = [[24, 0], [24, 2.2], [22.4, 2.3], [22.4, 5], [20.6, 5.1], [20.6, 7.6], [19, 7.7], [18.4, 10], [17, 14], [15, 18.4], [12.2, 22.4], [9.6, 25.4], [8.2, 27], [8.6, 27.6], [7.2, 28.2], [7.5, 29], [6.2, 29.6], [6.5, 30.4], [5.2, 31], [5.4, 31.8], [4.3, 32.4], [4.1, 34], [3.1, 36.6], [2, 39], [1.2, 41], [1.5, 41.6], [0.7, 43.2], [0.15, 46]]
  b.on('paint').finish(0.34, 0.55, 0.16).add(new THREE.LatheGeometry(line.map(([r, y]) => new THREE.Vector2(r, y)), s > 0.5 ? 36 : 16), '#e3ab2c', place(x, 0.1, z, 0, 0, 0, s, s, s))
  if (s > 0.5) {
    // a crown of little ones round each terrace
    for (const [r, y, n] of [[21.4, 5.1, 16], [23.2, 2.3, 24]]) for (let i = 0; i < n; i++) b.add(new THREE.ConeGeometry(0.62, 3.2, 7), '#f0c04a', place(x + Math.cos((i / n) * 6.283) * r, y + 1.7, z + Math.sin((i / n) * 6.283) * r))
    b.finish(0.6)
    for (let i = 0; i < 20; i++) arched(new Here(x, z, (i / 20) * 6.283), b.finish(0.5, 0.1, 0.5), 24.06, 0, 0.1, 3, 1.9, i % 2 ? '#a8401f' : '#fff0c0')
  }
  L.post(x, z, 24 * s)
}

function vipassana(k: Site) {
  const { b, t } = k
  const q = block('gorai')
  k.floor('grass', L.outline(q, -1.6, 4), '#bcd086', 0.125)
  const [x, z] = [-75, -1272]
  k.floor('paving', k.oval(x, z, 32, 32, 36), '#e6d9bd', 0.14)
  k.floor('paving', { x1: x + 28, x2: -40, z1: z - 5, z2: z + 5 }, '#e6d9bd', 0.145)
  pagoda(k, x, z, 1)
  pagoda(k, -56, -1322, 0.26)
  pagoda(k, -56, -1222, 0.26)
  const door = new Here(x + 23.4, z, E)
  door.box(b.on('plaster'), 1, 0, 0, 4, 6.4, 8, '#f6ecd2').box(b.on('paint').finish(0.35, 0.5, 0.15), 1, 0, 6.4, 4.8, 0.7, 9, '#e3ab2c')
  door.add(b, new THREE.ConeGeometry(3, 5, 4), '#e3ab2c', 1, 0, 9.4, 0, Math.PI / 4)
  arched(door, b.on('paint').finish(0.9, 0, 0.3), 3.06, 0, 0, 4, 5.4, '#5a2a14', true)
  // the gate on the road, with three roofs one over the other
  const gate = new Here(-41, z, E)
  for (const l of [-5.4, 5.4]) gate.box(b.on('plaster'), 0, l, 0, 1.4, 6.6, 1.4, '#c43b2f').block(0, l, 1.4, 1.4, 6)
  for (const [y, w, d] of [[6.6, 14.6, 4.2], [8.3, 10.4, 3.2], [9.9, 6, 2.2]]) gate.add(b.on('paint').finish(0.4, 0.4, 0.1), new THREE.BoxGeometry(d, 0.9, w, 1, 1, 4), '#e3ab2c', 0, 0, y + 0.4, 0, 0, 0, 1, 1, 1, (v) => void (v.y += (Math.abs(v.z) / (w / 2)) ** 3 * 0.9))
  k.sign(['ग्लोबल विपश्यना पॅगोडा', 'GLOBAL VIPASSANA PAGODA'], -40.2, 5.7, z, E, 9.4, 1.3, '#8a1f14', '#ffe9a0', b, 0.3)
  k.ways.push({ x: -36.5, z, r: 9 })
  // the white Buddha under his canopy
  const him = new Here(-50, -1246, E)
  him.box(b.on('plaster'), 0, 0, 0, 5, 1.5, 6, '#c9b48a').block(0, 0, 5, 6, 4)
  figure(him, b.on('paint').finish(0.45), 1.5, '#f8f6f0', 1.5)
  for (const [f, l] of [[-2, -2.7], [-2, 2.7], [2, -2.7], [2, 2.7]]) him.box(b.finish(0.4, 0.4), f, l, 1.5, 0.25, 6, 0.25, '#e3ab2c')
  him.add(b, new THREE.ConeGeometry(4.6, 2.6, 4), '#e3ab2c', 0, 0, 8.7, 0, Math.PI / 4)
  // a lotus pond, and rows of the trees that point at the sky
  k.pond(k.oval(-50, -1302, 7, 11, 18), 0.02, '#e0d2b2')
  for (let i = 0; i < 14; i++) t.on('paint').finish(0.7).add(new THREE.CircleGeometry(0.6, 8).rotateX(-HALF), '#4f8a45', place(-50 + k.between(-5, 5), 0.18, -1302 + k.between(-8, 8))).add(new THREE.ConeGeometry(0.26, 0.4, 6).rotateX(Math.PI), '#f2a0bd', place(-50 + k.between(-5, 5), 0.4, -1302 + k.between(-8, 8)))
  for (let i = 0; i < 32; i++) {
    const a = (i / 32) * 6.283
    if (Math.abs(Math.sin(a)) < 0.2 && Math.cos(a) > 0) continue
    const [u, v] = [x + Math.cos(a) * 34, z + Math.sin(a) * 34]
    if (u > L.west(v) + 3) k.put('mast', u, v)
  }
  for (const s of [-1, 1]) for (let u = -46; u < -42; u += 3.4) k.put('bloom', u, z + s * 6.4, undefined, { tone: '#ffc93c', s: 1.3 })
  for (let i = 0; i < 9; i++) k.stay(k.between(-50, -44), z + k.between(-4, 4), k.pick([E, W]) + k.between(-0.4, 0.4), k.pick(['photo', 'stand', 'pose', 'talk'] as const))
  k.snap(-45, z + 3, W)
  wild(k, 90, L.west, -41, -1336, -1204, ['tree', 'rain', 'palm', 'bush', 'tree'])
  kerbside(k, q, { trees: ['mast', 'rain'], each: 9, carts: 20, park: ['bus', 'auto', 'car'], wires: false })
}

/** Somebody sitting cross-legged with their eyes shut, `s` times life size, facing forward. */
export function figure(at: Here, b: Blocks, y: number, color: string, s: number) {
  const part = (g: THREE.BufferGeometry, f: number, l: number, h: number, rx = 0, rz = 0, sx = 1, sy = 1, sz = 1) => at.add(b, g, color, f * s, l * s, y + h * s, rx, 0, rz, sx * s, sy * s, sz * s)
  const ball = () => new THREE.SphereGeometry(1, 12, 9)
  part(ball(), 0.12, 0, 0.3, 0, 0, 0.72, 0.32, 1.15)
  for (const l of [-0.62, 0.62]) part(ball(), 0.3, l, 0.32, 0, 0, 0.55, 0.26, 0.42)
  part(new THREE.CylinderGeometry(0.52, 0.42, 1.25, 12), -0.12, 0, 1.12, 0, 0, 0.72, 1, 1)
  part(ball(), -0.12, 0, 1.72, 0, 0, 0.42, 0.26, 0.6)
  for (const l of [-1, 1]) part(new THREE.CylinderGeometry(0.13, 0.16, 1, 8), 0.02, l * 0.58, 1.2, l * -0.12, -0.12).add(b, new THREE.CylinderGeometry(0.11, 0.13, 0.8, 8), color, 0.38 * s, l * 0.3 * s, y + 0.62 * s, l * 1.1, 0, -0.5, s, s, s)
  part(ball(), -0.04, 0, 2.26, 0, 0, 0.3, 0.38, 0.29)
  part(ball(), -0.1, 0, 2.62, 0, 0, 0.17, 0.17, 0.17)
}

/* ---------- the salt pans ---------- */

/** Sea water let in by the tide, shut in with mud, and left to the sun. */
function salt(k: Site) {
  const { b, t } = k
  const q = block('salt-pans')
  k.floor('sand', L.outline(q, -1.6, 4), '#86705a', 0.12)
  const skins: [string, number][] = [['#7f9fa6', 0.1], ['#9fb5b4', 0.12], ['#b7a59c', 0.2], ['#eceeea', 0.85], ['#c9a7a4', 0.14], ['#dfe3e0', 0.7], ['#8aa7a0', 0.1]]
  for (let j = 0; j < 9; j++)
    for (let i = 0; i < 5; i++) {
      const [z, w] = [-1476 + j * 15.4, 10.2]
      const x = -93 + i * 11.6 + (i > 2 ? 3.4 : 0)
      if (x - w / 2 < L.west(z) + 3 || x > -46) continue
      const [skin, rough] = skins[(i * 3 + j * 5 + Math.floor(k.r() * 2)) % 7]
      b.on('paint').finish(rough, 0.05).floor([{ x: x - w / 2, z: z + 6.4 }, { x: x + w / 2, z: z + 6.4 }, { x: x + w / 2, z: z - 6.4 }, { x: x - w / 2, z: z - 6.4 }], 0.13, skin)
      // what the sun has left, scraped into heaps along the bank
      if (rough > 0.5) for (let h = 0; h < 4; h++) b.on('plaster').add(new THREE.ConeGeometry(1.15, 1.3, 9), '#f8f8f4', place(x - 3.6 + h * 2.4, 0.75, z + 5.2))
      if (rough > 0.5 && k.r() < 0.8) k.stay(x + k.between(-3, 3), z + k.between(-4, 3), k.r() * 6, 'push', k.pick([MAN, UNCLE, WOMAN]))
      b.on('sand').box(x, 0.05, z + 7.7, 11.8, 0.4, 1.5, '#a08a6c')
    }
  // the big heaps by the track, and the truck that takes them away
  for (let i = 0; i < 7; i++) b.on('plaster').add(new THREE.ConeGeometry(2.7, 3, 11), '#fbfbf8', place(-61.6, 1.6, -1470 + i * 7.4)), L.post(-61.6, -1470 + i * 7.4, 2.2)
  k.put('truck', -56.4, -1440, S, { tone: '#e0932f' })
  for (let i = 0; i < 3; i++) k.stay(-59.4, -1444 + i * 2.6, k.r() * 6, k.pick(['push', 'stand', 'talk'] as const), MAN)
  lean(k, new Here(-46, -1404, W), 6, 9, 3.2, '#2f6fb0')
  // a wind pump that lifts the brine from one level to the next
  for (const [x, z] of [[-58, -1392], [-60, -1356]]) {
    for (let i = 0; i < 3; i++) b.on('paint').finish(0.6, 0.4).add(new THREE.CylinderGeometry(0.07, 0.1, 9.4, 5), '#8d9096', place(x + Math.cos(i * 2.1) * 0.75, 4.6, z + Math.sin(i * 2.1) * 0.75, -Math.sin(i * 2.1) * 0.16, 0, Math.cos(i * 2.1) * 0.16))
    const fan = new Blocks()
    for (let i = 0; i < 8; i++) fan.finish(0.5, 0.4).add(new THREE.BoxGeometry(0.05, 1.5, 0.55), '#dfe3e6', place(0, Math.cos(i * 0.785) * 1, Math.sin(i * 0.785) * 1, i * 0.785 + 0.001, 0.3))
    k.stock.turning.push({ b: fan, x: x + 0.7, y: 9.4, z, a: 0, rate: 14 })
    L.post(x, z, 1.2)
  }
  flock(k, 40, -92, -66, -1478, -1350, 0.14)
  k.sign(['मिठागर', 'BORIVALI SALT PANS'], -40.4, 2.8, -1410, E, 4.6, 1.3, '#4a6a78', '#ffffff', t, 0.12)
  for (const s of [-1.6, 1.6]) t.on('paint').finish(0.7).box(-40.5, 0, -1410 + s, 0.14, 3.4, 0.14, '#6a4e36')
  for (let z = -1480; z < -1346; z += 7) k.put(k.pick(['palm', 'bush', 'tree'] as const), -41.5 + k.between(-0.8, 0.8), z, undefined, { s: k.between(0.8, 1.1) })
  kerbside(k, q, { trees: ['palm', 'tree'], each: 9, carts: 30, park: ['truck', 'bike'], wires: true })
}
