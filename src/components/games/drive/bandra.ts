import * as THREE from 'three'
import { place } from '../shared/models'
import * as C from './city'
import { BALLOONS, COP, DOG, LAD, MAN, STUDENT, UNCLE } from './crowd'
import * as L from './land'
import { arched, bunting, busStop, carousel, carPark, church, cottage, fountain, garden, highrise, hotel, market, playground, pool, skywalk, talkies, temple, wheel } from './props'
import { kerbside } from './roads'
import { Here, shrink, type Site } from './site'

/* Bandra: the fort at the point, the promenade, the old village round its church, the shops and the lake. */

const [N, S, E, W] = [-Math.PI / 2, Math.PI / 2, 0, Math.PI]
const block = (id: string) => L.BLOCKS.find((q) => q.id === id)!

export function bandra(k: Site) {
  point(k)
  nature(k)
  promenade(k)
  village(k)
  hillRoad(k)
  talao(k)
  joggers(k)
  khar(k)
  colony(k)
}

/** Castella de Aguada, a hotel with the best view in the city, and the fair. */
function point(k: Site) {
  const { b, t, s } = k
  const f = new Here(-34, -283, W)
  const stone = ['#8f7f6c', '#7f7060', '#998a75', '#86776a']
  k.floor('grass', k.oval(-34, -283, 10.5, 8, 16), '#c2cc94', 0.14)
  const bastion: [number, number][] = [[7, -6.5], [10, 0], [7, 6.5], [-5, 7], [-9, 2.6], [-9, -2.6], [-5, -7]]
  bastion.forEach(([u, v], i) => {
    if (i === 4) return
    const [u2, v2] = bastion[(i + 1) % 7]
    const n = Math.round(Math.hypot(u2 - u, v2 - v) / 1.15)
    const turn = Math.atan2(v2 - v, u2 - u)
    for (let j = 0; j < n; j++) {
      const q = (j + 0.5) / n
      const wide = Math.hypot(u2 - u, v2 - v) / n
      // centuries of sea wind, and people helping themselves to the stones
      const h = 1.5 + 1.8 * Math.abs(Math.sin(j * 1.3 + i * 2.1)) + (j % 3 ? 0 : 0.6)
      f.box(b.on('plaster'), u + (u2 - u) * q, v + (v2 - v) * q, 0, wide + 0.06, h, 1.1, stone[(i + j) % 4], turn).box(t.on('plaster'), u + (u2 - u) * q, v + (v2 - v) * q, h, wide * 0.6, 0.35, 0.9, stone[(j + 1) % 4], turn)
    }
    const m = f.at((u + u2) / 2, (v + v2) / 2)
    L.solid({ ...m, w: Math.hypot(u2 - u, v2 - v), d: 1.2, h: 2, a: f.a + turn })
  })
  for (const l of [-2.2, 2.2]) f.box(b.on('plaster'), -9.2, l, 0, 1.5, 4.4, 1.3, stone[0])
  f.box(b, -9.2, 0, 3.3, 1.5, 1.2, 5.6, stone[2]).add(b, new THREE.CylinderGeometry(1.8, 2.2, 5.6, 10), stone[3], 7, 6.5, 2.8)
  for (let i = 0; i < 7; i++) f.box(b, 7 + Math.cos(i * 0.9) * 1.6, 6.5 + Math.sin(i * 0.9) * 1.6, 5.6, 0.6, 0.6, 0.6, stone[i % 4])
  k.sign(['वांद्रे किल्ला', 'CASTELLA DE AGUADA · 1640'], f.at(-9.98, 0).x, 3.9, f.at(-9.98, 0).z, E, 4.6, 0.95, '#5a4a38', '#f4e6c8')
  for (const l of [-3.4, 2.8]) {
    // cannons that last fired in earnest at the Marathas
    f.add(b.on('paint').finish(0.5, 0.6), new THREE.CylinderGeometry(0.2, 0.3, 2.4, 10), '#2f3236', 5.6, l, 0.85, 0, 0, Math.PI / 2 - 0.08)
    for (const o of [-0.36, 0.36]) f.add(t.on('paint').finish(0.8), new THREE.CylinderGeometry(0.4, 0.4, 0.12, 10), '#6a4a30', 5, l + o, 0.5, Math.PI / 2)
  }
  k.snap(f.at(3, -1).x, f.at(3, -1).z, E)
  k.snap(f.at(1, 3.4).x, f.at(1, 3.4).z, E)
  k.chat(f.at(-4, -3).x, f.at(-4, -3).z)

  // stone steps for the evening concerts, looking out to sea
  const a = new Here(-10.5, -281, W)
  for (let i = 0; i < 5; i++) {
    const r = 4 + i * 1.35
    for (let j = -4; j <= 4; j++) {
      const q = Math.PI + j * 0.3
      a.box(b.on('plaster'), Math.cos(q) * r, Math.sin(q) * r, 0, 1.3, 0.35 + i * 0.35, r * 0.31, i % 2 ? '#c9bba4' : '#d6c8b0', q)
      if (k.r() < 0.3) k.stay(a.at(Math.cos(q) * r, Math.sin(q) * r).x, a.at(Math.cos(q) * r, Math.sin(q) * r).z, W, 'sit', undefined, 0.35 + i * 0.35)
    }
  }
  a.block(-7.4, 0, 6, 12, 1)
  k.floor('paving', k.oval(-11, -281, 3.4, 4, 16), '#e4cfae', 0.14)
  k.stay(-12.4, -281, E, 'talk', STUDENT)
  k.stay(-12, -279.8, E, 'call', LAD)

  hotel(k, new Here(16, -278, N), 24, 46, 'HOTEL LANDS END', '#f3e6d2', '#b8693c')
  pool(k, 16, -266.8, 8, 2.2)

  /* the fair on the Reclamation */
  k.floor('sand', { x1: 34, x2: 86, z1: -291, z2: -265 }, '#d2ab82', 0.12)
  wheel(k, new Here(66, -277, S), 10.5)
  carousel(k, 47, -279, 4)
  for (const [i, c] of ['#e8432f', '#2b6c9e', '#f1b21c', '#2f8a4c'].entries()) {
    // ring the bottle, burst the balloon
    const g = new Here(38.5 + i * 4.4, -267.6, N)
    g.box(b.on('paint').finish(0.8), 0, 0, 0, 2.2, 1, 3.4, c).box(b, -1, 0, 1, 0.2, 2, 3.4, '#fff4dc').block(0, 0, 2.4, 3.6, 2)
    for (let j = 0; j < 5; j++) g.box(b, 0, (j - 2) * 0.74, 2.9, 2.9, 0.12, 0.74, j % 2 ? '#fff4dc' : c)
    for (let j = 0; j < 9; j++) g.add(s.on('paint').finish(0.4), new THREE.SphereGeometry(0.16, 6, 5), ['#e8432f', '#f1b21c', '#4aa0d8', '#7ac05a'][j % 4], -0.86, (j % 5) * 0.6 - 1.2, 1.5 + Math.floor(j / 5) * 0.6)
    k.stay(g.at(-0.3, 1.2).x, g.at(-0.3, 1.2).z, N, 'serve', MAN)
    k.stay(g.at(1.9, 0.3).x, g.at(1.9, 0.3).z, S, 'bowl', LAD)
  }
  for (const [x, kind] of [[77, 'vada'], [80.4, 'fruit'], [83.6, 'chai']] as const) k.put(kind, x, -267.4, N)
  k.stay(56, -286, S, 'sell', BALLOONS)
  bunting(k, 36, -289, 56, -289)
  bunting(k, 56, -289, 84, -289)
  bunting(k, 36, -289, 47, -270, 6)
  k.mill({ x1: 38, x2: 84, z1: -290, z2: -284 }, 16)
  k.sign(['माउंट मेरी जत्रा', 'BANDRA FAIR · 8 TO 15 SEPTEMBER'], 60, 5.2, -291.4, N, 11, 1.7, '#8c1d40', '#ffe2a0', b, 0.15)
  for (const x of [54.6, 65.4]) b.on('paint').finish(0.5, 0.3).box(x, 0, -291.3, 0.18, 6, 0.18, '#e8b04a')
  k.ways.push({ x: 60, z: -292.8, r: 6 })
  for (let x = 38; x < 88; x += 6.2) k.put('palm', x, -263.4, undefined, { s: k.between(0.8, 1.1) })
  for (const x of [-22, -4, 1.5, 30.6]) k.put('tree', x, -290.2)
  kerbside(k, block('lands-end'), { trees: ['palm', 'rain'], each: 11, carts: 34 })
}

