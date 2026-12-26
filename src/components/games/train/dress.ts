import * as THREE from 'three'
import type { Blocks } from '../shared/kit'
import type { Look } from '../shared/look'
import { path, place, slab } from '../shared/models'
import type { Rand } from '../shared/rand'
import type { Place } from './circuits'
import type { Setting } from './places'
import { HALF, type Track } from './track'

/** Street circuits have a wall this far from the middle of the road. */
export const WALL = 9.9

export interface Site {
  t: Track
  b: Blocks
  r: Rand
  set: Setting
  where: Place | number
  /** How hard the road bends at each point. Right is positive. */
  bend: number[]
  wet(x: number, z: number): boolean
  /** Spots already built on: x, z and how much room they need. */
  taken: number[][]
  fans: { x: number; y: number; z: number; yaw: number; s: number }[]
  /** Cars standing in the pits. */
  parked: { x: number; z: number; yaw: number; s: number }[]
  /** Lines of light, for the landmarks that have them. */
  neon: number[]
}

const SIGNS: [string, string, string][] = [
  ['ADWAIT.SITE', '#f4efe4', '#15131b'],
  ['LOOPHOLE FINDER', '#b3201a', '#fff4e4'],
  ['ARGUE BACK', '#1c4f8f', '#f4efe4'],
  ['COOPERATION ARENA', '#1f6b4a', '#f4efe4'],
  ['1NE LEVEL UP', '#e8b51c', '#15131b'],
  ['ANTARYATRA', '#e2632a', '#15131b'],
  ['TRAIN  CRASH  REPEAT', '#15131b', '#f4efe4'],
]
const ROWS = 8

/** Every sign on one sheet, plus wire mesh for the fences. */
export function props(look: Look, font: string) {
  const sheet = (w: number, h: number) => {
    const cv = document.createElement('canvas')
    cv.width = w
    cv.height = h
    return [cv, cv.getContext('2d')!] as const
  }
  const [cv, g] = sheet(1024, 1024)
  const H = 1024 / ROWS
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  SIGNS.forEach(([text, back, ink], i) => {
    g.fillStyle = back
    g.fillRect(0, i * H, 1024, H)
    g.fillStyle = ink
    g.font = `800 88px ${font}`
    g.fillText(text, 512, (i + 0.53) * H, 940)
    // a little road dirt along the foot
    const d = g.createLinearGradient(0, i * H, 0, (i + 1) * H)
    d.addColorStop(0.55, 'rgba(30,24,18,0)')
    d.addColorStop(1, 'rgba(30,24,18,0.42)')
    g.fillStyle = d
    g.fillRect(0, i * H, 1024, H)
  })
  ;['150', '100', '50', 'P'].forEach((s, i) => {
    g.fillStyle = i > 2 ? '#1c4f8f' : '#f4efe4'
    g.fillRect(i * 256, 7 * H, 256, H)
    g.fillStyle = i > 2 ? '#f4efe4' : '#15131b'
    g.font = `800 104px ${font}`
    g.fillText(s, i * 256 + 128, 7.54 * H)
  })
  const map = new THREE.CanvasTexture(cv)
  map.colorSpace = THREE.SRGBColorSpace
  map.anisotropy = 8
  look.hang('boards', map, new THREE.MeshStandardMaterial({ map, vertexColors: true, roughness: 0.5, side: THREE.DoubleSide, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: 0.12 }))

  const [mesh, m] = sheet(128, 128)
  m.strokeStyle = 'rgba(190,194,200,0.95)'
  m.lineWidth = 5
  for (const s of [-1, 1])
    for (let k = -2; k <= 4; k++) {
      m.beginPath()
      m.moveTo(k * 64 - 64 * s, -64)
      m.lineTo(k * 64 + 192 * s - 64 * s, 128)
      m.stroke()
    }
  const wire = new THREE.CanvasTexture(mesh)
  wire.colorSpace = THREE.SRGBColorSpace
  wire.wrapS = wire.wrapT = THREE.RepeatWrapping
  wire.repeat.setScalar(3.2)
  wire.anisotropy = 8
  look.hang('fence', wire, new THREE.MeshStandardMaterial({ map: wire, vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, roughness: 0.5, metalness: 0.6 }))
}

