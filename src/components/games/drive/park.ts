import * as THREE from 'three'
import type { Blocks } from '../shared/kit'
import { place } from '../shared/models'
import { swan } from './bandra'
import { COP, GIRL, LAD, MAN, STUDENT, UNCLE } from './crowd'
import { figure } from './coast'
import { stall } from './juhu'
import * as L from './land'
import { arched, archway, busStop } from './props'
import { metre, toyTrain } from './rides'
import { even } from './roads'
import { Here, type Site } from './site'

/* Sanjay Gandhi National Park: real hills in the middle of a city of twenty million. The ground is cut along
   the same lines `hill` measures, so wheels and feet stay on it. Trees are kept simple and there are a lot of them. */

const HALF = Math.PI / 2
const [N, S, E, W] = [-HALF, HALF, 0, Math.PI]
const { hill } = L

/** The hills, forty metres at a time. */
export function hills(k: Site) {
  const { b } = k
  const { x: X, z: Z, nx, nz, step } = L.GRID
  const many = 8
  for (let j0 = 0; j0 < nz - 1; j0 += many)
    for (let i0 = 0; i0 < nx - 1; i0 += many) {
      const [pos, nor, uv, idx]: number[][] = [[], [], [], []]
      const seen = new Map<string, number>()
      const node = (i: number, j: number) => {
        const id = `${i},${j}`
        const had = seen.get(id)
        if (had !== undefined) return had
        const [x, z] = [Math.max(222, X + i * step), Math.min(-924, Z + j * step)]
        const n = pos.length / 3
        pos.push(x, hill(x, z), z)
        const [dx, dz] = [hill(x - 4, z) - hill(x + 4, z), hill(x, z - 4) - hill(x, z + 4)]
        const l = Math.hypot(dx, 8, dz)
        nor.push(dx / l, 8 / l, dz / l)
        uv.push(x, z)
        seen.set(id, n)
        return n
      }
      for (let j = j0; j < Math.min(nz - 1, j0 + many); j++)
        for (let i = i0; i < Math.min(nx - 1, i0 + many); i++) {
          const [x, z] = [X + i * step, Z + j * step]
          if (z >= -924 || x + step <= 222) continue
          // Film City, the railway on both sides, and Kashimira are not part of it
          if (x + step <= 350 && z >= -985) continue
          if (x >= 355 && x + step <= 420 && z >= L.PORTAL) continue
          if (x + step <= 300 && z + step <= -1605) continue
          if (x >= 690 && z + step <= L.TUNNELS.s && z >= L.TUNNELS.n) continue
          if (x >= 725 || (x >= 690 && z + step <= -1452)) continue
          const [p, q, r, s] = [node(i, j), node(i + 1, j), node(i + 1, j + 1), node(i, j + 1)]
          idx.push(p, r, q, p, s, r)
        }
      if (!idx.length) continue
      const g = new THREE.BufferGeometry()
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
      g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3))
      g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
      g.setIndex(idx)
      b.on('grass').add(g, (v) => {
        const steep = Math.hypot(hill(v.x + 3, v.z) - hill(v.x - 3, v.z), hill(v.x, v.z + 3) - hill(v.x, v.z - 3)) / 6
        const wild = Math.sin(v.x * 0.06) * Math.sin(v.z * 0.05 + 1) + Math.sin(v.x * 0.021 - v.z * 0.027)
        return `hsl(${Math.round(76 + wild * 9 - steep * 16)}, ${Math.round(36 - steep * 12)}%, ${Math.round(64 + wild * 5 - steep * 7)}%)`
      })
    }
}

/** Whether something else has first call on this spot. */
function kept(x: number, z: number, near = 8.5) {
  if (x < 229 || z > -932 || [-5, 5].some((o) => !L.inPark(x + o, z) || !L.inPark(x, z + o))) return true
  // the mouths of the railway tunnels on Thane's side
  if (x > 684 && z < L.TUNNELS.s + 7 && z > L.TUNNELS.n - 7) return true
  if (x < 356 && z > -992) return true
  if (x > 350 && x < 426 && z > L.PORTAL - 8) return true
  if (x < 266 && Math.abs(z + 1180) < 22) return true
  // the toy train and its hill, the deer, and the cliff with the caves
  if (Math.abs(Math.hypot((x - 256) / 22, (z + 1118) / 40) - 1) < 0.16 || Math.hypot(x - 262, z + 1118) < 8) return true
  if (Math.hypot(x - 252, z + 1262) < 20 || (x > 556 && x < 590 && Math.abs(z + 1212) < 30)) return true
  if (L.LAKES.some((l) => L.shoreOf(l, x, z) < 1.16)) return true
  if (L.CLEARINGS.some((c) => Math.hypot(x - c.x, z - c.z) < c.r + 1.5)) return true
  return L.trail(x, z, near).d < near
}