/** Forty years ago this was a rubbish tip. Now it is fourteen thousand trees. */
function nature(k: Site) {
  const { b, t } = k
  const p = L.plot('nature-park', 3.6)
  k.floor('grass', p, '#a9c07c', 0.13)
  k.compound(p, [['n', 0.72, 7, ['महाराष्ट्र निसर्ग उद्यान', 'MAHARASHTRA NATURE PARK']]], '#b9c49a', 'warli', 1.5)
  k.pond(k.oval(164, -277.5, 11, 5.6, 24), 0.03, '#8f8575')
  for (let i = 0; i < 26; i++) {
    const [a, d] = [k.r() * 6.3, Math.sqrt(k.r()) * 0.86]
    const [x, z] = [164 + Math.cos(a) * 11 * d, -277.5 + Math.sin(a) * 5.6 * d]
    t.on('paint').finish(0.6).add(new THREE.CircleGeometry(0.42, 8).rotateX(N), '#4f8a4a', place(x, 0.17, z))
    if (i % 3 === 0) t.add(new THREE.ConeGeometry(0.2, 0.26, 6), '#f2a0bc', place(x, 0.32, z, Math.PI))
  }
  // a boardwalk over the water, and the round house with the sun on its roof
  b.on('paint').finish(0.85).box(164, 0.5, -277.5, 1.7, 0.12, 13.4, '#8a5f3c')
  for (const o of [-0.85, 0.85]) for (let z = -283.5; z <= -271; z += 1.5) t.on('paint').finish(0.85).box(164 + o, 0.55, z, 0.08, 1, 0.08, '#6a4a30')
  b.on('plaster').add(new THREE.CylinderGeometry(4.4, 4.4, 3.4, 18), '#d9b48a', place(143, 1.7, -277)).add(new THREE.ConeGeometry(5.8, 2.6, 18), '#8a5a3a', place(143, 4.6, -277))
  L.solid({ x: 143, z: -277, w: 8, d: 8, h: 4 })
  k.sign(['निसर्ग केंद्र', 'NATURE CENTRE'], 143, 2.7, -281.5, N, 4.4, 0.9, '#3f6a3a')
  for (const [x1, z1, x2, z2] of [[164, -287, 164, -269], [150, -286, 164, -286], [131, -271, 160, -271]]) k.floor('sand', { x1: Math.min(x1, x2) - 0.8, x2: Math.max(x1, x2) + 0.8, z1: Math.min(z1, z2) - 0.8, z2: Math.max(z1, z2) + 0.8 }, '#b98a62', 0.15)
  for (let i = 0; i < 74; i++) {
    const [x, z] = [k.between(p.x1 + 1.5, p.x2 - 1.5), k.between(p.z1 + 1.5, p.z2 - 1.5)]
    if (Math.abs(x - C.RAIL) < 6 || Math.hypot((x - 164) / 13, (z + 277.5) / 7.4) < 1 || Math.hypot(x - 143, z + 277) < 7 || (Math.abs(z + 286) < 2 && x > 149 && x < 172) || Math.abs(z + 271) < 1.6) continue
    if (i % 3) k.put('bush', x, z, undefined, { s: k.between(0.8, 1.7), soft: true, y: 0.1 })
    else k.put(k.pick(['rain', 'tree', 'tree', 'palm', 'mast'] as const), x, z, undefined, { s: k.between(0.8, 1.25), tone: k.pick(['#ffffff', '#e2ecb4', '#d8e8b4']) })
  }
  k.stay(164.3, -279, W, 'photo', STUDENT)
  k.chat(154, -286)
  k.stay(138, -271, E, 'walk', UNCLE)
  for (let x = 104; x < 188; x += 3.2) k.put('mangrove', x + k.r() * 2, -259.6 + k.r() * 1.6, undefined, { y: -1.6, s: k.between(0.8, 1.2), soft: true })
  kerbside(k, block('nature-park'), { each: 10, carts: 40 })
}

