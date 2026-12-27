import * as THREE from 'three'
import { Blocks } from '../shared/kit'
import { place } from '../shared/models'
import * as L from './land'
import { Here, type Site } from './site'

/* Things that carry people round and round for fun: the roller coaster, the swinging boat, the water slides
   and the toy train in the park. */

const HALF = Math.PI / 2
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z)
const UP = V(0, 1, 0)

/** The same closed line with a point every metre or so. */
export function metre(p: THREE.Vector3[]) {
  const curve = new THREE.CatmullRomCurve3(p, true, 'centripetal')
  curve.arcLengthDivisions = p.length * 24
  const n = Math.round(curve.getLength())
  return curve.getSpacedPoints(n).slice(0, n)
}

/** Two rails, a spine and ties along a line, tilted the way riders would want them. */
function rails(b: Blocks, path: THREE.Vector3[], up: THREE.Vector3[], wide: number, tone: string, tie: string, spine = 0.34) {
  const m = new THREE.Matrix4()
  const [t, s, u, c] = [V(0, 0, 0), V(0, 0, 0), V(0, 0, 0), V(0, 0, 0)]
  path.forEach((a, i) => {
    const e = path[(i + 1) % path.length]
    const long = a.distanceTo(e) + 0.06
    t.subVectors(e, a).normalize()
    s.crossVectors(t, up[i]).normalize()
    u.crossVectors(s, t)
    c.addVectors(a, e).multiplyScalar(0.5)
    const put = (side: number, high: number, w: number, h: number, d: number, color: string) => b.add(new THREE.BoxGeometry(w, h, d), color, m.makeBasis(t, u, s).setPosition(c.x + s.x * side + u.x * high, c.y + s.y * side + u.y * high, c.z + s.z * side + u.z * high))
    put(-wide / 2, 0, long, 0.13, 0.13, tone)
    put(wide / 2, 0, long, 0.13, 0.13, tone)
    if (spine) put(0, -0.42, long, spine, spine, tone)
    put(0, spine ? -0.2 : -0.09, 0.14, spine ? 0.3 : 0.08, wide + 0.3, tie)
  })
}