/** A tree is a trunk and one lump of leaves. Up close it gets real leaves as well. */
export function forest(k: Site) {
  const { b } = k
  const tree = (x: number, z: number, near: boolean) => {
    const y = hill(x, z)
    const s = k.between(0.75, 1.35)
    const [hue, light] = [Math.round(k.between(76, 108)), k.between(33, 43)]
    const tip = 3.3 * s
    b.on('plaster').add(new THREE.CylinderGeometry(0.16 * s, 0.26 * s, tip, 4, 1, true), '#6b5847', place(x, y + tip / 2 - 0.3, z))
    const g = new THREE.IcosahedronGeometry(1, 0)
    const [n, uv, p] = [g.getAttribute('normal'), g.getAttribute('uv'), g.getAttribute('position')]
    const turn = k.r() * 6
    for (let i = 0; i < p.count; i++) {
      // round in the light, whatever its corners say
      n.setXYZ(i, p.getX(i), p.getY(i) * 0.7 + 0.35, p.getZ(i))
      uv.setXY(i, (p.getX(i) + p.getY(i)) * 5 + x, (p.getZ(i) - p.getY(i)) * 5 + z)
    }
    const h = y + tip + 1.1 * s
    b.on('canopy').add(g, (v) => `hsl(${hue}, 36%, ${Math.round(light + 26 * Math.min(1, Math.max(0, (v.y - h) / (3.4 * s) + 0.5)))}%)`, place(x, h, z, 0, turn, 0, 4.1 * s, 2.9 * s, 4.1 * s))
    if (!near) return
    k.put('jungle', x, z, turn, { y: h, s, soft: true })
    L.post(x, z, 0.3)
  }
  for (let z = -1736; z < -930; z += 11)
    for (let x = 230; x < 722; x += 11) {
      const [u, v] = [x + k.between(-4, 4), z + k.between(-4, 4)]
      // nobody gets close to the middle of the northern range
      const deep = z < -1490 && z > -1690 && x > 330 && x < 640
      if (deep && k.r() < 0.5) continue
      if (!kept(u, v)) tree(u, v, !deep)
    }
  // thicker along the road, where it is seen from
  for (const p of even(L.FOREST_ROAD, 15, true)) {
    const a = k.r() * 6.3
    const [u, v] = [p.x + Math.cos(a) * k.between(9, 13), p.z + Math.sin(a) * k.between(9, 13)]
    if (!kept(u, v, 8)) k.put(k.pick(['tree', 'rain', 'tree', 'palm'] as const), u, v, undefined, { y: hill(u, v), s: k.between(0.9, 1.25) })
    const q = [p.x + Math.cos(a + 2) * k.between(6.6, 10), p.z + Math.sin(a + 2) * k.between(6.6, 10)]
    if (L.trail(q[0], q[1], 7).d > 6.2) k.put('bush', q[0], q[1], undefined, { y: hill(q[0], q[1]) - 0.1, s: k.between(1, 1.8), soft: true, tone: k.pick(['#ffffff', '#e4efc0', '#cfe6b8']) })
  }
}

/** What people come for: the road, the gate, the lakes, the train, the caves and the animals. */
export function park(k: Site) {
  roads(k)
  gate(k)
  lakes(k)
  train(k)
  animals(k)
  caves(k)
  lookouts(k)
}

function roads(k: Site) {
  const { b, s } = k
  for (const [n, road] of L.PARK_ROADS.entries()) {
    const p = even(road, 2.6, !n)
    const out = (i: number) => {
      const [u, v] = n ? [p[Math.max(0, i - 1)], p[Math.min(p.length - 1, i + 1)]] : [p[(i + p.length - 1) % p.length], p[(i + 1) % p.length]]
      const l = Math.hypot(v.x - u.x, v.z - u.z) || 1
      return [-(v.z - u.z) / l, (v.x - u.x) / l]
    }
    const spot = (i: number, o: number, up: number) => {
      const [c, d] = out(i)
      const [x, z] = [p[i].x + c * o, p[i].z + d * o]
      return [x, hill(x, z) + up, z]
    }
    for (let i = 0; i < (n ? p.length - 1 : p.length); i++) {
      const j = (i + 1) % p.length
      const cut = [-5, -2.5, 0, 2.5, 5]
      b.on('asphalt')
      for (let c = 0; c < 4; c++) b.quad([spot(i, cut[c], 0.13), spot(j, cut[c], 0.13), spot(j, cut[c + 1], 0.13), spot(i, cut[c + 1], 0.13)], '#e2ddd2')
      if (i % 3 === 0) b.on('paint').finish(0.8).quad([spot(i, -0.08, 0.17), spot(j, -0.08, 0.17), spot(j, 0.08, 0.17), spot(i, 0.08, 0.17)], '#efe6d2')
      if (i % 6 === 0)
        for (const o of [-5.5, 5.5]) {
          const [x, y, z] = spot(i, o, 0)
          if (L.CLEARINGS.some((q) => q.cab && Math.hypot(x - q.x, z - q.z) < q.r) || (x < 266 && Math.abs(z + 1180) < 18)) continue
          s.on('paint').finish(0.8).box(x, y - 0.2, z, 0.2, 0.9, 0.2, '#f4f1ea').box(x, y + 0.5, z, 0.22, 0.14, 0.22, '#d8321f')
        }
    }
  }
  // level ground to stop on
  for (const c of L.CLEARINGS) if (c.cab) b.on('sand').floor(k.oval(c.x, c.z, c.r - 0.4, c.r - 0.4, 22), c.y + 0.1, '#c9a877')
  // signs along the way
  for (const [x, z, a, l1, l2] of [[303, -1106, -2.1, 'वन्यजीव मार्ग', 'LEOPARDS CROSS, GO SLOW'], [536, -1080, 2.2, 'कान्हेरी लेणी २ किमी', 'KANHERI CAVES'], [296, -1290, 1.4, 'हॉर्न वाजवू नका', 'NO HORNS PLEASE']] as const) {
    const at = new Here(x, z, a, hill(x, z))
    at.box(b.on('paint').finish(0.8), 0, 0, 0, 0.14, 2.6, 0.14, '#5a4030')
    k.sign([l1, l2], at.at(0.1, 0).x, at.y + 2.7, at.at(0.1, 0).z, a, 3.8, 1.3, '#1f5a3a', '#fff4dc', b, 0.1)
  }
}