/** Carter Road, where everybody in Bandra walks at six in the evening. */
function promenade(k: Site) {
  const { b, t } = k
  const line = Array.from({ length: 36 }, (_, i) => -434 + i * 3.8).map((z) => ({ x: L.seaward(z), z }))
  b.on('sand').strip(line, 5, 7.4, 0.13, '#b4603c')
  b.on('paint').finish(0.7).strip(line, 6.16, 6.24, 0.14, '#f2ece0')
  b.on('grass').strip(line, 7.6, 11, 0.13, '#b9d089')
  for (let z = -431, i = 0; z < -298; z += 4.4, i++) {
    const [x, sea] = [L.seaward(z), L.west(z)]
    if (i % 2) k.put('palm', x - 1.3, z, undefined, { s: k.between(0.85, 1.1) })
    else if (i % 6 === 0) k.put('lamp', x - 1.1, z, 0)
    if (i % 3 === 1) {
      k.put('bench', x - 3.7, z, W)
      if (k.r() < 0.6) for (const o of [-0.45, 0.4]) k.stay(x - 3.75, z + o, W, 'sit', undefined, 0.47)
    }
    if (x - sea > 12) k.put('bush', x - 9.4, z + 1, undefined, { s: k.between(0.9, 1.4), soft: true, y: 0.1, tone: k.pick(['#ffffff', '#f7c0d8', '#f6d68a']) })
    for (let j = 0; j < 2; j++) k.put('mangrove', sea - 2.6 - k.r() * 5, z + k.r() * 4, undefined, { y: -1.7, s: k.between(0.7, 1.15), soft: true })
  }
  // the dogs have a park of their own
  const d = { x1: -62, x2: -55.6, z1: -352, z2: -339 }
  k.floor('grass', d, '#c9d89a', 0.15)
  for (const [x, z, w, q] of [[d.x1, -345.5, 0.06, 13], [d.x2, -345.5, 0.06, 13], [-58.8, d.z1, 6.4, 0.06], [-58.8, d.z2, 6.4, 0.06]]) t.on('paint').finish(0.5, 0.4).box(x, 0, z, w, 0.9, q, '#2f7a5a')
  for (const [x, z] of [[-60, -349], [-57.5, -344], [-60.4, -341.5]]) k.stay(x, z, k.r() * 6, 'stand', DOG)
  k.sign(['DOG PARK', 'श्वान उद्यान'], -55.5, 1.4, -345.5, E, 2.6, 0.8, '#2f7a5a')
  for (const z of [-425, -409, -391, -372, -359, -327, -312]) k.stay(L.seaward(z) - 6, z, k.r() < 0.5 ? S : N, 'stand')
  k.snap(L.west(-385) + 3.4, -385, E)
  k.snap(L.west(-318) + 3.6, -318, E)
  k.mill({ x1: -46, x2: -36, z1: -424, z2: -404 }, 7)
  for (const [z, kind] of [[-419, 'coconut'], [-380, 'chai'], [-333, 'vada'], [-303, 'fruit']] as const) {
    k.put(kind, L.seaward(z) - 2.5, z, E)
    k.stay(L.seaward(z) - 3.3, z + 0.2, E, 'serve', MAN)
    k.stay(L.seaward(z) - 1.4, z - 0.5, W, 'sip')
  }
  k.sign(['कार्टर रोड', 'CARTER ROAD PROMENADE'], L.seaward(-430) - 3, 2.6, -431, S, 5.4, 1.2, '#1f4d6b', '#ffffff', b, 0.2)
  for (const o of [-2.2, 2.2]) b.on('paint').finish(0.6).box(L.seaward(-430) - 3 + o, 0, -431.2, 0.16, 2.2, 0.16, '#4a4d54')
}