/** A roller coaster with a chain lift, a big drop and a loop. It needs 26 by 86 metres, looking south. */
export function coaster(k: Site, x: number, z: number) {
  const { b } = k
  const [low, r] = [2.4, 6.4]
  const at = (u: number, y: number, v: number) => V(x + u, y, z + v)
  const loop = Array.from({ length: 13 }, (_, i) => {
    const q = (i / 12) * Math.PI * 2
    return at(8 + (i / 12) * 2.8, low + r * (1 - Math.cos(q)), -16 - r * Math.sin(q))
  })
  const path = metre([
    at(-11, 3, -34), at(-11, 3, -22), at(-11, 3, -12), at(-11, 6.4, -3), at(-11, 14.6, 10), at(-11, 22, 22), at(-10.6, 24.6, 29), at(-7, 25, 35.4), at(-1.4, 24.6, 37.6), at(4, 23.6, 35.4), at(7.6, 21, 28),
    at(8, 13, 17), at(8, 5.6, 6), at(8, 2.7, -4), ...loop, at(10.8, 3, -24), at(10.8, 7.2, -31), at(9.4, 8, -37.4), at(4, 6.4, -42.4), at(-3, 4.6, -43.4), at(-9, 3.4, -40),
  ])
  const n = path.length
  const top = Math.max(...path.map((p) => p.y))
  // faster the lower it is, but only as fast as the chain on the way up
  const crest = path.findIndex((p) => p.y > top - 0.1)
  const chain = path.findIndex((p) => p.y > 4)
  const pace = (i: number) => (i < 24 ? 3 : i < chain ? 5 : i < crest ? 4.4 : i > n - 16 ? Math.max(3, 9 - (i - n + 16) * 0.5) : Math.sqrt(9 + 2 * 9.8 * 0.72 * Math.max(0, top - path[i].y)))
  // up is wherever the riders feel it is, which on the loop is towards the middle
  const felt = path.map((p, i) => {
    const [a, c] = [path[(i + n - 2) % n], path[(i + 2) % n]]
    return V(a.x + c.x - 2 * p.x, a.y + c.y - 2 * p.y, a.z + c.z - 2 * p.z).multiplyScalar((pace(i) ** 2 / 4) * 0.9).add(V(0, 9.8, 0))
  })
  const up = felt.map((_, i) => [-3, -2, -1, 0, 1, 2, 3].reduce((s, o) => s.add(felt[(i + o + n) % n]), V(0, 0, 0)).normalize())
  b.on('paint').finish(0.4, 0.4)
  rails(b, path, up, 1.1, '#e8432f', '#ffd23f')
  for (let i = 0; i < n; i += 7) {
    const p = path[i]
    // nothing may stand inside the loop
    if (up[i].y < 0.35 || p.y < 2) continue
    b.finish(0.5, 0.4)
    const wide = p.y > 9 ? 1.6 : 0
    for (const s of wide ? [-1, 1] : [0]) b.add(new THREE.CylinderGeometry(0.13, 0.2, p.y - 0.6, 6), '#e9ebee', place(p.x + s * wide, (p.y - 0.6) / 2, p.z))
    if (wide) for (let y = 3; y < p.y - 2; y += 4) b.box(p.x, y, p.z, wide * 2, 0.12, 0.12, '#e9ebee')
    L.post(p.x, p.z, wide ? 1.9 : 0.4)
  }
  // the loop leans on a frame of its own
  for (const s of [-1, 1]) for (const v of [-1, 1]) b.finish(0.5, 0.4).add(new THREE.CylinderGeometry(0.16, 0.22, 17.6, 6), '#e9ebee', place(x + 9.4 + s * 3.2, 8.4, z - 16 + v * 5.4, v * 0.32, 0, s * 0.12))
  // where you get on, and wonder why
  const stand = new Here(x - 11, z - 22, 0)
  stand.box(b.on('plaster'), 2.6, 0, 0, 3.4, 2.8, 20, '#d8604a').box(b.on('paint').finish(0.45, 0.2), 1.2, 0, 6.2, 8, 0.2, 22, '#2b8fc0')
  for (const f of [-2.4, 4]) for (const l of [-9.4, 0, 9.4]) stand.box(b, f, l, 0, 0.22, 6.2, 0.22, '#e9ebee')
  stand.block(1, 0, 7, 21, 4)
  for (let i = 0; i < 9; i++) k.stay(stand.at(2 + (i % 2) * 1.2, -8 + i * 2).x, stand.at(2, -8 + i * 2).z, Math.PI, k.pick(['stand', 'talk', 'call', 'photo'] as const), undefined, 0, 2.7)

  const car = (front: boolean) => {
    const c = new Blocks()
    c.finish(0.35, 0.3).box(0, 0.12, 0, 2, 0.5, 1.4, front ? '#ffd23f' : '#2b6fd0').box(-0.9, 0.5, 0, 0.18, 0.8, 1.3, '#1b1c22').box(0.05, 0.5, 0, 0.16, 0.7, 1.3, '#1b1c22')
    if (front) c.add(new THREE.SphereGeometry(0.7, 10, 6), '#ffd23f', place(1, 0.42, 0, 0, 0, 0, 1.1, 0.5, 0.98))
    // hands up
    for (const f of [-0.5, 0.45])
      for (const s of [-0.34, 0.34]) {
        const shirt = ['#c43b2f', '#e8e3d6', '#2f7a68', '#e0932f', '#8a3a72'][Math.floor(k.r() * 5)]
        c.finish(0.9).box(f, 0.6, s, 0.26, 0.5, 0.36, shirt).add(new THREE.SphereGeometry(0.13, 7, 5), '#8a5839', place(f, 1.25, s))
        for (const h of [-0.15, 0.15]) c.add(new THREE.BoxGeometry(0.07, 0.5, 0.07), '#8a5839', place(f + 0.05, 1.32, s + h, 0, 0, -0.25))
      }
    return c
  }
  k.stock.running.push({ cars: [true, false, false, false].map(car), path, up, gap: 2.3, pace })
}