/** The gate on the highway, the wall either side of it, and everybody arriving. */
function gate(k: Site) {
  const { b, t } = k
  for (const [z1, z2] of [[-1198, -1604], [-990, -1162]]) {
    const n = Math.ceil(Math.abs(z2 - z1) / 54)
    for (let i = 0; i < n; i++) {
      const [u, v] = [z1 + ((z2 - z1) * i) / n, z1 + ((z2 - z1) * (i + 1)) / n]
      // the painted side looks at the road
      k.wall([{ x: 223, z: Math.min(u, v) }, { x: 223, z: Math.max(u, v) }], 2, '#b9a386', 'warli')
    }
  }
  // the edge along JVLR and Powai, with a small gate for the back road
  k.wall([{ x: 426, z: -927 }, { x: 472, z: -927 }], 1.9, '#b9a386')
  for (let x = 488; x < 700; x += 53) k.wall([{ x, z: -935.2 }, { x: x + 53, z: -935.2 }], 1.9, '#b9a386')
  // a low one over Ghodbunder Road, and the one behind Kashimira
  for (let x = 299; x < 690; x += 49) k.wall([{ x, z: L.GHOD + 19.2 }, { x: x + 49, z: L.GHOD + 19.2 }], 0.8, '#8f8578')
  for (const [u, v] of [[223, 260], [260, 298]]) k.wall([{ x: u, z: -1605.2 }, { x: v, z: -1605.2 }], 1.9, '#b9a386')
  for (const z of [-1605, -1650, -1695]) k.wall([{ x: 298.4, z }, { x: 298.4, z: z - 45 }], 1.9, '#b9a386')
  archway(k, new Here(480, -934, S), 11.6, 5.2, ['राष्ट्रीय उद्यान, पवई द्वार', 'NATIONAL PARK, POWAI GATE'], '#b9a386', '#3f6b45')

  const z = -1180
  archway(k, new Here(226.5, z, W), 13, 7.4, ['संजय गांधी राष्ट्रीय उद्यान', 'SANJAY GANDHI NATIONAL PARK'], '#a8957a', '#2f6b45')
  k.floor('paving', [{ x: 222, z: z + 17.5 }, { x: 262, z: z + 17.5 }, { x: 262, z: z + 5.4 }, { x: 222, z: z + 5.4 }], '#c9b79c', 0.11)
  k.floor('paving', [{ x: 222, z: z - 5.4 }, { x: 262, z: z - 5.4 }, { x: 262, z: z - 17.5 }, { x: 222, z: z - 17.5 }], '#c9b79c', 0.11)
  for (const s of [-1, 1]) {
    k.wall([{ x: 223, z: z + s * 17.4 }, { x: 223, z: z + s * 9.4 }], 2, '#b9a386')
    const hut = new Here(236, z + s * 13, s > 0 ? N : S)
    hut.box(b.on('plaster'), 0, 0, 0, 3.4, 3, 7, '#e9d9b8').box(b, 0, 0, 3, 4.6, 0.3, 8.2, '#7a4a2c').block(0, 0, 3.4, 7, 3)
    for (const l of [-2, 2]) hut.panel(t.on('paint').finish(0.3, 0, 0.5), 1.73, l, 1.1, 1.6, 1.2, '#ffe2a8')
    k.sign([s > 0 ? 'तिकीट' : 'माहिती', s > 0 ? 'TICKETS' : 'VISITOR CENTRE'], hut.at(1.8, 0).x, 2.7, hut.at(1.8, 0).z, hut.a, 5, 0.6, '#2f6b45', '#ffffff')
    for (let i = 0; i < 4; i++) k.stay(hut.at(3 + i * 0.8, s * 2).x, hut.at(3, s * 2).z + (s > 0 ? -i * 0.8 : i * 0.8), hut.a + Math.PI, i ? 'stand' : 'talk')
  }
  // a tiger in stone, which gets photographed more than the real ones
  b.on('plaster').box(250, 0.1, z + 12, 5, 1.2, 2.6, '#8a7a66')
  L.solid({ x: 250, z: z + 12, w: 5, d: 2.6, h: 2 })
  cat(k, new Here(250, z + 12, W, 1.3), 1.5, 'tiger')
  k.snap(245, z + 9, E)
  stall(k, new Here(246, z - 14, S), 2)
  stall(k, new Here(251, z - 14, S), 5)
  k.mill({ x1: 228, x2: 258, z1: z + 6.4, z2: z + 9 }, 7, ['stand', 'photo', 'call', 'talk'])
  k.mill({ x1: 238, x2: 256, z1: z - 10, z2: z - 6.6 }, 6, ['stand', 'sip', 'text'])
  for (const x of [230, 242, 258]) for (const s of [-1, 1]) k.put('mast', x, z + s * 16.4)
  k.stay(229, z - 6.6, W, 'direct', COP)
  busStop(k, new Here(224.6, -1152, W), 'NATIONAL PARK · 224, 478')
}