/** Ranwar: four hundred years old, one lane wide, and the church on its hill. */
function village(k: Site) {
  const { b, t } = k
  k.floor('paving', { x1: -30, x2: 21, z1: -357, z2: -309.5 }, '#c9b196', 0.12)
  church(k, new Here(-14, -344.5, W), 0.92)
  k.sign(['MOUNT MARY'], -20.2, 9.7, -344.5, W, 4, 0.7, '#8a6a4a', '#fff6e2')
  // candles and marigolds for sale on the steps, as for every church here
  for (const l of [-338.4, -350.6]) {
    b.on('paint').finish(0.8).box(-26.6, 0, l, 1.3, 0.85, 2.2, '#2b6c9e').box(-26.6, 2.3, l, 2, 0.08, 2.8, '#f1b21c')
    for (const [u, v] of [[-0.8, -1.2], [-0.8, 1.2], [0.8, -1.2], [0.8, 1.2]]) t.on('paint').finish(0.8).box(-26.6 + u, 0, l + v, 0.06, 2.3, 0.06, '#8a6a4a')
    for (let i = 0; i < 9; i++) t.finish(0.6, 0, i % 3 ? 0 : 1.5).box(-26.8 + (i % 3) * 0.3, 0.85, l - 0.7 + Math.floor(i / 3) * 0.6, 0.1, 0.4, 0.1, ['#fff4dc', '#f7c8a0', '#f3981d'][i % 3])
    k.stay(-25.5, l, W, 'serve', UNCLE)
  }
  const homes: [number, number, number, number, number][] = [
    [-25.6, -314.2, S, 6.4, 7], [-17.6, -314, S, 6, 7.6], [-9.2, -314.4, S, 6.6, 7.8], [-0.6, -314, S, 6, 8], [8, -314.2, S, 6.4, 7.6], [16.6, -314.2, S, 6.4, 7.8],
    [-24.6, -325.6, N, 6, 7.4], [-15.4, -325.8, N, 6.2, 8.2], [-5.6, -326, N, 6, 8.4], [3.6, -325.8, N, 6, 7.6],
    [17.6, -324.6, E, 6, 8], [17.4, -333.8, E, 6.4, 8], [17.6, -343, E, 6, 7.8], [17.4, -352, E, 6.4, 7.8], [8, -334, W, 6, 7.4], [8, -351.6, W, 6, 8],
  ]
  for (const [i, [x, z, a, w, d]] of homes.entries()) cottage(k, new Here(x, z, a), w, d, i % 4 === 2 ? 1 : i % 5 === 3 ? 3 : 2)
  // a cross at the corner of the lane, with a lamp that somebody always keeps lit
  b.on('plaster').box(8, 0, -342.6, 1.9, 0.5, 1.9, '#d9cdb9').box(8, 0.5, -342.6, 1.2, 1, 1.2, '#f4efe4').box(8, 1.5, -342.6, 0.26, 2.2, 0.26, '#ffffff').box(8, 2.8, -342.6, 0.26, 0.26, 1.3, '#ffffff')
  b.on('paint').finish(0.5, 0, 3).box(7.3, 0.8, -342.6, 0.08, 0.3, 0.2, '#ffc46a')
  L.solid({ x: 8, z: -342.6, w: 1.9, d: 1.9, h: 2 })
  for (const [x1, x2, z] of [[-28, -8, -320], [-8, 12, -320], [-28, -8, -319], [-8, 12, -318.8]]) bunting(k, x1, z, x2, z + 0.4, 5.6)
  bunting(k, 12.6, -330, 13.2, -354, 5.4)
  k.sign(['रांवर गावठाण', 'RANWAR VILLAGE'], 12.7, 2.6, -309.4, S, 4.6, 1, '#1f5a7a', '#ffffff', b, 0.12)
  k.mill({ x1: -27, x2: 13, z1: -321.5, z2: -318.5 }, 9)
  k.mill({ x1: 11.6, x2: 13.4, z1: -354, z2: -330 }, 5)
  for (const [x, z] of [[-29, -332], [12.8, -326], [1, -354.6], [-8, -334.6], [4.6, -340]]) k.put('tree', x, z, undefined, { s: 0.9 })
  for (const [x, z] of [[-29.4, -320], [12, -346]] as const) for (let i = 0; i < 3; i++) k.put(k.r() < 0.5 ? 'scooter' : 'bike', x, z + i * 0.9, 0.3)
  kerbside(k, block('ranwar'), { trees: ['rain', 'tree', 'palm'], each: 9, park: ['scooter', 'bike'], wires: true, carts: 40 })
}