/** Everything around the road that makes it a race weekend. */
export function dress(s: Site) {
  const { t, b, r, set, bend, wet, taken, fans } = s
  const n = t.n
  const clear = (x: number, z: number, room: number) => {
    const j = t.at(x, z)
    return Math.hypot(x - t.xs[j], z - t.zs[j]) > HALF + room
  }
  const free = (x: number, z: number, room: number) => !taken.some((q) => Math.hypot(q[0] - x, q[1] - z) < room + (q[2] ?? 0))
  const wrap = (i: number) => ((Math.round(i) % n) + n) % n
  /** Work in metres along and across the road, measured from point `i`. */
  const from = (i: number) => {
    i = wrap(i)
    const [dx, dz] = [t.dx[i], t.dz[i]]
    const yaw = Math.atan2(dz, dx)
    const at = (a: number, c: number): [number, number] => [t.xs[i] + dx * a - dz * c, t.zs[i] + dz * a + dx * c]
    const box = (a: number, y: number, c: number, w: number, h: number, d: number, color: string) => {
      const [x, z] = at(a, c)
      b.box(x, y, z, w, h, d, color, yaw)
    }
    /** A sign facing against the traffic, or with it when `back` is set. */
    const face = (row: number, a: number, y: number, c: number, w: number, h: number, back = false, col?: number) => {
      const k = back ? -1 : 1
      const [p, q] = [at(a, c - (k * w) / 2), at(a, c + (k * w) / 2)]
      const [u0, u1] = col === undefined ? [0.01, 0.99] : [col / 4, (col + 1) / 4]
      const v = 1 - (row + 1) / ROWS
      b.on('boards').quad([[p[0], y, p[1]], [q[0], y, q[1]], [q[0], y + h, q[1]], [p[0], y + h, p[1]]], '#ffffff', [[u0, v], [u1, v], [u1, v + 1 / ROWS], [u0, v + 1 / ROWS]])
      b.on('paint')
    }
    return { yaw, at, box, face }
  }

  /* ---------- the start ---------- */
  const line = from(0)
  b.on('paint').finish(0.4, 0.75)
  for (const c of [-1, 1])
    for (const a of [-0.55, 0.55]) {
      line.box(a, 0, c * 9.4, 0.14, 8.4, 0.14, '#a9acb3')
      line.box(a, 8.2, 0, 0.12, 0.12, 18.8, '#a9acb3')
      line.box(a, 6, 0, 0.12, 0.12, 18.8, '#a9acb3')
      for (let y = 0.6; y < 8; y += 0.9) line.box(0, y, c * 9.4, 1.1, 0.06, 0.06, '#8d9097')
    }
  for (let k = 0; k < 14; k++) for (const a of [-0.55, 0.55]) line.box(a, 6, -8.8 + k * 1.35, 0.06, 2.2, 0.06, '#8d9097')
  // the five lights
  b.finish(0.6).box(...pair(line.at(-0.9, 0), 5.1), 0.3, 0.75, 4.2, '#111216', line.yaw)
  for (let k = 0; k < 5; k++) for (const y of [5.2, 5.5]) b.finish(0.3, 0, 2.2).box(...pair(line.at(-1.06, -1.6 + k * 0.8), y), 0.04, 0.22, 0.4, '#e0140a', line.yaw)
  // grid boxes
  b.finish(0.55)
  for (let k = 0; k < 14; k++) {
    const g = from(-3 - k * 3.6)
    const c = k % 2 ? 3 : -3
    g.box(0, 0.047, c, 0.16, 0.012, 2.7, '#e6e2d8')
    for (const e of [-1.28, 1.28]) g.box(-0.6, 0.047, c + e, 1.2, 0.012, 0.14, '#e6e2d8')
  }

  /* ---------- stands and pits ---------- */
  const fits = (i: number, c: number, long: number, near: number, deep: number) => {
    const g = from(i)
    for (let a = -long / 2; a <= long / 2 + 0.1; a += long / 6)
      for (const d of [near, near + deep / 2, near + deep]) {
        const [x, z] = g.at(a, c * d)
        if (!clear(x, z, near - HALF - 1.5) || wet(x, z) || !free(x, z, 5)) return false
      }
    return true
  }
  const claim = (i: number, c: number, long: number, mid: number) => {
    const g = from(i)
    for (let a = -long / 2; a <= long / 2 + 0.1; a += 10) taken.push([...g.at(a, c * mid), 4])
  }
  const NEAR = set.street ? 13.2 : 15.5
  const stand = (i: number, c: number, long: number, rows: number) => {
    if (!fits(i, c, long, NEAR, rows * 0.95 + 1)) return false
    const g = from(i)
    const top = 1.6 + rows * 0.55
    for (let k = 0; k < rows; k++) {
      const d = c * (NEAR + 0.6 + k * 0.95)
      b.on('plaster')
      g.box(0, 0, d, long, 1.1 + k * 0.55, 0.95, k % 2 ? '#aaa39d' : '#bbb4ad')
      b.on('paint').finish(0.7)
      g.box(0, 1.1 + k * 0.55, d + c * 0.2, long, 0.34, 0.1, ['#7d1a16', '#26467a'][Math.floor(i / 40) % 2])
      for (let a = -long / 2 + 0.8; a < long / 2 - 0.5; a += 0.72)
        if (Math.abs(((a + long / 2) % 11) - 5.5) < 5 && r() > 0.3 && fans.length < 1100) {
          const [x, z] = g.at(a + r() * 0.2, d)
          fans.push({ x, y: 1.1 + k * 0.55, z, yaw: -g.yaw + (c * Math.PI) / 2, s: 0.92 + r() * 0.16 })
        }
    }
    const back = c * (NEAR + rows * 0.95 + 0.8)
    b.finish(0.4, 0.6)
    for (let a = -long / 2; a <= long / 2 + 0.1; a += long / 6) {
      g.box(a, 0, back, 0.24, top + 4.2, 0.24, '#d5d7db')
      g.box(a, top + 3.7, back - c * rows * 0.5, 0.16, 0.3, rows * 1.05, '#d5d7db')
      b.finish(0.8)
      for (const [q, flag] of [[0, '#b3201a'], [0.32, '#f0ece2'], [0.64, '#1c4f8f']] as const) g.box(a + 0.7, top + 5 + q, back, 1.3, 0.32, 0.03, flag)
      b.finish(0.4, 0.6)
      g.box(a, top + 4, back, 0.06, 2, 0.06, '#d5d7db')
    }
    b.finish(0.55, 0.1)
    g.box(0, top + 4.05, back - c * rows * 0.5, long + 2, 0.14, rows * 1.1, '#e9e6e0')
    g.box(0, top + 3.6, back - c * rows * 1.04, long + 2, 0.7, 0.1, '#1a1b22')
    g.box(0, 0, c * (NEAR - 0.3), long, 1.15, 0.08, '#6e1713')
    claim(i, c, long, NEAR + rows * 0.5)
    return true
  }
  const pits = (c: number) => {
    const long = 66
    if (!fits(-2, c, long, NEAR + 1, 13)) return false
    const g = from(-2)
    const f = c * (NEAR + 3.6)
    const room = (d: number) => f + c * d
    b.on('paint').finish(0.6)
    g.box(0, 0.0, c * (NEAR + 1), long, 0.02, 5.4, '#4a4b50')
    b.on('plaster')
    g.box(0, 0, room(9.2), long, 11.2, 1, '#dcd7cf')
    g.box(0, 4.1, room(4.8), long, 0.5, 10, '#e9e5dd')
    g.box(0, 11, room(4.2), long + 2, 0.45, 13, '#f0ede6')
    b.on('paint')
    for (let k = 0; k < 12; k++) {
      const a = -30.2 + k * 5.5
      b.finish(0.8)
      g.box(a - 2.75, 0, room(4), 0.4, 4.2, 8, '#e3dfd7')
      // inside each garage: lit walls, tool cabinets, screens
      b.finish(0.7, 0, 0.75)
      g.box(a, 0.02, room(4), 5.1, 0.02, 8, '#8d8f94')
      g.box(a, 0, room(7.6), 5.1, 4, 0.1, ['#e9e6e0', '#b3201a', '#1c4f8f', '#2b2c33'][k % 4])
      b.finish(0.4, 0.3)
      for (const e of [-1.9, 1.9]) g.box(a + e, 0, room(6.8), 0.9, 1.1, 0.6, k % 2 ? '#b3201a' : '#22242b')
      b.finish(0.3, 0, 2.4)
      g.box(a, 1.9, room(7.5), 1.6, 0.8, 0.05, '#7fb2d8')
      g.box(a, 3.85, room(3), 3.6, 0.06, 0.25, '#fff3d8')
      b.finish(0.06, 0.4, 0.12)
      g.box(a, 4.7, room(0.6), 5.3, 2.7, 0.1, '#3a4b5e')
      g.box(a, 8, room(0.6), 5.3, 2.7, 0.1, '#3a4b5e')
      b.finish(0.4, 0.6)
      g.box(a - 2.75, 4.6, room(0.5), 0.12, 6.4, 0.2, '#c9ccd1')
      if (k % 2) s.parked.push({ x: g.at(a, room(-1.2))[0], z: g.at(a, room(-1.2))[1], yaw: -g.yaw + c * 0.25, s: 1 })
    }
    b.finish(0.6)
    g.box(0, 7.5, room(0.3), long, 0.45, 0.8, '#e9e5dd')
    // fascia boards over the garage doors, read from the track
    for (let k = 0; k < 8; k++) {
      const [a, q] = [-28.8 + k * 8.2, k % 7]
      const [p1, p2] = [g.at(a - c * -4, room(-0.32)), g.at(a + c * -4, room(-0.32))]
      const v = 1 - (q + 1) / ROWS
      b.on('boards').quad([[p1[0], 4.05, p1[1]], [p2[0], 4.05, p2[1]], [p2[0], 4.95, p2[1]], [p1[0], 4.95, p1[1]]], '#ffffff', [[0.01, v], [0.99, v], [0.99, v + 1 / ROWS], [0.01, v + 1 / ROWS]])
    }
    b.on('paint')
    claim(-2, c, long, NEAR + 8)
    return true
  }
  const pitSide = [1, -1].find((c) => pits(c))
  for (const c of [1, -1]) if (c !== pitSide) stand(-1, c, 56, 10)
  // more stands on the outside of the corners people pay to sit at
  const corners: number[] = []
  for (let i = 0; i < n; i++) if (Math.abs(bend[i]) > 0.3 && Math.abs(bend[i]) >= Math.abs(bend[wrap(i - 1)]) && Math.abs(bend[i]) > Math.abs(bend[wrap(i + 1)]) && (!corners.length || i - corners[corners.length - 1] > 22)) corners.push(i)
  let built = 0
  for (const i of corners) if (built < 5 && [16, -16, 26, -26].some((o) => stand(i + o, -Math.sign(bend[i]), 30, 8))) built++

  /* ---------- barriers, fences and boards ---------- */
  const wallAt = set.street ? WALL + 0.9 : HALF + 9.4
  const run = (c: number, keep: (i: number) => boolean) => {
    for (let i = 0; i < n; i++) {
      if (!keep(i)) continue
      const o = c * wallAt
      const [g, h] = [from(i).at(0, o), from(i + 1).at(0, o)]
      const room = wallAt - 0.4 - HALF
      if (!clear(...g, room) || !clear(...h, room)) continue
      const [mx, mz, a, l] = [(g[0] + h[0]) / 2, (g[1] + h[1]) / 2, Math.atan2(h[1] - g[1], h[0] - g[0]), Math.hypot(h[0] - g[0], h[1] - g[1]) + 0.05]
      const hard = Math.abs(bend[i]) > 0.24 && Math.sign(bend[i]) === -c
      if (set.street) b.on('plaster').box(mx, -0.1, mz, l, 1.15, 0.3, '#cfcbc3', a)
      else {
        // three beams of steel on posts
        b.on('paint').finish(0.38, 0.85)
        for (const y of [0.15, 0.47, 0.79]) b.box(mx, y, mz, l, 0.24, 0.07, '#b4b7bd', a)
        b.box(g[0], -0.2, g[1], 0.12, 1.3, 0.14, '#7d8087', a)
      }
      const inner = [from(i).at(0, o - c * 0.24), from(i + 1).at(0, o - c * 0.24)]
      if (hard) {
        // bundled tyres behind a painted belt
        const [ti, tj] = [from(i).at(0, o - c * 0.62), from(i + 1).at(0, o - c * 0.62)]
        b.on('paint').finish(0.85)
        const m = place(0, 0, 0)
        for (let y = 0; y < 3; y++) for (const e of [0.25, 0.75]) b.add(new THREE.CylinderGeometry(0.34, 0.34, 0.3, 8, 1, y < 2), '#17171a', m.clone().setPosition(ti[0] + (tj[0] - ti[0]) * e, 0.12 + y * 0.32, ti[1] + (tj[1] - ti[1]) * e))
        const [q, w] = [from(i).at(0, o - c * 1.02), from(i + 1).at(0, o - c * 1.02)]
        b.finish(0.6).box((q[0] + w[0]) / 2, 0.18, (q[1] + w[1]) / 2, Math.hypot(w[0] - q[0], w[1] - q[1]) + 0.04, 0.62, 0.05, i % 4 < 2 ? '#c0281d' : '#ece8df', a)
      } else {
        const row = Math.floor(i / 4) % SIGNS.length
        const k = i % 4
        const [L, R] = c < 0 ? inner : [inner[1], inner[0]]
        const [u0, u1] = c < 0 ? [k / 4, (k + 1) / 4] : [1 - (k + 1) / 4, 1 - k / 4]
        const v = 1 - (row + 1) / ROWS
        b.on('boards').quad([[L[0], 0.06, L[1]], [R[0], 0.06, R[1]], [R[0], 1.02, R[1]], [L[0], 1.02, L[1]]], '#ffffff', [[u0, v], [u1, v], [u1, v + 1 / ROWS], [u0, v + 1 / ROWS]])
      }
      if (set.street || hard || Math.abs(bend[i]) > 0.14) {
        // catch fence, leaning back over the road at the top
        const lip = [from(i).at(0, o - c * 0.7), from(i + 1).at(0, o - c * 0.7)]
        b.on('fence').quad([[g[0], 1, g[1]], [h[0], 1, h[1]], [h[0], 3.5, h[1]], [g[0], 3.5, g[1]]], '#ffffff', [[i * 2, 1], [i * 2 + 2, 1], [i * 2 + 2, 3.5], [i * 2, 3.5]])
        b.quad([[g[0], 3.5, g[1]], [h[0], 3.5, h[1]], [lip[1][0], 4.2, lip[1][1]], [lip[0][0], 4.2, lip[0][1]]], '#ffffff', [[i * 2, 3.5], [i * 2 + 2, 3.5], [i * 2 + 2, 4.5], [i * 2, 4.5]])
        b.on('paint').finish(0.4, 0.75)
        if (i % 2) b.box(g[0], 1, g[1], 0.08, 2.5, 0.08, '#9a9da3', a)
        for (const y of [3.5]) b.box(mx, y, mz, l, 0.03, 0.03, '#c3c6cb', a)
      }
    }
  }
  for (const c of [-1, 1]) run(c, () => true)

  // gravel to catch whoever runs wide
  if (!set.street)
    for (const c of [-1, 1])
      for (let i = 0; i < n; i++) {
        if (![i - 7, i - 3, i, i + 3].some((k) => Math.abs(bend[wrap(k)]) > 0.26 && Math.sign(bend[wrap(k)]) === -c)) continue
        const [g, h] = [from(i), from(i + 1)]
        const far = HALF + 7.6
        if (!clear(...g.at(0, c * far), 7) || !clear(...h.at(0, c * far), 7)) continue
        const [p1, p2, p3, p4] = [g.at(0, c * (HALF + 1.7)), h.at(0, c * (HALF + 1.7)), h.at(0, c * far), g.at(0, c * far)]
        b.on('sand').quad([p1, p2, p3, p4].map(([x, z]) => [x, -0.05, z]), i % 2 ? '#cdb792' : '#c6af89')
      }

  // countdown boards before the hard stops, and marshals' posts after them
  for (const i of corners) {
    const c = -Math.sign(bend[i])
    ;[34, 24, 14].forEach((back, k) => {
      const g = from(i - back)
      const d = c * (HALF + 2.1)
      if (!clear(...g.at(0, d), 1.6)) return
      b.on('paint').finish(0.5, 0.4)
      g.box(0.06, 0, d, 0.06, 1.5, 0.06, '#8d9097')
      g.face(7, 0, 0.75, d, 0.95, 0.95, false, k)
    })
    const g = from(i + 7)
    const d = c * (wallAt + 1.9)
    const [x, z] = g.at(0, d)
    if (!clear(x, z, wallAt - HALF + 1) || wet(x, z) || !free(x, z, 3)) continue
    b.on('paint').finish(0.6)
    g.box(0, 0, d, 2.2, 1.7, 1.8, '#d8d4cb')
    g.box(0, 1.7, d, 2.4, 0.08, 2, '#e2632a')
    g.box(0, 3.4, d, 2.4, 0.08, 2, '#e2632a')
    for (const [p, q] of [[-1, -0.8], [1, -0.8], [-1, 0.8], [1, 0.8]]) g.box(p, 1.7, d + q, 0.07, 1.7, 0.07, '#8d9097')
    fans.push({ x, y: 1.78, z, yaw: -g.yaw + (c * Math.PI) / 2, s: 1 })
  }

  // footbridges over the straights
  let bridges = 0
  for (let i = Math.round(n * 0.12); i < n * 0.95 && bridges < 3; i += 9) {
    if ([-8, -4, 0, 4, 8].some((k) => Math.abs(bend[wrap(i + k)]) > 0.08)) continue
    const g = from(i)
    if (![-1, 1].every((c) => clear(...g.at(0, c * 13.4), 5) && !wet(...g.at(0, c * 15)) && free(...g.at(0, c * 14), 5))) continue
    b.on('plaster')
    for (const c of [-1, 1]) g.box(0, 0, c * 13.4, 2.6, 6.4, 1.8, '#d3cec5')
    g.box(0, 6.2, 0, 3, 0.4, 29, '#d3cec5')
    b.on('paint').finish(0.4, 0.5)
    g.box(0, 8.9, 0, 3.2, 0.12, 29, '#e9e6e0')
    for (let c = -14; c <= 14; c += 2) for (const e of [-1.45, 1.45]) g.box(e, 6.6, c, 0.08, 2.3, 0.08, '#8d9097')
    for (const [e, back] of [[-1.62, false], [1.62, true]] as const) {
      g.box(e * 0.96, 6.3, 0, 0.06, 1.75, 20, '#15131b')
      g.face(bridges ? bridges : 0, e, 6.3, 0, 14, 1.75, back)
    }
    for (const c of [-1, 1]) taken.push([...g.at(0, c * 14), 3])
    bridges++
    i += Math.round(n * 0.25)
  }

  landmark(s, clear)
}