function lakes(k: Site) {
  const { b, t } = k
  for (const l of L.LAKES) k.stock.water.push({ p: k.oval(l.x, l.z, l.rx * 1.07, l.rz * 1.07, 36), y: l.y })
  // swan boats, and the jetty they leave from
  const boats = L.LAKES[1]
  for (const [u, v, a] of [[-8, -14, 0.6], [6, 4, 2.4], [-4, 16, 4], [12, -6, 1.3], [-14, 3, 5.4]]) swan(k, boats.x + u, boats.z + v, a, boats.y + 0.1)
  const pier = new Here(boats.x - 27, boats.z - 4, E, boats.y)
  for (let f = -5; f < 9; f += 2) pier.box(b.on('paint').finish(0.85), f, 0, 0.35, 1.9, 0.14, 3.6, f % 4 ? '#8a6a4a' : '#7d5f42')
  for (let f = -4; f < 9; f += 4) for (const l of [-1.7, 1.7]) pier.box(t.on('paint').finish(0.85), f, l, -1.6, 0.16, 2.9, 0.16, '#5f4630')
  k.sign(['नौका विहार', 'BOATING · 30 MINUTES'], pier.at(-6, 3).x, boats.y + 2.6, pier.at(-6, 3).z, W, 4, 1.2, '#2b8fc0', '#ffffff', b, 0.12)
  pier.box(b.on('paint').finish(0.8), -6, 3, -0.6, 0.14, 3, 0.14, '#5f4630')
  for (let i = 0; i < 8; i++) {
    const a = 2.2 + i * 0.27
    const [x, z] = [boats.x + Math.cos(a) * 31, boats.z + Math.sin(a) * 41]
    k.put('bench', x, z, a + Math.PI, { y: hill(x, z) })
    if (i % 2) k.stay(x + 1, z + 1.4, a + Math.PI, k.pick(['stand', 'photo', 'call'] as const))
  }
  // Vihar, where the crocodiles have the right of way
  const vihar = L.LAKES[0]
  b.on('plaster').add(new THREE.CylinderGeometry(2.6, 2.8, 7.4, 12), '#d9c8a6', place(vihar.x + 30, vihar.y + 1.4, vihar.z + 8)).add(new THREE.ConeGeometry(3.4, 2.2, 12), '#8f3f2c', place(vihar.x + 30, vihar.y + 6.2, vihar.z + 8))
  for (const [a, turn] of [[2.6, 0.4], [2.75, 1.2], [3.5, 5]]) crocodile(k, vihar.x + Math.cos(a) * 43.4, vihar.z + Math.sin(a) * 31.6, turn)
  const warn = new Here(396, -1078, W, hill(396, -1078))
  k.sign(['सावधान, मगरी आहेत', 'CROCODILES, KEEP AWAY'], 395.9, warn.y + 2.6, -1078, W, 4, 1.4, '#c42a18', '#ffffff', b, 0.12)
  warn.box(b.on('paint').finish(0.8), -0.2, 0, 0, 0.14, 2.8, 0.14, '#5a4030')
  for (let i = 0; i < 16; i++) k.put('flamingo', vihar.x + k.between(-30, 26), vihar.z + k.pick([-1, 1]) * k.between(12, 22), undefined, { y: vihar.y - 0.25, s: 0.8, tone: '#ffffff', soft: true })
}