/** Hill Road: everything you need for a wedding, at half of whatever they ask. */
function hillRoad(k: Site) {
  const p = L.plot('hill-road')
  const mid = k.round(p, { deep: 11, low: 11, high: 22, kinds: ['deco', 'block', 'block'], skip: 's' })
  talkies(k, new Here(61.7, p.z2, S), 22, 'PRAKASH')
  market(k, { x1: mid.x1 + 1, x2: mid.x2 - 1, z1: mid.z1 + 1, z2: p.z2 - 16 })
  k.floor('paving', { ...p, z1: p.z2 - 11.6 }, '#b9aea2', 0.115)
  kerbside(k, block('hill-road'), { each: 12, carts: 9, park: ['scooter', 'auto'], wires: true })
}

/** The old lake by the station, with steps down to the water and shops along two sides. */
function talao(k: Site) {
  const { b, t } = k
  const p = L.plot('bandra-station')
  k.floor('paving', p, '#c4ab90', 0.12)
  const lake = k.oval(157.5, -333, 19, 12.6, 30)
  k.pond(lake, 0.02, '#b59a80')
  for (let i = 1; i < 4; i++) {
    const [r1, r2] = [k.oval(157.5, -333, 19 + i * 0.7, 12.6 + i * 0.7, 30), k.oval(157.5, -333, 19 + i * 0.7 + 0.7, 12.6 + i * 0.7 + 0.7, 30)]
    r1.forEach((q, j) => {
      const [n, o, m] = [r1[(j + 1) % 30], r2[(j + 1) % 30], r2[j]]
      if (Math.abs(q.z + 333) < 7 && q.x > 157) return
      b.on('plaster').quad([[q.x, 0.13 + i * 0.03, q.z], [n.x, 0.13 + i * 0.03, n.z], [o.x, 0.13 + i * 0.03, o.z], [m.x, 0.13 + i * 0.03, m.z]], ['#d2b594', '#c2a384', '#d9bf9e'][i - 1])
    })
  }
  fountain(k, 157.5, -333, 2.4)
  // swans to pedal, three of them
  for (const [x, z, a] of [[148, -329, 0.6], [166, -338, 2.8], [150, -339, 4.4]]) swan(k, x, z, a)
  for (let i = 0; i < 15; i++) {
    const a = (i / 15) * Math.PI * 2 + 0.2
    const [x, z] = [157.5 + Math.cos(a) * 23, -333 + Math.sin(a) * 16.2]
    if (x > p.x2 - 1 || z > p.z2 - 1 || z < p.z1 + 1) continue
    if (i % 2) k.put('bench', x, z, a + Math.PI)
    else k.put(i % 4 ? 'tree' : 'rain', x, z, undefined, { s: 0.9 })
    if (i % 3 === 1) k.stay(x + Math.cos(a + Math.PI) * 0.05, z, a + Math.PI, 'sit', undefined, 0.47)
  }
  k.sign(['स्वामी विवेकानंद तलाव', 'BANDRA TALAO'], 157.5, 3.6, p.z2 - 0.4, S, 9, 1.4, '#1f5a7a', '#ffffff', b, 0.15)
  for (const x of [153.4, 161.6]) b.on('paint').finish(0.5, 0.3).box(x, 0, p.z2 - 0.6, 0.18, 4.4, 0.18, '#d8dade')
  k.ways.push({ x: 157.5, z: p.z2 + 2, r: 5 })
  for (const [x, z, w, d, h] of [[111.4, -316, 10.8, 11, 15], [111.4, -328.4, 10.8, 12.8, 21], [111.4, -341.6, 10.8, 12.4, 13], [111.4, -352.4, 10.8, 8.2, 18]]) k.house(x, z, w, d, h, h > 20 ? 'deco' : 'block', true)
  // life under the railway
  k.floor('asphalt', { x1: 118, x2: 127, z1: p.z1, z2: p.z2 }, '#ffffff', 0.125)
  for (let z = p.z1 + 2; z < p.z2 - 2; z += 1.05) if (Math.abs(z + 333) > 3 && Math.abs(z + 311) > 3 && Math.abs(z + 355) > 3) for (const x of [119.6, 125.4]) if (k.r() < 0.8) k.put(k.r() < 0.5 ? 'scooter' : 'bike', x, z, x < C.RAIL ? 0.2 : Math.PI - 0.2)
  market(k, { x1: 128, x2: 136.4, z1: p.z1 + 1, z2: p.z1 + 14 }, false)
  skywalk(k, [{ x: 182.4, z: -314 }, { x: 182.4, z: -423 }], undefined, undefined, 14)
  t.on('plaster')
  for (let i = 0; i < 13; i++) new Here(182.4, -313 + i * 0.66, S).box(t.on('plaster'), 0, 0, 5.4 - i * 0.44, 0.7, 0.4, 2.6, '#aaa39a')
  L.solid({ x: 182.4, z: -309.6, w: 2.8, d: 8, h: 3 })
  k.mill({ x1: 137, x2: 180, z1: -314, z2: -311.6 }, 9)
  k.mill({ x1: 128, x2: 137, z1: -340, z2: -314 }, 7)
  busStop(k, new Here(184.6, -331, E), 'BANDRA TALAO · 201, 211')
  kerbside(k, block('bandra-station'), { each: 10, carts: 15, park: ['auto', 'scooter'], wires: true })
}
/** A pedal boat shaped like a swan. */
export function swan(k: Site, x: number, z: number, a: number, y = 0.12) {
  const w = new Here(x, z, a, y)
  const b = k.t.on('paint').finish(0.4)
  const g = (c: string, r: [number, number, number], f: number, h: number, l = 0, tilt = 0) => w.add(b, new THREE.SphereGeometry(1, 9, 7), c, f, l, h, 0, 0, tilt, ...r)
  g('#fbfaf5', [1.5, 0.5, 0.95], 0, 0.2)
  g('#fbfaf5', [0.7, 0.4, 0.2], -0.9, 0.7, 0.6, 0.4)
  g('#fbfaf5', [0.7, 0.4, 0.2], -0.9, 0.7, -0.6, 0.4)
  g('#fbfaf5', [0.2, 0.8, 0.2], 1.3, 1.1, 0, 0.25)
  g('#fbfaf5', [0.32, 0.22, 0.2], 1.3, 1.9)
  g('#e8762a', [0.22, 0.08, 0.1], 1.68, 1.84)
}

