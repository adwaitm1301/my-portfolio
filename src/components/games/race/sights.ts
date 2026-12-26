import * as THREE from 'three'
import { path, place, slab } from '../shared/models'
import { frame, open, room, type Site } from './dress'
import type { Raised } from './land'
import { PIC } from './sheet'

/**
 * The hotel at Abu Dhabi: two ovals with the road between them, a bridge from one to the other,
 * and a net of lights over it all. It is built first, so everything else keeps clear of it.
 */
export function hotel(s: Site, roof: Raised) {
  const { b, t, neon } = s
  const i = Math.round(t.n * 0.884)
  const g = frame(s, i)
  const mid = (t.wall[1][i] - t.wall[0][i]) / 2
  const out = (t.wall[1][i] + t.wall[0][i]) / 2 + 15.5
  const H = 28.8
  for (const [c, a] of [[mid - out, -6], [mid + out, 6]]) {
    const skin = new THREE.CylinderGeometry(1, 1, H, 44, 1, true)
    const uv = skin.getAttribute('uv')
    for (let k = 0; k < uv.count; k++) uv.setXY(k, uv.getX(k) * 9, (uv.getY(k) * H) / 12.8)
    b.on('faceC')
    g.add(skin, '#ffe9cf', a, 4 + H / 2, c, place(0, 0, 0, 0, 0, 0, 24, 1, 11))
    b.on('plaster')
    g.add(new THREE.CylinderGeometry(1, 1, 9, 44), '#cfc6b8', a, 0, c, place(0, 0, 0, 0, 0, 0, 25.2, 1, 12.2))
    for (let k = 0; k <= 9; k++) g.add(new THREE.CylinderGeometry(1, 1, 0.42, 44), '#f4f1ea', a, 4 + k * 3.2, c, place(0, 0, 0, 0, 0, 0, 24.9, 1, 11.9))
    g.add(new THREE.CylinderGeometry(1, 1, 3, 30), '#d9d4ca', a, 4 + H + 1.5, c, place(0, 0, 0, 0, 0, 0, 13, 1, 6))
    for (const o of [-13, 0, 13]) s.taken.push([...g.at(a + o, c), 13])
  }
  // the bridge, which comes off when the circuit is seen from above
  const over = frame({ ...s, b: roof }, i)
  const [l, w] = [mid - out + 8, mid + out - 8]
  roof.on('plaster')
  over.box(0, 11.2, mid, 13, 0.6, w - l, '#f4f1ea')
  over.box(0, 18.6, mid, 13.6, 0.6, w - l, '#f4f1ea')
  over.box(0, 14.9, mid, 13.2, 0.35, w - l, '#f4f1ea')
  for (const [a, k] of [[-6.4, 1], [6.4, -1]] as const) over.panel(a, mid - (k * (w - l)) / 2, a, mid + (k * (w - l)) / 2, 11.8, 6.8, PIC.glass(0.05, 1.3))
  roof.on('paint').finish(0.4, 0, 2.6)
  for (const a of [-6.7, 6.7]) over.box(a, 11.1, mid, 0.18, 0.3, w - l, '#8fd4ff')
  over.panel(-6.95, mid - 9, -6.95, mid + 9, 15.4, 2.6, PIC.ad(0))

  const [long, wide] = [60, out + 17]
  const [parts, rings] = [60, 12]
  const node = (k: number, q: number) => {
    const u = (k / parts) * Math.PI * 2
    const v = (q / rings) * 1.5
    // low beside the hotel, high where the road comes through
    const lip = 4 + 11 * Math.abs(Math.cos(u)) ** 5
    const [x, z] = g.at(Math.cos(u) * Math.cos(v) ** 0.8 * long, mid + Math.sin(u) * Math.cos(v) ** 0.8 * wide)
    return [x, g.y + lip + (41 - lip) * Math.sin(v) ** 0.92, z]
  }
  for (let k = 0; k < parts; k++)
    for (let q = 0; q < rings; q++) {
      neon.push(...node(k, q), ...node(k + 1, q + 1), ...node(k + 1, q), ...node(k, q + 1))
      if (!q) neon.push(...node(k, 0), ...node(k + 1, 0))
    }
}