/** Vanrani, the queen of the forest, all the way round the hill with Gandhi's memorial on it. */
function train(k: Site) {
  const { b, t } = k
  const ring = Array.from({ length: 28 }, (_, i) => {
    const a = (i / 28) * Math.PI * 2
    return new THREE.Vector3(256 + Math.cos(a) * 22, 0, -1118 + Math.sin(a) * 40)
  })
  for (const p of ring) p.y = Math.max(hill(p.x, p.z), hill(p.x + 1, p.z), hill(p.x - 1, p.z)) + 0.55
  for (let q = 0; q < 2; q++) ring.forEach((p, i) => (p.y = (ring[(i + 27) % 28].y + p.y * 2 + ring[(i + 1) % 28].y) / 4))
  toyTrain(k, metre(ring))
  const at = new Here(256, -1161.4, S, Math.max(0, hill(256, -1161.4)))
  at.box(b.on('plaster'), 0, 0, 0, 3.6, 0.7, 17, '#c9b79c').box(b.on('paint').finish(0.6), 0, 0, 4, 5, 0.18, 18, '#2f6b45')
  for (const l of [-7.6, 0, 7.6]) at.box(b, -1.2, l, 0.7, 0.2, 3.3, 0.2, '#f4e2b8')
  at.block(0, 0, 3.6, 17, 1)
  k.sign(['वनराणी', 'VANRANI TOY TRAIN'], at.at(2.4, 0).x, at.y + 3.5, at.at(2.4, 0).z, S, 7, 0.9, '#c43b2f', '#fff1cc', b, 0.1)
  for (let i = 0; i < 7; i++) k.stay(at.at(0.6, -7 + i * 2.2).x, at.at(0.6, 0).z, S, k.pick(['stand', 'photo', 'talk', 'hail'] as const), k.pick([GIRL, LAD, STUDENT, UNCLE]), 0, at.y + 0.7)
  // the memorial on top
  const top = { x: 262, z: -1118, y: 9.5 }
  b.on('plaster').add(new THREE.CylinderGeometry(3.8, 4.2, 0.6, 16), '#efe6d2', place(top.x, top.y + 0.2, top.z))
  for (let i = 0; i < 8; i++) b.add(new THREE.CylinderGeometry(0.2, 0.24, 3.4, 8), '#ffffff', place(top.x + Math.cos(i * 0.785) * 3.1, top.y + 2.2, top.z + Math.sin(i * 0.785) * 3.1))
  b.add(new THREE.CylinderGeometry(3.8, 3.8, 0.4, 16), '#ffffff', place(top.x, top.y + 4.1, top.z)).add(new THREE.SphereGeometry(2.7, 16, 7, 0, 6.3, 0, 1.6), '#ffffff', place(top.x, top.y + 4.3, top.z))
  t.on('plaster').box(top.x, top.y + 0.5, top.z, 1, 1.6, 1, '#d9cbb0')
  L.post(top.x, top.z, 0.9)
}

/* ---------- who lives here ---------- */

/** A big cat lying down, awake. */
function cat(k: Site, at: Here, s: number, coat: 'tiger' | 'leopard' | 'lion') {
  const b = k.t.on('paint').finish(0.9)
  const [fur, pale, mark] = { tiger: ['#d8772a', '#f6e6cf', '#1d1512'], leopard: ['#d9a24a', '#f2e2c0', '#2a1c12'], lion: ['#c99a55', '#ead2a4', '#7a4a22'] }[coat]
  const part = (sx: number, sy: number, sz: number, f: number, l: number, y: number, c = fur, tilt = 0) => at.add(b, new THREE.SphereGeometry(1, 9, 6), c, f * s, l * s, y * s, 0, 0, tilt, sx * s, sy * s, sz * s)
  part(0.95, 0.36, 0.36, 0, 0, 0.38)
  part(0.42, 0.42, 0.38, 0.72, 0, 0.5)
  part(0.3, 0.27, 0.27, 1.18, 0, 0.78)
  part(0.16, 0.13, 0.16, 1.42, 0, 0.7, pale)
  for (const l of [-0.17, 0.17]) part(0.07, 0.1, 0.07, 1.08, l, 1.02, mark)
  for (const l of [-0.3, 0.3]) part(0.5, 0.11, 0.11, 1.05, l, 0.12).box(b, -0.62 * s, l * 1.2 * s, 0.02, 0.6 * s, 0.24 * s, 0.24 * s, fur)
  at.box(b, -1.35 * s, 0.12 * s, 0.06, 1.1 * s, 0.1 * s, 0.1 * s, fur, 0.3)
  if (coat === 'tiger') for (let i = 0; i < 6; i++) at.add(b, new THREE.TorusGeometry(0.355, 0.028, 4, 10, Math.PI), mark, (-0.72 + i * 0.24) * s, 0, 0.4 * s, 0, HALF, 0, s * (1 - Math.abs(i - 3) * 0.05), s, s)
  if (coat === 'leopard') for (let i = 0; i < 16; i++) at.add(b, new THREE.SphereGeometry(0.05, 5, 4), mark, (-0.7 + (i % 6) * 0.26) * s, (Math.floor(i / 6) - 1) * 0.24 * s, (0.62 + (i % 2) * 0.06) * s, 0, 0, 0, s, s * 0.5, s)
  if (coat === 'lion') part(0.24, 0.42, 0.42, 1, 0, 0.74, mark)
}