/** Joggers Park: once round is four hundred metres, twice round is breakfast. */
function joggers(k: Site) {
  const { b, t } = k
  const p = { x1: -14.6, x2: 20.4, z1: -425, z2: -375.5 }
  k.compound(p, [['e', 0.5, 5, ['जॉगर्स पार्क', 'JOGGERS PARK']]], '#e6c39a', 'warli', 1.5)
  const [x, z] = [3, -400]
  const lane = k.oval(x, z, 14.6, 22, 40)
  k.floor('grass', p, '#b4cc84', 0.13)
  k.b.on('sand').strip(lane, -1.7, 1.7, 0.15, '#b8623c', true)
  b.on('paint').finish(0.7).strip(lane, -0.05, 0.05, 0.16, '#f2ece0', true)
  k.pond(k.oval(x, z - 8, 6.4, 4, 18), 0.03, '#d6c8b0')
  fountain(k, x, z - 8, 1.6)
  playground(k, new Here(x, z + 8.6))
  // the laughter club
  for (let i = 0; i < 9; i++) k.stay(-8.6 + Math.cos(i * 0.7) * 2.2, -400 + Math.sin(i * 0.7) * 2.2, i * 0.7 + Math.PI, 'jump', i % 2 ? UNCLE : 4)
  for (const [i, q] of lane.entries()) if (i % 6 === 2) k.stay(q.x, q.z, Math.atan2(-(lane[(i + 1) % 40].z - q.z), -(lane[(i + 1) % 40].x - q.x)), 'stand', k.pick([STUDENT, MAN, 5, 4]))
  for (let i = 0; i < 26; i++) {
    const a = (i / 26) * Math.PI * 2
    const [u, v] = [Math.max(p.x1 + 1, Math.min(p.x2 - 1, x + Math.cos(a) * 18.4)), Math.max(p.z1 + 1, Math.min(p.z2 - 1, z + Math.sin(a) * 26))]
    if (u > 18 && Math.abs(v + 400) < 4) continue
    k.put(k.pick(['palm', 'tree', 'mast', 'rain'] as const), u, v, undefined, { s: k.between(0.75, 1) })
  }
  for (const [u, v] of [[-4.6, -386], [10.4, -386], [12.4, -404], [-6, -412]]) k.put('bench', u, v, Math.atan2(-400 - v, 3 - u))
  // outside the wall, on the side towards the sea
  for (let v = -424; v < -374; v += 5) k.put('palm', L.landward(v) + 3.3, v, undefined, { s: 0.9 })
  for (let v = -422; v < -388; v += 1.1) if (L.landward(v) + 5.6 < p.x1 - 1.4 && k.r() < 0.7) k.put(k.r() < 0.5 ? 'bike' : 'scooter', p.x1 - 1.4, v, 0.2)
  t.on('plaster')
  kerbside(k, block('joggers-park'), { trees: ['rain', 'palm'], each: 10, carts: 22, park: ['scooter'] })
}