/** A pirate ship that swings until somebody is sick. It swings along the way `at` faces. */
export function ship(k: Site, at: Here) {
  const { b } = k
  const high = 9.4
  b.on('paint').finish(0.5, 0.4)
  for (const l of [-3, 3]) for (const s of [-1, 1]) at.add(b, new THREE.CylinderGeometry(0.2, 0.28, high + 1, 7), '#6a3f8f', s * 2.3, l, high / 2, 0, 0, s * 0.46)
  at.add(b, new THREE.CylinderGeometry(0.22, 0.22, 6.6, 8), '#e2b64a', 0, 0, high, HALF).block(0, 0, 13, 6, 3)
  // modelled facing sideways, because swings turn about their own x
  const c = new Blocks()
  c.finish(0.6)
  const hull = new THREE.CylinderGeometry(1.5, 1, 1.6, 12, 1)
  c.add(hull, '#7a4a2c', place(0, -high + 2.2, 0, 0, HALF, 0, 4.6, 1, 1), (v) => {
    if (v.y > 0) v.y += v.x * v.x * 0.55
  })
  c.box(0, -high + 2.7, 0, 1.9, 0.3, 11, '#e2b64a')
  for (const s of [-1, 1]) c.add(new THREE.BoxGeometry(0.16, high - 2.6, 0.16), '#e9ebee', place(1.6 * s, -high / 2 + 1.2, 2.2, -0.28)).add(new THREE.BoxGeometry(0.16, high - 2.6, 0.16), '#e9ebee', place(1.6 * s, -high / 2 + 1.2, -2.2, 0.28))
  for (const s of [-1, 1]) c.add(new THREE.SphereGeometry(0.62, 9, 7), '#e2b64a', place(0, -high + 5.6, s * 6.6))
  for (let i = -4; i <= 4; i++) for (const s of [-0.5, 0.5]) c.finish(0.9).box(s, -high + 3.1 + i * i * 0.05, i * 1.1, 0.4, 0.7, 0.3, ['#c43b2f', '#e8e3d6', '#2f7a68', '#e0932f', '#8a3a72', '#2c5c8f'][Math.floor(k.r() * 6)]).add(new THREE.SphereGeometry(0.15, 7, 5), '#8a5839', place(s, -high + 4 + i * i * 0.05, i * 1.1))
  k.stock.turning.push({ b: c, x: at.x, y: high, z: at.z, a: at.a + HALF, rate: 16, swing: 0.95 })
}

/** Three slides down a tower into a pool. The pool lies ahead. */
export function slides(k: Site, at: Here) {
  const { b, t } = k
  b.on('paint').finish(0.5, 0.3)
  for (const f of [-2, 2]) for (const l of [-3, 3]) at.box(b, f, l, 0, 0.35, 13, 0.35, '#e9ebee')
  for (const y of [4.4, 8.4, 12]) at.box(b, 0, 0, y, 4.6, 0.25, 6.8, '#2b8fc0')
  at.add(b, new THREE.ConeGeometry(4.4, 2.6, 4), '#e8432f', 0, 0, 15.6, 0, Math.PI / 4).block(0, 0, 5, 7, 6)
  for (const [i, tone] of ['#ffd23f', '#3fb8d8', '#ff7ab0'].entries()) {
    const [l0, high] = [(i - 1) * 2.4, [12.2, 12.2, 8.6][i]]
    const line = Array.from({ length: 10 }, (_, j) => {
      const s = j / 9
      const p = at.at(2.4 + s * 17, l0 * (1 + s * 1.4) + Math.sin(s * Math.PI * (2.2 + i)) * 2.6)
      return V(p.x, high * (1 - s) ** 1.25 + 0.7, p.z)
    })
    b.on('paint').finish(0.25, 0.1).add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(line), 26, 0.72, 8), tone)
    for (const j of [3, 5, 7]) t.on('paint').finish(0.5, 0.4).box(line[j].x, 0, line[j].z, 0.2, line[j].y - 0.6, 0.2, '#e9ebee')
  }
  for (let i = 0; i < 14; i++) at.box(t.on('plaster'), -2.6 - i * 0.5, 0, 0, 0.52, 12 - i * 0.86, 1.8, '#b9b2a8')
  at.block(-6, 0, 7, 2, 4)
}