function crocodile(k: Site, x: number, z: number, a: number) {
  const at = new Here(x, z, a, hill(x, z))
  const b = k.t.on('paint').finish(0.8)
  at.add(b, new THREE.SphereGeometry(1, 10, 6), '#5a5f45', 0, 0, 0.2, 0, 0, 0, 1.3, 0.24, 0.42).add(b, new THREE.ConeGeometry(0.34, 2, 7), '#5a5f45', -1.9, 0, 0.16, 0, 0, HALF, 1, 1, 0.8).box(b, 1.6, 0, 0.06, 1.1, 0.16, 0.42, '#646a4c').box(b, 1.6, 0, 0.22, 1, 0.08, 0.38, '#4d523b')
  for (let i = 0; i < 7; i++) at.box(b, -1.6 + i * 0.4, 0, 0.34, 0.16, 0.12, 0.2, '#454a34')
}

function animals(k: Site) {
  const { b, t } = k
  // spotted deer in a paddock beside the highway wall
  const [x, z] = [252, -1262]
  const fence = even(k.oval(x, z, 17, 17, 30), 3.6, true)
  fence.forEach((p, i) => {
    const q = fence[(i + 1) % fence.length]
    const at = new Here((p.x + q.x) / 2, (p.z + q.z) / 2, Math.atan2(q.z - p.z, q.x - p.x), hill((p.x + q.x) / 2, (p.z + q.z) / 2))
    t.on('paint').finish(0.85).box(p.x, hill(p.x, p.z) - 0.3, p.z, 0.16, 2, 0.16, '#6a4e36')
    for (const y of [0.6, 1.3]) at.box(t, 0, 0, y, 3.7, 0.1, 0.07, '#7d5f42')
    at.block(0, 0, 3.7, 0.3, 1.5)
  })
  for (let i = 0; i < 15; i++) {
    const [a, r] = [i * 2.4, 2.4 + (i / 15) * 12]
    const [u, v] = [x + Math.cos(a) * r, z + Math.sin(a) * r]
    k.put('deer', u, v, undefined, { y: hill(u, v), s: i % 5 === 4 ? 0.62 : k.between(0.9, 1.1), soft: true })
  }
  k.sign(['हरिण उद्यान', 'DEER PARK'], 271, hill(271, -1252) + 2.4, -1252, E, 3.6, 1.2, '#2f6b45', '#ffffff', b, 0.12)
  // tigers and lions, behind a fence nobody argues with
  const home = L.CLEARINGS[3]
  const ring = even(k.oval(home.x, home.z, 41, 41, 44), 6, true)
  ring.forEach((p, i) => {
    const q = ring[(i + 1) % ring.length]
    const [m, n] = [(p.x + q.x) / 2, (p.z + q.z) / 2]
    const at = new Here(m, n, Math.atan2(q.z - p.z, q.x - p.x), hill(m, n))
    t.on('paint').finish(0.5, 0.5).box(p.x, hill(p.x, p.z) - 0.4, p.z, 0.14, 5, 0.14, '#6d7a70')
    for (const y of [1, 2.2, 3.4, 4.4]) at.box(t, 0, 0, y, 6.1, 0.05, 0.05, '#8d9a90')
    at.block(0, 0, 6.1, 0.3, 4)
  })
  k.stock.water.push({ p: k.oval(home.x + 12, home.z - 10, 9, 6, 18), y: home.y + 0.14 })
  for (const [u, v, s, a, who] of [[-14, 8, 1.15, 0.6, 'tiger'], [-2, 15, 1.1, 2.4, 'tiger'], [16, 12, 1.05, 4.4, 'lion'], [20, 6, 0.95, 3.6, 'lion']] as const) {
    b.on('plaster').add(new THREE.DodecahedronGeometry(1.7, 0), '#8a7d6c', place(home.x + u, home.y - 0.35, home.z + v, 0, a, 0, 1.6, 0.6, 1.2))
    cat(k, new Here(home.x + u, home.z + v, a, home.y + 0.62), s, who)
  }
  for (const [u, v] of [[-20, -8], [-8, -20], [6, 24], [26, -4], [-24, 12]]) k.put('rain', home.x + u, home.z + v, undefined, { y: home.y, soft: true })
  const bus = new Here(home.x + 2, home.z - 1, 0.5, home.y)
  bus.box(b.on('paint').finish(0.45), 0, 0, 0.7, 9, 2.5, 2.6, '#3f7a45').box(b.finish(0.12, 0.3), 0.2, 0, 1.7, 8.2, 0.9, 2.64, '#22302a').box(b.finish(0.5), 0, 0, 3.2, 9.1, 0.12, 2.7, '#e9e4c8')
  for (const f of [-2.8, 2.8]) for (const l of [-1.15, 1.15]) bus.add(b.finish(0.85), new THREE.CylinderGeometry(0.5, 0.5, 0.3, 11), '#17171a', f, l, 0.5, HALF)
  k.sign(['व्याघ्र विहार', 'TIGER AND LION SAFARI'], bus.at(0, 1.34).x, home.y + 1.25, bus.at(0, 1.34).z, bus.a + HALF, 5, 0.7, '#f1b21c', '#17181c')
  // a leopard on the rocks above the road, where people swear they have seen one
  const rock = new Here(518, -1080, 2.4, hill(518, -1080))
  rock.add(b.on('plaster'), new THREE.DodecahedronGeometry(2.6, 0), '#7a6e60', 0, 0, 0.6, 0.3, 0.4, 0, 1.5, 0.8, 1.1)
  cat(k, new Here(518, -1080, 2.4, rock.y + 2.5), 0.85, 'leopard')
  // and the ones who really own the road
  const p = even(L.FOREST_ROAD, 26, true)
  p.forEach((q, i) => {
    if (i % 3 === 2) return
    for (let j = 0; j < 1 + (i % 3); j++) {
      const a = i * 2.1 + j
      const [u, v] = [q.x + Math.cos(a) * 6.1, q.z + Math.sin(a) * 6.1]
      if (L.trail(u, v, 6).d > 5.2) k.put('monkey', u, v, a + Math.PI, { y: hill(u, v) + 0.02, soft: true, s: k.between(0.85, 1.15) })
    }
  })
}