/** The thing you would photograph at each circuit. `roof` holds what has to come off to see the road from above. */
export function sights(s: Site, roof: Raised) {
  const { b, land, neon, r, t } = s
  /** Stand on the ground at a spot, on a footing that reaches down the slope. */
  const stand = (at: [number, number], w: number, d: number, tone = '#a9a39a') => {
    b.lift = 0
    b.lift = land.at(...at)
    if (w) b.on('plaster').box(at[0], -9, at[1], w, 9.1, d, tone)
    return at
  }

  if (s.where === 'singapore') {
    // three leaning towers under one long deck, seen across the water from the road beside it
    const at = open(s, 0.8, 0.84, 46)
    if (at) {
      const [x, z] = stand(at, 0, 0)
      const yaw = -0.94
      const [cy, sy] = [Math.cos(yaw), Math.sin(yaw)]
      const P = (u: number, y: number, v: number) => [x + u * cy - v * sy, y, z + u * sy + v * cy]
      const box = (u: number, y: number, v: number, w: number, h: number, d: number, tone: string) => {
        const [px, , pz] = P(u, 0, v)
        b.box(px, y, pz, w, h, d, tone, yaw)
      }
      b.on('plaster')
      box(0, -8, 0, 98, 12, 34, '#8f8b86')
      for (const k of [-1, 0, 1])
        for (const lean of [-1, 1]) {
          const [o, w, H] = [k * 27, 15, 78]
          const [v0, v1] = [lean * 9, lean * 3.4]
          b.on('faceC')
          for (const f of [-1, 1]) {
            const q = [P(o - w / 2, 4, v0 + f * 3), P(o + w / 2, 4, v0 + f * 3), P(o + w / 2, H, v1 + f * 3), P(o - w / 2, H, v1 + f * 3)]
            b.quad(f > 0 ? q : [q[1], q[0], q[3], q[2]], '#ffe6c4', [[0, 0], [1.25, 0], [1.25, 5.75], [0, 5.75]])
          }
          b.on('plaster')
          for (const e of [-1, 1]) {
            const u = o + (e * w) / 2
            const q = [P(u, 4, v0 + 3), P(u, 4, v0 - 3), P(u, H, v1 - 3), P(u, H, v1 + 3)]
            b.quad(e > 0 ? q : [q[1], q[0], q[3], q[2]], '#d9dbe2')
          }
          b.on('paint').finish(0.4, 0, 1.6)
          for (const e of [-1, 1]) for (let y = 8; y < H; y += 9) box(o + e * (w / 2 + 0.1), y, v0 + ((v1 - v0) * (y - 4)) / (H - 4), 0.2, 0.5, 5.6, '#ffdca4')
        }
      const deck = new THREE.Shape([[-47, 0], [-39, -7], [38, -7.5], [55, -1], [55, 1], [38, 7.5], [-39, 7]].map(([u, v]) => new THREE.Vector2(u, v)))
      b.on('plaster').add(new THREE.ExtrudeGeometry(deck, { depth: 3.4, bevelEnabled: true, bevelSize: 1.2, bevelThickness: 1.2, bevelSegments: 2 }).rotateX(-Math.PI / 2), '#ece9e4', place(x, 79, z, 0, -yaw))
      b.on('paint').finish(0.4, 0, 3.6)
      for (const e of [-1, 1]) box(-1, 78.2, e * 8.4, 78, 0.6, 0.4, '#8fc4ff')
      for (let k = -4; k < 6; k++) box(k * 8, 83.6, 0, 3, 0.5, 8, '#ffd9a0')
      s.beacons.push(...P(50, land.at(x, z) + 85, 0))
    }
    // and the big wheel
    const w = open(s, 0.75, 0.45, 30)
    if (w) {
      const [x, z] = stand(w, 30, 20)
      b.on('paint').finish(0.4, 0.4, 0.5)
      for (const o of [-1, 1]) b.add(new THREE.TorusGeometry(27, 0.5, 6, 64), '#dfe6f2', place(x, 31, z + o))
      b.finish(0.4, 0, 3).add(new THREE.TorusGeometry(26.2, 0.2, 5, 64), '#5fa8ff', place(x, 31, z))
      for (let k = 0; k < 28; k++) {
        const a = (k / 28) * Math.PI * 2
        b.finish(0.4, 0.5).add(new THREE.CylinderGeometry(0.06, 0.06, 26.6, 4), '#c9d0dc', place(x + Math.cos(a) * 13.4, 31 + Math.sin(a) * 13.4, z, 0, 0, a - Math.PI / 2))
        b.finish(0.2, 0, 1.3).add(new THREE.SphereGeometry(1.25, 10, 7), '#ffd69a', place(x + Math.cos(a) * 28.9, 31 + Math.sin(a) * 28.9, z, 0, 0, 0, 1, 0.85, 1.7))
      }
      b.finish(0.5, 0.3)
      for (const e of [-1, 1]) for (const f of [-1, 1]) b.add(new THREE.CylinderGeometry(0.5, 0.8, 33.5, 8), '#dfe6f2', place(x + e * 7, 15.6, z + f * 4.5, f * 0.12, 0, e * 0.43))
      b.box(x, 0, z, 26, 5, 15, '#c9ccd6')
    }
    // two spiky shells by the water, lit from inside
    const shells = open(s, -0.66, 0.5, 27)
    if (shells) {
      const [x, z] = stand(shells, 0, 0)
      b.on('plaster').add(new THREE.CylinderGeometry(27, 28, 5, 32), '#b9b4aa', place(x, 0.4, z, 0, 0, 0, 1, 1, 0.8))
      for (const [o, q, yaw, k] of [[-10, -4, 0.5, 1], [11, 5, -0.35, 0.86]]) {
        const size = [19 * k, 13 * k, 12.5 * k]
        const hull = place(x + o, 2.4, z + q, 0, yaw, 0)
        b.on('paint').finish(0.35, 0, 0.9).add(new THREE.SphereGeometry(0.965, 26, 9, 0, 6.3, 0, 1.6).scale(size[0], size[1], size[2]), '#ffcf86', hull)
        b.finish(0.4, 0.55)
        for (let v = 0; v < 8; v++) {
          const [lat, many] = [0.1 + v * 0.18, Math.round(30 * Math.cos(0.1 + v * 0.18)) + 3]
          for (let u = 0; u < many; u++) {
            const a = ((u + (v % 2) / 2) / many) * Math.PI * 2
            const out = new THREE.Vector3(Math.cos(a) * Math.cos(lat), Math.sin(lat), Math.sin(a) * Math.cos(lat))
            const at = out.clone().multiply(new THREE.Vector3(size[0], size[1], size[2]))
            const lean = new THREE.Matrix4().compose(at, new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), out.multiplyScalar(0.6).add(new THREE.Vector3(0, 0.5, 0)).normalize()), new THREE.Vector3(1, 1, 1))
            b.add(new THREE.ConeGeometry(1.55 * k, 1.9 * k, 4, 1, true), v % 3 ? '#c3c6cb' : '#a9adb4', hull.clone().multiply(lean))
          }
        }
      }
    }
    // a white flower of ten petals beside the towers
    const flower = open(s, 0.34, 1.0, 18)
    if (flower) {
      const [x, z] = stand(flower, 0, 0)
      b.on('paint').finish(0.5, 0, 0.16)
      for (let k = 0; k < 10; k++) {
        const a = (k / 10) * Math.PI * 2
        const long = 9 + 4.5 * Math.abs(Math.sin(k * 1.9))
        b.add(new THREE.SphereGeometry(1, 12, 8), '#ece8f2', place(x + Math.cos(a) * 8.5, 7.5 + long * 0.3, z + Math.sin(a) * 8.5, 0, -a, 0).multiply(place(0, 0, 0, 0, 0, -0.62, 3, long, 3.3)))
      }
      b.finish(0.5, 0, 2.2).add(new THREE.CylinderGeometry(9, 7, 0.6, 24), '#a98bff', place(x, 1.4, z))
    }
    // tall steel trees, their crowns drawn in light
    const grove = open(s, 0.58, 1.02, 27)
    if (grove) {
      const [x, z] = stand(grove, 0, 0)
      const y0 = land.at(x, z)
      for (const [o, q, H] of [[0, 0, 44], [-15, 7, 32], [14, 9, 35], [-11, -13, 27], [12, -12, 30], [1, 18, 25]]) {
        b.on('paint').finish(0.6, 0, 0.35).add(new THREE.LatheGeometry([[2.3, 0], [1.5, H * 0.3], [1.3, H * 0.6], [2, H * 0.8], [4, H * 0.94]].map(([w, y]) => new THREE.Vector2(w, y)), 12), '#7c4f9a', place(x + o, 0, z + q))
        for (let k = 0; k < 26; k++) {
          const a = (k / 26) * Math.PI * 2
          const at = (d: number, y: number) => [x + o + Math.cos(a) * d, y0 + y, z + q + Math.sin(a) * d]
          const bough = [at(1.6, H * 0.66), at(3.2, H * 0.86), at(H * 0.22, H * 0.97), at(H * 0.33, H * 1.02)]
          for (let n = 0; n < 3; n++) neon.push(...bough[n], ...bough[n + 1])
          const b2 = ((k + 1) / 26) * Math.PI * 2
          neon.push(...bough[3], x + o + Math.cos(b2) * H * 0.22, y0 + H * 0.97, z + q + Math.sin(b2) * H * 0.22)
        }
      }
    }
  }

  if (s.where === 'austin') {
    // the red-veiled tower
    const at = open(s, 0.1, 0.1, 15)
    if (at) {
      const [x, z] = stand(at, 22, 22)
      b.on('paint').finish(0.4, 0.2).add(new THREE.CylinderGeometry(1.7, 2.1, 46, 16), '#efece6', place(x, 23, z)).add(new THREE.CylinderGeometry(6, 4.2, 3, 24), '#efece6', place(x, 47, z)).add(new THREE.CylinderGeometry(6.4, 6.4, 0.4, 24), '#22242b', place(x, 49.6, z))
      b.finish(0.06, 0.3).add(new THREE.CylinderGeometry(5.8, 6, 2.4, 24, 1, true), '#33465a', place(x, 51, z))
      b.finish(0.35, 0.2)
      for (let k = -8; k <= 8; k++) {
        const u = k / 8
        const c = new THREE.QuadraticBezierCurve3(new THREE.Vector3(x + u * 5.6, 54, z - 5), new THREE.Vector3(x + u * 5, 30, z - 4.4), new THREE.Vector3(x + u * 15, -2, z - 14))
        b.add(new THREE.TubeGeometry(c, 14, 0.2, 6), '#b3201a')
      }
    }
  }

  if (s.where === 'monaco') {
    // the casino, copper domes and all
    const at = open(s, 0.35, -0.8, 24)
    if (at) {
      const [x, z] = stand(at, 44, 26, '#e6d6b8')
      const stone = '#f3e3c3'
      const trim = '#fffaf0'
      b.on('faceA').quad([[x - 20, 0.5, z + 9], [x + 20, 0.5, z + 9], [x + 20, 13.3, z + 9], [x - 20, 13.3, z + 9]], stone, [[0, 0], [3, 0], [3, 1], [0, 1]])
      b.on('plaster').box(x, 0, z, 40, 13.4, 17.9, stone)
      for (const y of [4.2, 9, 13.2]) b.box(x, y, z, 41, 0.45, 19, trim)
      for (let k = -9; k <= 9; k++) b.add(new THREE.CylinderGeometry(0.32, 0.36, 4, 10), trim, place(x + k * 2.1, 2.2, z + 10.4))
      b.box(x, 4.2, z + 10, 41, 0.5, 3.2, trim)
      const dome = (dx: number, dz: number, q: number, y: number) => {
        b.on('plaster').box(x + dx, y - 5, z + dz, q * 2, 7, q * 2, stone).box(x + dx, y + 2, z + dz, q * 2.3, 0.5, q * 2.3, trim)
        b.on('paint').finish(0.5, 0.4).add(new THREE.SphereGeometry(q, 20, 10, 0, 6.3, 0, 1.6), '#5f9486', place(x + dx, y + 2.4, z + dz, 0, 0, 0, 1, 1.15, 1)).add(new THREE.ConeGeometry(q * 0.1, q * 1.2, 8), '#d9b36a', place(x + dx, y + 2.6 + q * 1.6, z + dz))
      }
      dome(-13, 5, 2.6, 17)
      dome(13, 5, 2.6, 17)
      dome(0, 0, 5, 16)
    }
    // the tunnel along the water: open to the sea on one side, lamps all the way
    const [i0, i1] = [Math.round(t.n * 0.485), Math.round(t.n * 0.572)]
    for (let i = i0; i < i1; i++) {
      const g = frame(s, i + 0.5)
      const [l, w] = [t.wall[0][i] + 0.9, t.wall[1][i] + 0.7]
      const mid = (w - l) / 2
      roof.lift = g.y
      const [x, z] = g.at(0, mid)
      roof.on('plaster').box(x, 6.1, z, 3.9, 0.9, w + l + 1.4, '#c9c1b4', g.yaw)
      const [ex, ez] = g.at(0, -l - 0.5)
      roof.box(ex, 5.5, ez, 3.9, 2.3, 0.5, '#e0d8ca', g.yaw)
      roof.on('paint').finish(0.4, 0, 5)
      for (const c of [-3.4, 3.4]) {
        const [u, v] = g.at(0, c)
        if (i % 2) roof.box(u, 5.95, v, 2.2, 0.12, 0.5, '#ffe2ad', g.yaw)
      }
      b.on('plaster')
      g.box(0, -1, w + 0.5, 3.9, 7.4, 0.8, '#d3cabb')
      if (i % 3 === 0) g.box(0, -1, -l - 0.3, 0.7, 7.2, 0.7, '#d9d1c3')
      s.taken.push([...g.at(0, w + 3), 3])
    }
    for (const i of [i0, i1]) {
      const g = frame(s, i)
      const e = i === i0 ? -0.3 : 0.3
      const [l, w] = [t.wall[0][i] + 0.9, t.wall[1][i] + 0.7]
      if (i === i0) g.panel(e, (w - l) / 2 - 5, e, (w - l) / 2 + 5, 6.2, 1.2, PIC.ad(0))
    }
    // the rock, and the palace on it
    const rock = open(s, -0.85, 0.2, 30, 30)
    if (rock) {
      const [x, z] = rock
      b.lift = land.at(x, z)
      b.on('plaster').add(new THREE.CylinderGeometry(22, 33, 26, 11, 3), '#b8a78d', place(x, 10, z), (v) => void ((v.x *= 1 + 0.12 * Math.sin(v.y * 1.3 + v.z)), (v.z *= 1 + 0.1 * Math.cos(v.y + v.x))))
      b.box(x, 23, z, 26, 8, 14, '#f0dcb4').box(x, 31, z, 27, 0.6, 15, '#fff6e2')
      for (const [o, q, h] of [[-13, -6, 15], [13, -6, 13], [13, 7, 17], [-13, 7, 12]]) b.box(x + o, 22, z + q, 4, h, 4, '#eed7ab').box(x + o, 22 + h, z + q, 4.6, 0.8, 4.6, '#fff6e2')
      b.on('paint').finish(0.8).box(x, 39, z + 7, 0.12, 6, 0.12, '#d5d7db')
      b.box(x + 1.3, 43, z + 7, 2.4, 0.8, 0.05, '#c22a1f').box(x + 1.3, 42.2, z + 7, 2.4, 0.8, 0.05, '#f4f1ea')
    }
  }

  if (s.where === 'monza') {
    // what is left of the old banked oval, deep in the park
    const at = open(s, -0.1, -0.1, 42, 9) ?? open(s, 0.4, 0.3, 42, 9)
    if (at) {
      const [x, z] = at
      b.lift = land.at(x, z)
      const R = 92
      const [cx, cz] = [x - R + 8, z]
      const parts = 26
      const spot = (k: number, d: number, y: number) => {
        const a = -0.48 + (k / parts) * 0.96
        return [cx + Math.cos(a) * (R + d), y, cz + Math.sin(a) * (R + d)]
      }
      // steeper towards the lip, like the real one
      const rise = [[-7, 0.1], [-3, 1], [0.5, 2.9], [3.4, 5.6], [5.4, 8.6]]
      for (let k = 0; k < parts; k++) {
        for (let q = 0; q + 1 < rise.length; q++) {
          const [[a, y], [c, v]] = [rise[q], rise[q + 1]]
          b.on('plaster').quad([spot(k, a, y), spot(k + 1, a, y), spot(k + 1, c, v), spot(k, c, v)], (k + q) % 2 ? '#a8a49a' : '#b3afa4')
        }
        const [p, w] = [spot(k, 5.5, 0), spot(k + 1, 5.5, 0)]
        b.quad([w, p, [p[0], 8.6, p[2]], [w[0], 8.6, w[2]]], '#8f8b82')
        b.on('paint').finish(0.5, 0.7)
        const m = spot(k + 0.5, 5.2, 8.6)
        b.box(m[0], m[1], m[2], 0.2, 0.7, 3.5, '#b4b7bd', -0.48 + ((k + 0.5) / parts) * 0.96)
        if (k % 2) b.on('plaster').box(p[0], -3, p[2], 0.9, 11, 0.9, '#9b978d')
      }
    }
  }

  if (s.where === 'interlagos') {
    const homes = ['#e2a06a', '#d9c7a3', '#c96f4a', '#e8d9bd', '#7fa3a0', '#b9543f', '#e0b45c']
    // houses climb the hill behind the walls, one on top of the other
    for (let k = 0; k < 900; k++) {
      const a = r() * Math.PI * 2
      const d = t.size * (0.72 + r() * 0.62)
      const [x, z] = [Math.cos(a) * d, Math.sin(a) * d]
      if (Math.sin(a * 2 + 0.6) < 0.05 || !room(s, x, z, 7)) continue
      const y = land.at(x, z)
      const [w, q, h] = [6 + r() * 5, 6 + r() * 5, 3 + Math.floor(r() * 3) * 2.8]
      const yaw = Math.round(r() * 6) * 0.26
      b.lift = y
      b.on('plaster').box(x, -5, z, w, h + 5, q, homes[k % 7], yaw)
      b.box(x, h, z, w + 0.4, 0.3, q + 0.4, k % 3 ? '#a8573a' : '#9b958c', yaw)
      b.on('paint').finish(0.2, 0.2)
      for (const e of [-1, 1]) b.box(x + Math.cos(yaw) * e * w * 0.22 - Math.sin(yaw) * (q / 2 + 0.02), 1.2, z + Math.sin(yaw) * e * w * 0.22 + Math.cos(yaw) * (q / 2 + 0.02), 1.2, 1.2, 0.08, '#22303a', yaw)
      if (k % 2) b.finish(0.5).add(new THREE.CylinderGeometry(0.8, 0.8, 1.2, 10), '#2f6f9e', place(x + 1.4, h + 0.9, z + 1))
      s.taken.push([x, z, 4])
    }
  }

  if (s.where === 'spa') {
    // timber chalets among the trees
    for (let k = 0; k < 14; k++) {
      const at = open(s, (r() - 0.5) * 1.7, (r() - 0.5) * 1.4, 9, 5)
      if (!at) continue
      const [x, z] = stand(at, 11, 9, '#8d877d')
      b.on('plaster').box(x, 0, z, 9.6, 3.4, 7.4, '#efe8da')
      b.on('paint').finish(0.8).box(x, 3.4, z, 9.8, 2.2, 7.6, '#6b4a30')
      b.add(slab(path([[-6, 0], [0, 5.4], [6, 0], [5.4, -0.2], [0, 4.7], [-5.4, -0.2]]), 9, 0), '#4c3a30', place(x, 5.4, z))
      b.add(slab(path([[-5, 0], [0, 4.4], [5, 0]]), 7.6, 0), '#6b4a30', place(x, 5.4, z))
      b.box(x + 2.2, 7, z - 1.6, 1, 3.6, 1, '#9b8f82')
      b.finish(0.2, 0.1, 0.5)
      for (const o of [-3, 0, 3]) b.box(x + o, 1.1, z + 3.72, 1.2, 1.3, 0.06, '#f3cf8e').box(x + o, 1.1, z - 3.72, 1.2, 1.3, 0.06, '#f3cf8e')
    }
  }

  if (s.where === 'silverstone') {
    // it was an airfield before it was a circuit
    for (let k = 0; k < 3; k++) {
      const at = open(s, 0.15 + k * 0.18, 0.1, 21, 4)
      if (!at) continue
      const [x, z] = stand(at, 32, 26)
      const shell = new THREE.CylinderGeometry(12, 12, 30, 24, 1, true, 0, Math.PI).rotateZ(Math.PI / 2)
      b.on('plaster').add(shell, k % 2 ? '#7f8c78' : '#8c8f86', place(x, 0, z, 0, 0, 0, 1, 0.82, 1))
      for (const e of [-1, 1]) b.add(new THREE.CircleGeometry(11.9, 24, 0, Math.PI).rotateY((e * Math.PI) / 2), '#a5a89c', place(x + e * 14.6, 0, z, 0, 0, 0, 1, 0.82, 1))
      b.on('paint').finish(0.6)
      for (const e of [-1, 1]) b.box(x + e * 14.75, 0, z, 0.2, 6, 12, '#5d6658')
    }
  }

  if (s.where === 'made') {
    for (let k = 0; k < 4; k++) {
      const at = open(s, Math.cos(k * 1.7) * 1.05, Math.sin(k * 1.7) * 1.05, 10, 9)
      if (!at) continue
      const [x, z] = stand(at, 5, 5)
      b.on('paint').finish(0.4).add(new THREE.CylinderGeometry(0.7, 1.4, 40, 14), '#f0efeb', place(x, 20, z)).add(new THREE.BoxGeometry(4.2, 1.7, 1.7), '#e4e3df', place(x, 40.4, z))
      for (let q = 0; q < 3; q++) b.add(slab(path([[0, 0], [1.2, 1.5, 1, 5], [0.35, 19], [0, 19]]), 0.24, 0), '#f4f3ef', place(x + 2.3, 40.4, z, (q * Math.PI * 2) / 3 + k, Math.PI / 2))
    }
  }
  b.lift = roof.lift = 0
}