/** Khar: quiet lanes, four-storey blocks, a temple in the middle and somebody practising the harmonium. */
function khar(k: Site) {
  const p = L.plot('khar')
  k.floor('paving', p, '#bfa88e', 0.12)
  const tones = [0, 2, 5, 3]
  for (const [i, [x, z]] of [[47, -384], [76.6, -384], [47, -416.6], [76.6, -416.6]].entries()) {
    k.society(x, z, 13.6, 12, 17 + i * 3.2, tones[i], ['SAI KRUPA CHS', 'गुलमोहर', 'SEA BREEZE', 'अशोक कुंज'][i])
  }
  temple(k, new Here(61.8, -401, S), 0.62)
  for (const x of [42, 47, 52, 71.6, 76.6, 81.6]) k.put(k.pick(['tree', 'mast'] as const), x, -399.6)
  k.mill({ x1: 56, x2: 68, z1: -392.6, z2: -390 }, 6)
  for (const [x, z] of [[42.6, -404.4], [47.4, -404.4], [76, -396], [81, -396]]) k.put('car', x, z, x < 60 ? S : N)
  for (let i = 0; i < 5; i++) k.put('scooter', 71 + i * 0.9, -404.6, N + 0.3)
  kerbside(k, block('khar'), { trees: ['rain', 'rain', 'tree'], each: 8, park: ['car', 'scooter'], wires: true, carts: 45 })
}