/* ---------- Kanheri ---------- */

/** Caves cut into one black hill two thousand years ago, with a hall, a stupa and the tallest Buddha for miles. */
function caves(k: Site) {
  const { b, t } = k
  const [x, z, y] = [577, -1212, 25]
  const [rock, light] = ['#756a5d', '#8d8172']
  const at = new Here(x, z, W, y)
  // the cliff: a face, a ragged top and a slope back into the hill
  const top = (l: number) => 11.5 + Math.sin(l * 0.31) * 1.3 + Math.sin(l * 0.13 + 2) * 1.6
  for (let l = -26; l < 26; l += 4) {
    const [p, q, r, s] = [at.at(0, l + 4), at.at(0, l), at.at(-13, l + 4), at.at(-13, l)]
    b.on('plaster').quad([[p.x, y - 3, p.z], [q.x, y - 3, q.z], [q.x, y + top(l), q.z], [p.x, y + top(l + 4), p.z]], l % 8 ? rock : '#6d6256')
    b.quad([[p.x, y + top(l + 4), p.z], [q.x, y + top(l), q.z], [s.x, y + top(l) + 5, s.z], [r.x, y + top(l + 4) + 5, r.z]], '#7d7364')
  }
  for (const s of [-1, 1]) at.box(b, -6.6, s * 26, -3, 13.2, 13, 0.6, rock)
  at.block(-6.5, 0, 13, 53, 14)
  const dark = '#0d0b0a'
  // the great hall in the middle, with a window over the door
  at.box(b, 0.1, 0, 0, 0.5, 9.4, 13, light)
  for (const l of [-4, 0, 4]) at.panel(b.on('paint').finish(1), 0.4, l, 0.2, 2.6, 4.2, dark)
  arched(at, b, 0.42, 0, 5.2, 4.6, 3.6, dark)
  b.on('plaster')
  for (const l of [-6, -2, 2, 6]) at.add(b, new THREE.CylinderGeometry(0.5, 0.6, 4.6, 8), light, 1.4, l, 2.4).box(b, 1.4, l, 4.6, 1.5, 0.5, 1.5, light).box(b, 1.4, l, 0, 1.5, 0.5, 1.5, light)
  at.box(b, 1.4, 0, 5.1, 1.7, 0.6, 14, light)
  // two standing Buddhas either side
  for (const l of [-9.4, 9.4]) {
    arched(at, b.on('paint').finish(1), 0.12, l, 0.6, 3.4, 7.4, '#3a322b')
    const him = at.from(0.5, l)
    him.add(b.on('plaster'), new THREE.CylinderGeometry(0.62, 0.8, 4.2, 10), light, 0, 0, 3.4, 0, 0, 0, 0.7, 1, 1).add(b, new THREE.SphereGeometry(0.5, 10, 8), light, 0, 0, 6.1, 0, 0, 0, 0.8, 1.1, 0.85).add(b, new THREE.SphereGeometry(0.2, 8, 6), light, 0, 0, 6.75)
    for (const s of [-1, 1]) him.box(b, 0.1, s * 0.78, 2.6, 0.4, 2.4, 0.34, light)
  }
  // plain cells for the monks further along, with steps cut up to a second row
  for (const l of [-14.6, -18.4, -22.2, 14.6, 18.4, 22.2]) {
    at.panel(b.on('paint').finish(1), 0.08, l, 0.4, 1.8, 2.7, dark).panel(b, 0.08, l, 5.4, 1.6, 2.2, dark)
    at.box(b.on('plaster'), 0.4, l, 3.4, 1.2, 0.3, 2.8, light).box(b, 0.7, l, 5, 1.5, 0.3, 3.6, light)
  }
  for (let i = 0; i < 9; i++) at.box(b, 1.2, -12.4 - i * 0.62, 0, 1.6, 0.55 * (i + 1), 0.64, light)
  // a stupa in the open, and one Buddha still sitting where he always has
  const dome = at.from(9, 13)
  dome.add(b, new THREE.CylinderGeometry(2.7, 2.9, 1.3, 18), light, 0, 0, 0.6).add(b, new THREE.SphereGeometry(2.4, 18, 9, 0, 6.3, 0, 1.6), light, 0, 0, 1.2).box(b, 0, 0, 3.4, 1.2, 0.8, 1.2, light).box(b, 0, 0, 4.2, 1.8, 0.2, 1.8, light)
  L.post(dome.x, dome.z, 3)
  const seat = at.from(8, -14)
  seat.box(b, 0, 0, 0, 3.4, 1, 3.8, rock).block(0, 0, 3.4, 3.8, 3)
  figure(seat, b, 1, light, 1.1)
  k.sign(['कान्हेरी लेणी', 'KANHERI CAVES · 1ST CENTURY BC'], at.at(16, -11).x, y + 2.4, at.at(16, -11).z, W, 5, 1.4, '#5a3a25', '#ffe9c0', b, 0.14)
  for (const l of [-13, -9]) at.box(b.on('paint').finish(0.7), 15.8, l, 0, 0.16, 3.1, 0.16, '#5a4030')
  for (let i = 0; i < 14; i++) k.stay(at.at(k.between(3, 14), k.between(-9, 9)).x, at.at(4, k.between(-9, 9)).z, k.pick([E, E, W, N]) + k.between(-0.4, 0.4), k.pick(['photo', 'stand', 'pose', 'call', 'talk'] as const))
  k.snap(at.at(5, 0).x, z, W)
  t.on('plaster')
}