const pair = (p: [number, number], y: number): [number, number, number] => [p[0], y, p[1]]

/** The nearest open ground, `room` metres clear all round, towards a side of the map. */
function open(s: Site, clear: (x: number, z: number, room: number) => boolean, toX: number, toZ: number, room: number) {
  const { t, wet, taken } = s
  let best: [number, number] | null = null
  let score = 1e9
  for (let x = -t.size * 1.3; x < t.size * 1.3; x += 9)
    for (let z = -t.size * 1.3; z < t.size * 1.3; z += 9) {
      const d = Math.hypot(x - toX * t.size, z - toZ * t.size)
      if (d >= score || !clear(x, z, room + 5) || taken.some((q) => Math.hypot(q[0] - x, q[1] - z) < room + (q[2] ?? 0) + 4)) continue
      if ([0, 1, 2, 3, 4, 5, 6, 7].some((k) => wet(x + Math.cos(k * 0.785) * room, z + Math.sin(k * 0.785) * room))) continue
      score = d
      best = [x, z]
    }
  if (best) taken.push([...best, room])
  return best
}

/** The thing you would photograph at each one. */
function landmark(s: Site, clear: (x: number, z: number, room: number) => boolean) {
  const { b, neon } = s
  if (s.where === 'singapore') {
    // three leaning towers under one long deck
    const at = open(s, clear, -0.1, -0.75, 44)
    if (at) {
      const [x, z] = at
      for (const k of [-1, 0, 1])
        for (const lean of [-1, 1]) {
          const [o, w, H] = [x + k * 26, 13, 74]
          const z0 = z + lean * 9
          const z1 = z + lean * 3.4
          b.on('faceC')
          for (const f of [-1, 1]) b.quad([[o - w / 2, 0, z0 + f * 3], [o + w / 2, 0, z0 + f * 3], [o + w / 2, H, z1 + f * 3], [o - w / 2, H, z1 + f * 3]].slice().sort(() => 0).map((p, i, all) => (f > 0 ? p : all[[1, 0, 3, 2][i]])), '#ffffff', [[0, 0], [1, 0], [1, 5.5], [0, 5.5]])
          b.on('plaster')
          for (const e of [-1, 1]) {
            const q = [[o + (e * w) / 2, 0, z0 + 3], [o + (e * w) / 2, 0, z0 - 3], [o + (e * w) / 2, H, z1 - 3], [o + (e * w) / 2, H, z1 + 3]]
            b.quad(e > 0 ? q : [q[1], q[0], q[3], q[2]], '#d9dbe2')
          }
        }
      const deck = new THREE.Shape([[-46, 0], [-38, -6.5], [36, -7], [50, -1], [50, 1], [36, 7], [-38, 6.5]].map(([u, v]) => new THREE.Vector2(u, v)))
      b.on('plaster').add(new THREE.ExtrudeGeometry(deck, { depth: 3, bevelEnabled: true, bevelSize: 1, bevelThickness: 1, bevelSegments: 2 }).rotateX(-Math.PI / 2), '#e8e8ee', place(x, 75, z))
      b.on('paint').finish(0.4, 0, 3.4)
      for (const e of [-1, 1]) b.box(x, 74.4, z + e * 7.6, 74, 0.5, 0.3, '#8fc4ff')
      for (let k = -4; k < 5; k++) b.box(x + k * 8, 79, z, 3, 0.4, 8, '#ffd9a0')
    }
    // and the big wheel
    const w = open(s, clear, 0.75, 0.45, 30)
    if (w) {
      const [x, z] = w
      b.on('paint').finish(0.4, 0.4, 0.5).add(new THREE.TorusGeometry(27, 0.5, 6, 64), '#dfe6f2', place(x, 31, z - 1)).add(new THREE.TorusGeometry(27, 0.5, 6, 64), '#dfe6f2', place(x, 31, z + 1))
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
  }
  if (s.where === 'abudhabi') {
    // the hotel under its glowing net
    const at = open(s, clear, 0.05, 0.15, 30) ?? open(s, clear, 0.6, 0.5, 30)
    if (at) {
      const [x, z] = at
      for (const [o, q] of [[-13, -4], [13, 4]]) {
        const g = new THREE.CylinderGeometry(9, 10, 19, 26, 1, true)
        const uv = g.getAttribute('uv')
        for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 4, uv.getY(i) * 1.5)
        b.on('faceC').add(g, '#ffffff', place(x + o, 9.5, z + q, 0, 0, 0, 1.35, 1, 0.75))
        b.on('plaster').add(new THREE.CylinderGeometry(9.3, 9.3, 0.8, 26), '#efeae2', place(x + o, 19.2, z + q, 0, 0, 0, 1.35, 1, 0.75))
      }
      const node = (i: number, k: number) => {
        const u = (i / 40) * Math.PI * 2
        const v = (k / 9) * 1.45
        const swell = 1 + 0.16 * Math.cos(u * 2)
        return [x + Math.cos(u) * Math.cos(v) * 34 * swell, 3 + Math.sin(v) * 25, z + Math.sin(u) * Math.cos(v) * 20]
      }
      for (let i = 0; i < 40; i++)
        for (let k = 0; k < 9; k++) {
          neon.push(...node(i, k), ...node(i + 1, k + 1), ...node(i + 1, k), ...node(i, k + 1))
          if ((i + k) % 2) neon.push(...node(i, k), ...node(i + 1, k))
        }
    }
  }
  if (s.where === 'austin') {
    // the red-veiled tower
    const at = open(s, clear, 0.1, 0.1, 13)
    if (at) {
      const [x, z] = at
      b.on('paint').finish(0.4, 0.2).add(new THREE.CylinderGeometry(1.7, 2.1, 46, 16), '#efece6', place(x, 23, z)).add(new THREE.CylinderGeometry(6, 4.2, 3, 24), '#efece6', place(x, 47, z)).add(new THREE.CylinderGeometry(6.4, 6.4, 0.4, 24), '#22242b', place(x, 49.6, z))
      b.finish(0.06, 0.3).add(new THREE.CylinderGeometry(5.8, 6, 2.4, 24, 1, true), '#33465a', place(x, 51, z))
      b.finish(0.35, 0.2)
      for (let k = -8; k <= 8; k++) {
        const u = k / 8
        const c = new THREE.QuadraticBezierCurve3(new THREE.Vector3(x + u * 5.6, 54, z - 5), new THREE.Vector3(x + u * 5, 30, z - 4.4), new THREE.Vector3(x + u * 15, 0, z - 14))
        b.add(new THREE.TubeGeometry(c, 14, 0.2, 6), '#b3201a')
      }
    }
  }
  if (s.where === 'monaco') {
    // the casino, copper domes and all
    const at = open(s, clear, 0.35, -0.8, 24)
    if (at) {
      const [x, z] = at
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
  }
}