/** Kalanagar: the red buses go to bed here, next to the end of the metro. */
function colony(k: Site) {
  const { b } = k
  const p = L.plot('kalanagar')
  const yard = { x1: 138, x2: p.x2 - 5.4, z1: p.z1 + 13, z2: p.z2 }
  carPark(k, { ...shrink(yard, 1), x1: yard.x1 + 8.6 }, N, 0.85, ['bus'])
  k.wall([{ x: yard.x1, z: p.z2 }, { x: yard.x1, z: yard.z1 }], 1.8, '#d9a07a')
  k.wall([{ x: yard.x2, z: yard.z1 }, { x: yard.x2, z: p.z2 }], 1.8, '#d9a07a')
  k.wall([{ x: yard.x1, z: p.z2 }, { x: 150, z: p.z2 }], 1.8, '#d9a07a', 'words')
  k.wall([{ x: 164, z: p.z2 }, { x: yard.x2, z: p.z2 }], 1.8, '#d9a07a', 'words')
  k.gate(157, p.z2, S, 12.6, ['कलानगर आगार', 'KALANAGAR BUS DEPOT'], '#b3271f')
  b.on('plaster').box(yard.x1 + 4, 0, -391, 6, 4, 12, '#e6c39a').box(yard.x1 + 4, 4, -391, 7, 0.4, 13, '#b3271f')
  L.solid({ x: yard.x1 + 4, z: -391, w: 6, d: 12, h: 4 })
  for (const [i, x] of [144, 158, 172].entries()) k.society(x, p.z1 + 5.6, 11.6, 11, 14 + i * 3.2, i + 1, ['', 'साहित्य सहवास', ''][i])
  k.mill({ x1: 151, x2: 163, z1: -382, z2: -377 }, 4, ['stand', 'talk'])
  // autos waiting under the terminal for whoever comes down the stairs
  k.floor('asphalt', { x1: 106.4, x2: 136.6, z1: p.z1, z2: p.z2 }, '#ffffff', 0.12)
  for (let z = -418; z < -379; z += 3.1) if (Math.abs(z + 401) > 2.6) for (const x of [118.8, 126.2]) if (k.r() < 0.75) k.put('auto', x, z, S)
  for (const [x, kind] of [[108.6, 'chai'], [133.6, 'vada'], [108.8, 'fruit']] as const) {
    const z = kind === 'fruit' ? -420 : -390
    k.put(kind, x, z, x < C.RAIL ? E : W)
    k.stay(x + (x < C.RAIL ? -0.75 : 0.75), z, x < C.RAIL ? E : W, 'serve', MAN)
    k.stay(x + (x < C.RAIL ? 1.1 : -1.1), z + 0.4, x < C.RAIL ? W : E, 'sip')
  }
  garden(k, { x1: 106.4, x2: 116, z1: -416, z2: -394 }, { trees: 4, middle: 'none' })
  k.stay(130, -377.5, S, 'direct', COP)
  k.mill({ x1: 128, x2: 135, z1: -423, z2: -396 }, 8)
  busStop(k, new Here(L.plot('kalanagar').x2 + 0.6, -404, E), 'KALANAGAR DEPOT · 1, 83, 202')
  kerbside(k, block('kalanagar'), { each: 11, carts: 20, park: ['auto', 'scooter'] })
}