/** Vanrani, the toy train: an engine that thinks it burns coal and four open coaches. */
export function toyTrain(k: Site, path: THREE.Vector3[]) {
  const { b, t } = k
  const up = path.map(() => UP)
  rails(t.on('paint').finish(0.45, 0.6), path, up, 0.8, '#6a5a50', '#4a3b30', 0)
  // a low bank of stones under it
  path.forEach((p, i) => {
    if (i % 2) return
    const e = path[(i + 2) % path.length]
    b.on('plaster').add(new THREE.BoxGeometry(Math.hypot(e.x - p.x, e.z - p.z) + 0.2, 0.5, 1.9), '#8a7d6c', place((p.x + e.x) / 2, (p.y + e.y) / 2 - 0.34, (p.z + e.z) / 2, 0, -Math.atan2(e.z - p.z, e.x - p.x), Math.atan2(e.y - p.y, Math.hypot(e.x - p.x, e.z - p.z))))
  })
  const wheels = (c: Blocks, long: number) => {
    for (const f of [-long / 2 + 0.5, long / 2 - 0.5]) for (const s of [-0.4, 0.4]) c.finish(0.4, 0.7).add(new THREE.CylinderGeometry(0.26, 0.26, 0.09, 10), '#26272c', place(f, 0.33, s, HALF))
  }
  const engine = new Blocks()
  engine.finish(0.35, 0.3).box(0.1, 0.4, 0, 2.7, 0.22, 1.1, '#26272c').add(new THREE.CylinderGeometry(0.44, 0.44, 1.7, 14), '#2f7a4a', place(0.55, 1.05, 0, 0, 0, HALF)).add(new THREE.CylinderGeometry(0.46, 0.46, 0.16, 14), '#e2b64a', place(1.4, 1.05, 0, 0, 0, HALF))
  engine.box(-0.75, 0.6, 0, 1, 1.5, 1.2, '#c0392b').box(-0.75, 2.1, 0, 1.3, 0.1, 1.5, '#26272c').add(new THREE.CylinderGeometry(0.2, 0.13, 0.7, 10), '#26272c', place(1.05, 1.75, 0)).add(new THREE.SphereGeometry(0.17, 8, 5), '#e2b64a', place(0.4, 1.55, 0)).finish(0.3, 0, 4).add(new THREE.CylinderGeometry(0.13, 0.13, 0.12, 10), '#fff3cf', place(1.52, 1.35, 0, 0, 0, HALF))
  wheels(engine, 2.7)
  const coach = (tone: string) => {
    const c = new Blocks()
    c.finish(0.5, 0.1).box(0, 0.42, 0, 2.7, 0.14, 1.3, '#4a3b30').box(0, 0.56, 0, 2.7, 0.5, 1.3, tone).box(0, 2, 0, 2.9, 0.1, 1.5, '#f4e2b8')
    for (const f of [-1.3, 0, 1.3]) for (const s of [-0.6, 0.6]) c.box(f, 1, s, 0.06, 1, 0.06, '#f4e2b8')
    for (const f of [-0.85, 0, 0.85])
      for (const s of [-0.3, 0.3]) {
        if (k.r() < 0.2) continue
        c.finish(0.9).box(f, 0.95, s, 0.24, 0.46, 0.34, ['#c43b2f', '#e8e3d6', '#2f7a68', '#e0932f', '#8a3a72', '#2c5c8f'][Math.floor(k.r() * 6)]).add(new THREE.SphereGeometry(0.13, 7, 5), '#8a5839', place(f, 1.55, s))
        c.finish(0.5, 0.1)
      }
    wheels(c, 2.7)
    return c
  }
  k.stock.running.push({ cars: [engine, coach('#e8b04a'), coach('#3f8f8a'), coach('#d8604a'), coach('#6a7fc4')], path, gap: 3, pace: () => 2.4 })
}