/** The deck where the whole city can be seen from a forest, and tea. */
function lookouts(k: Site) {
  const { b, t } = k
  const view = L.CLEARINGS[1]
  const at = new Here(view.x, view.z, W, view.y)
  for (let i = 0; i < 9; i++) {
    const a = -0.9 + i * 0.225
    at.from(0, 0, a).box(t.on('paint').finish(0.8), view.r - 0.6, 0, 0, 0.12, 1.1, 0.12, '#6a4e36').box(t, view.r - 0.6, 0, 1, 0.1, 0.1, 2.5, '#6a4e36').block(view.r - 0.6, 0, 0.3, 2.5, 1)
  }
  k.sign(['मुंबई दर्शन बिंदू', 'CITY VIEWPOINT'], at.at(-8.6, 0).x, view.y + 3, view.z, W, 5, 1.4, '#2f6b45', '#ffffff', b, 0.14)
  for (const l of [-2, 2]) at.box(b.on('paint').finish(0.7), -8.7, l, 0, 0.16, 3.7, 0.16, '#5a4030')
  k.put('chai', at.at(-5, 6).x, at.at(-5, 6).z, 2.6, { y: view.y + 0.1 })
  k.put('bench', at.at(6, -3).x, at.at(6, -3).z, W, { y: view.y + 0.1 })
  k.put('bench', at.at(6, 3).x, at.at(6, 3).z, W, { y: view.y + 0.1 })
  for (let i = 0; i < 6; i++) k.stay(at.at(7.6, -5 + i * 2).x, at.at(7.6, -5 + i * 2).z, W + k.between(-0.3, 0.3), k.pick(['photo', 'stand', 'pose', 'call'] as const))
  // tea and guavas by the boating lake
  const rest = L.CLEARINGS[4]
  k.put('fruit', rest.x + 5, rest.z - 3, W, { y: rest.y + 0.1 })
  k.put('chai', rest.x + 5, rest.z + 2, W, { y: rest.y + 0.1 })
  k.put('car', rest.x - 4, rest.z + 5, 1.2, { y: rest.y + 0.1 })
  k.put('car', rest.x - 5, rest.z - 5, 4.2, { y: rest.y + 0.1 })
  k.stay(rest.x + 3.4, rest.z + 2, E, 'sip', MAN)
  k.stay(rest.x + 3.2, rest.z - 3, E, 'stand')
  const old = L.CLEARINGS[2]
  k.put('coconut', old.x, old.z - 5, S, { y: old.y + 0.1 })
  k.put('car', old.x + 4, old.z + 3, 0.6, { y: old.y + 0.1 })
  k.stay(old.x + 1, old.z - 3.2, N, 'sip')
}
