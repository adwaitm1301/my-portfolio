import * as THREE from 'three'
import { toCreasedNormals } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { Blocks } from './kit'
import { rng } from './rand'

const M = (x: number, y: number, z: number, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) =>
  new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(sx, sy, sz))

/** A side view, pushed out to a width with rounded edges. */
function slab(shape: THREE.Shape, width: number, round: number, bend?: (v: THREE.Vector3) => void) {
  const g = new THREE.ExtrudeGeometry(shape, { depth: width - round * 2, bevelEnabled: round > 0, bevelSize: round, bevelThickness: round, bevelOffset: -round, bevelSegments: 3, curveSegments: 7 })
  g.translate(0, 0, -(width - round * 2) / 2)
  if (bend) {
    const p = g.getAttribute('position')
    const v = new THREE.Vector3()
    for (let i = 0; i < p.count; i++) {
      bend(v.fromBufferAttribute(p, i))
      p.setXYZ(i, v.x, v.y, v.z)
    }
  }
  const out = toCreasedNormals(g, 0.75)
  g.dispose()
  return out
}
const path = (p: number[][]) => {
  const s = new THREE.Shape()
  s.moveTo(p[0][0], p[0][1])
  for (const q of p.slice(1)) {
    if (q.length === 4) s.quadraticCurveTo(q[0], q[1], q[2], q[3])
    else s.lineTo(q[0], q[1])
  }
  s.closePath()
  return s
}

const RUBBER = '#101012'
const GLASS = '#0a0d12'
const CHROME = '#c9ccd2'

/** One wheel, rolling along x. */
export function wheelShape(r = 0.33, w = 0.22) {
  const b = new Blocks()
  const roll = M(0, 0, 0, Math.PI / 2)
  b.finish(0.9, 0, -1).add(new THREE.CylinderGeometry(r, r, w, 22), RUBBER, roll)
  b.finish(0.28, 0.9, -1)
  for (const s of [-1, 1]) {
    b.add(new THREE.CylinderGeometry(r * 0.66, r * 0.62, 0.02, 20), '#8d9096', M(0, 0, s * w * 0.5, Math.PI / 2))
    b.add(new THREE.CylinderGeometry(r * 0.17, r * 0.17, 0.05, 10), CHROME, M(0, 0, s * (w * 0.5 + 0.012), Math.PI / 2))
  }
  b.finish(0.8, 0, -1)
  for (let k = 0; k < 5; k++) for (const s of [-1, 1]) b.add(new THREE.CircleGeometry(r * 0.13, 8), '#0c0c0e', M(Math.cos(k * 1.257) * r * 0.41, Math.sin(k * 1.257) * r * 0.41, s * (w * 0.5 + 0.0115), 0, s < 0 ? Math.PI : 0))
  return b
}

export type Kind = 'racer' | 'taxi' | 'auto' | 'bus' | 'sedan' | 'hatch'

/** Cars, facing +x. Leave the wheels off when something else will turn them. */
export function carShape(kind: Kind, color = '#b3261a', wheels = true) {
  const b = new Blocks()
  const wheel = (x: number, y: number, z: number, r = 0.33, w = 0.22) => {
    if (!wheels) return
    const g = wheelShape(r, w).geometry()
    const s = g.getAttribute('surf')
    const c = g.getAttribute('color')
    // keep each part's own finish while folding the wheel into the car
    const n = g.index!.count
    const parts = new Map<string, number[]>()
    for (let i = 0; i < n; i += 3) {
      const v = g.index!.getX(i)
      const key = `${s.getX(v)},${s.getY(v)},${c.getX(v)},${c.getY(v)},${c.getZ(v)}`
      if (!parts.has(key)) parts.set(key, [])
      parts.get(key)!.push(g.index!.getX(i), g.index!.getX(i + 1), g.index!.getX(i + 2))
    }
    for (const [key, idx] of parts) {
      const [ro, me, cr, cg, cb] = key.split(',').map(Number)
      const part = new THREE.BufferGeometry()
      for (const a of ['position', 'normal', 'uv']) part.setAttribute(a, g.getAttribute(a).clone())
      part.setIndex(idx)
      const flat = part.toNonIndexed()
      b.finish(ro, me, -1).add(flat, `#${new THREE.Color(cr, cg, cb).getHexString()}`, M(x, y, z))
    }
    g.dispose()
  }
  const lamp = (x: number, y: number, z: number, c: string, glow: number, sx = 0.05, sy = 0.1, sz = 0.2) =>
    b.finish(0.2, 0, glow).add(new THREE.SphereGeometry(1, 12, 8), c, M(x, y, z, 0, 0, 0, sx, sy, sz))

  if (kind === 'bus') {
    const red = '#a51d14'
    for (const x of [-2.9, 2.7]) for (const z of [-1.08, 1.08]) wheel(x, 0.5, z, 0.5, 0.3)
    b.finish(0.32, 0.1).add(slab(path([[-4.5, 0.45], [4.35, 0.45], [4.55, 0.5, 4.55, 1], [4.5, 3.9], [4.4, 4.35, 4, 4.38], [-4.2, 4.38], [-4.5, 4.38, -4.5, 4.05]]), 2.5, 0.14), red)
    b.finish(0.5).box(0, 2.36, 0, 9.06, 0.16, 2.53, '#efe3cc')
    b.finish(0.06, 0, -1).box(-0.1, 1.45, 0, 8.3, 0.82, 2.52, GLASS).box(-0.1, 2.95, 0, 8.3, 0.8, 2.52, GLASS).box(4.52, 1.3, 0, 0.06, 1, 2.1, GLASS).box(4.5, 2.95, 0, 0.07, 0.8, 2.1, GLASS)
    b.finish(0.4, 0.1)
    for (let x = -3.6; x < 4; x += 1.22) b.box(x, 1.4, 0, 0.1, 0.92, 2.545, red).box(x, 2.9, 0, 0.1, 0.9, 2.545, red)
    b.finish(0.5, 0, 1.6).box(4.56, 2.44, 0, 0.05, 0.36, 1.5, '#ffb347')
    for (const z of [-0.95, 0.95]) {
      lamp(4.54, 0.86, z, '#fff0cf', 5, 0.06, 0.13, 0.17)
      lamp(-4.5, 1, z, '#e00a04', 0.9, 0.05, 0.16, 0.1)
    }
    return b
  }

  if (kind === 'auto') {
    wheel(1.02, 0.24, 0, 0.24, 0.12)
    for (const z of [-0.56, 0.56]) wheel(-0.78, 0.24, z, 0.24, 0.13)
    const black = '#15161a'
    b.finish(0.35, 0.1).add(slab(path([[-1.32, 0.34], [0.05, 0.3], [0.62, 0.36], [1.05, 0.5, 1.18, 0.42], [1.36, 0.62, 1.2, 1.04], [1.02, 1.12], [0.86, 0.62, 0.6, 0.52], [0.1, 0.5], [0, 0.86], [-1.2, 0.94], [-1.42, 0.8, -1.32, 0.34]]), 1.3, 0.07), black)
    b.finish(0.62).add(slab(path([[1.06, 1.1], [0.88, 1.66, 0.62, 1.76], [-0.2, 1.86], [-1.12, 1.78, -1.3, 1.5], [-1.38, 0.92], [-1.26, 0.92], [-1.2, 1.42], [-1.06, 1.68, -0.2, 1.76], [0.56, 1.68], [0.78, 1.6, 0.98, 1.08]]), 1.36, 0.05), '#e0a312')
    b.finish(0.6).box(-0.5, 0.72, 0, 0.5, 0.2, 1.1, '#5a2020').box(-0.98, 0.82, 0, 0.14, 0.52, 1.1, '#5a2020').box(0.32, 0.56, 0, 0.36, 0.26, 0.6, '#26262c')
    b.finish(0.05, 0, -1).add(new THREE.BoxGeometry(0.03, 0.58, 1.14), GLASS, M(0.93, 1.38, 0, 0, 0, 0.36))
    b.finish(0.9, 0, -1).box(-1.31, 1.02, 0, 0.03, 0.36, 0.8, '#1c1c20')
    lamp(1.24, 0.84, 0, '#fff0cf', 5, 0.07, 0.11, 0.11)
    for (const z of [-0.54, 0.54]) lamp(-1.38, 0.6, z, '#e00a04', 0.9, 0.04, 0.09, 0.07)
    return b
  }

  const fast = kind === 'racer'
  const cab = kind === 'taxi'
  const tall = kind === 'hatch'
  const R = fast ? 0.35 : tall ? 0.3 : 0.33
  const [front, rear] = fast ? [1.32, -1.3] : tall ? [1.14, -1.1] : [1.28, -1.24]
  for (const x of [front, rear]) for (const z of [-0.74, 0.74]) wheel(x, R, z * (tall ? 0.93 : 1), R, fast ? 0.28 : 0.2)

  // a proper car is widest at the hips, narrower at the ends and on top
  const waist = (v: THREE.Vector3) => {
    const end = Math.max(0, Math.abs(v.x) - (tall ? 1.05 : 1.35)) / 0.75
    v.z *= 1 - end * end * 0.13 - Math.max(0, v.y - 0.55) * 0.1
  }
  const side = new THREE.Shape()
  const base = fast ? 0.17 : 0.24
  const gap = R + 0.055
  side.moveTo(tall ? -1.68 : -2, base + 0.06)
  side.lineTo(rear - gap, base)
  side.absarc(rear, R, gap, Math.PI, 0, true)
  side.lineTo(front - gap, base)
  side.absarc(front, R, gap, Math.PI, 0, true)
  if (fast) {
    side.lineTo(2.12, base)
    side.quadraticCurveTo(2.26, 0.34, 2.1, 0.47)
    side.bezierCurveTo(1.7, 0.72, 1.3, 0.76, 0.85, 0.79)
    side.lineTo(-1.1, 0.88)
    side.quadraticCurveTo(-1.8, 0.96, -2.06, 0.9)
    side.quadraticCurveTo(-2.18, 0.6, -2, base + 0.06)
  } else if (tall) {
    side.lineTo(1.68, base + 0.04)
    side.quadraticCurveTo(1.8, 0.45, 1.75, 0.7)
    side.quadraticCurveTo(1.66, 0.86, 1.42, 0.92)
    side.lineTo(0.94, 1.0)
    side.lineTo(-1.6, 1.04)
    side.quadraticCurveTo(-1.8, 1.0, -1.78, 0.8)
    side.quadraticCurveTo(-1.8, 0.5, -1.68, base + 0.06)
  } else {
    side.lineTo(1.98, base + 0.04)
    side.quadraticCurveTo(2.1, 0.45, 2.03, 0.66)
    side.quadraticCurveTo(1.95, 0.8, 1.6, 0.84)
    side.lineTo(0.92, 0.92)
    side.lineTo(-1.45, 0.96)
    side.quadraticCurveTo(-1.98, 0.95, -2.05, 0.8)
    side.quadraticCurveTo(-2.12, 0.5, -2, base + 0.06)
  }
  const body = cab ? '#0c0d10' : color
  b.finish(cab ? 0.16 : 0.22, fast || !cab ? 0.25 : 0).add(slab(side, fast ? 1.88 : tall ? 1.62 : 1.74, 0.1, waist), body)
  b.finish(0.9, 0, -1).box(0, 0.26, 0, tall ? 2.7 : 3.1, 0.4, tall ? 1.2 : 1.3, '#0a0a0c')

  const pinch = (from: number, k: number) => (v: THREE.Vector3) => void (v.z *= 1 - Math.max(0, v.y - from) * k)
  const roof = cab ? '#e6a70f' : body
  // windscreen foot, roof front, roof back, rear window foot
  const c = fast
    ? [[0.78, 0.76], [-0.08, 1.2], [-0.82, 1.21], [-1.72, 0.9]]
    : tall
      ? [[0.98, 0.98], [0.34, 1.5], [-1.3, 1.52], [-1.68, 1.02]]
      : [[0.88, 0.9], [0.2, 1.42], [-0.98, 1.44], [-1.56, 0.94]]
  const wide = fast ? 1.56 : tall ? 1.42 : 1.5
  const low = c[0][1]
  const lean = 0.42
  b.finish(0.04, 0, -1).add(slab(path([c[0], [c[1][0] + 0.18, c[1][1] - 0.05, c[1][0], c[1][1]], c[2], [c[2][0] - 0.2, c[2][1] - 0.04, c[3][0], c[3][1]]]), wide, 0.07, pinch(low, lean)), GLASS)
  const top = c[1][1]
  b.finish(cab ? 0.35 : 0.22, cab ? 0 : 0.25).add(
    slab(path([[c[1][0] + 0.14, top - 0.075], [c[1][0] - 0.02, top + 0.035, c[1][0] - 0.3, top + 0.045], [c[2][0] + 0.2, c[2][1] + 0.04], [c[2][0] - 0.06, c[2][1] + 0.02, c[2][0] - 0.2, c[2][1] - 0.1]]), wide + 0.03, 0.05, pinch(low, lean)),
    roof,
  )
  const bar = (p: number[], q: number[], t: number, paint: string) => {
    const l = Math.hypot(q[0] - p[0], q[1] - p[1])
    for (const s of [-1, 1]) {
      const z = (y: number) => s * (wide / 2 - 0.012) * (1 - Math.max(0, y - low) * lean)
      const tilt = Math.atan2(z(q[1]) - z(p[1]), l)
      b.add(new THREE.BoxGeometry(l, t, 0.05), paint, new THREE.Matrix4().multiplyMatrices(M((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (z(p[1]) + z(q[1])) / 2, 0, 0, Math.atan2(q[1] - p[1], q[0] - p[0])), M(0, 0, 0, 0, -tilt)))
    }
  }
  b.finish(0.25, 0.1)
  bar([c[0][0] - 0.02, c[0][1]], [c[1][0] + 0.02, c[1][1] - 0.02], 0.075, body)
  bar([c[3][0] + 0.1, c[3][1]], [c[2][0] - 0.05, c[2][1] - 0.03], fast ? 0.2 : 0.13, body)
  const mid = (c[1][0] + c[2][0]) / 2 + 0.02
  bar([mid, low], [mid, top], 0.07, body)

  const half = (fast ? 1.88 : tall ? 1.62 : 1.74) / 2
  b.finish(0.9, 0, -1)
  for (const s of [-1, 1]) for (const x of fast ? [0.62, -0.72] : tall ? [0.7, -0.26, -1.0] : [0.74, -0.3, -1.02]) b.box(x, base + 0.12, s * (half - 0.022), 0.012, low - base - 0.16, 0.05, '#050506')
  b.finish(0.25, 0.9, -1)
  for (const s of [-1, 1]) for (const x of fast ? [-0.5] : [-0.12, -0.86]) b.box(x, low - 0.13, s * (half - 0.01), 0.17, 0.025, 0.04, CHROME)
  b.finish(0.3, 0.1)
  for (const s of [-1, 1]) b.add(new THREE.SphereGeometry(1, 10, 8), body, M(c[0][0] - 0.12, low + 0.1, s * (half + 0.06), 0, 0, 0, 0.07, 0.075, 0.11))
  for (const s of [-1, 1]) {
    lamp(fast ? 2.0 : tall ? 1.72 : 2.01, fast ? 0.5 : tall ? 0.7 : 0.62, s * (fast ? 0.56 : 0.58), '#fff0cf', 5, fast ? 0.1 : 0.06, fast ? 0.05 : 0.105, fast ? 0.2 : 0.13)
    lamp(fast ? -2.09 : tall ? -1.76 : -2.045, fast ? 0.76 : tall ? 0.86 : 0.72, s * (fast ? 0.52 : 0.62), '#e00a04', 0.9, 0.04, fast ? 0.04 : 0.1, fast ? 0.26 : 0.1)
  }
  if (fast) {
    b.finish(0.55, 0, -1).box(2.14, 0.2, 0, 0.12, 0.13, 1.3, '#0b0b0d').box(-2.08, 0.24, 0, 0.12, 0.2, 1.3, '#0b0b0d')
    b.finish(0.4, 0.2, -1).box(-1.92, 1.2, 0, 0.36, 0.035, 1.72, '#111114').box(-1.86, 0.92, 0.52, 0.2, 0.3, 0.03, '#111114').box(-1.86, 0.92, -0.52, 0.2, 0.3, 0.03, '#111114')
    for (const s of [-1, 1]) b.box(-1.92, 1.12, s * 0.86, 0.4, 0.2, 0.03, '#111114')
    b.finish(0.25, 0.8, -1)
    for (const s of [-1, 1]) b.add(new THREE.CylinderGeometry(0.055, 0.055, 0.14, 10), CHROME, M(-2.13, 0.33, s * 0.36, 0, 0, Math.PI / 2))
  } else {
    const [nose, tail] = tall ? [-0.29, 0.28] : [0, 0]
    b.finish(0.22, cab ? 0.95 : 0.2, -1).box(2.05 + nose, 0.33, 0, 0.12, 0.12, tall ? 1.4 : 1.5, cab ? CHROME : '#1a1b20').box(-2.07 + tail, 0.35, 0, 0.12, 0.12, tall ? 1.4 : 1.5, cab ? CHROME : '#1a1b20')
    b.finish(0.4, 0.6, -1).box(2.045 + nose, 0.52, 0, 0.03, 0.2, 0.86, '#17181c')
    for (let k = 0; k < 4; k++) b.finish(0.25, 0.9, -1).box(2.062 + nose, 0.54 + k * 0.045, 0, 0.012, 0.014, 0.84, CHROME)
    b.finish(0.5, 0, -1).box(-2.09 + tail, 0.52, 0, 0.02, 0.13, 0.52, cab ? '#e8b51c' : '#eceae4')
  }
  if (cab) {
    b.finish(0.4, 0, 1.5).box(-0.25, 1.49, 0, 0.16, 0.15, 0.62, '#ffcf52')
    b.finish(0.5, 0, -1).box(-0.25, 1.47, 0, 0.26, 0.03, 0.7, '#101010')
    b.finish(0.35)
    for (const s of [-1, 1]) b.box(-0.2, 0.66, s * (half - 0.024), 2.1, 0.045, 0.05, '#e6a70f')
  }
  return b
}

/** Somebody out for a walk. Clothes take the tint, skin and hair keep theirs. */
export function personShape() {
  const b = new Blocks()
  const cap = (r: number, l: number) => new THREE.CapsuleGeometry(r, l, 1, 6)
  b.finish(0.85, 0, -1)
  for (const s of [-1, 1]) {
    b.add(cap(0.075, 0.66), '#2a3040', M(s * 0.04, 0.43, s * 0.09, 0, 0, s * 0.16))
    b.box(s * -0.02 + 0.05, 0, s * 0.09, 0.25, 0.07, 0.1, '#1a1512')
  }
  b.finish(0.9).add(new THREE.CylinderGeometry(0.19, 0.155, 0.6, 8, 1, true), '#ffffff', M(0, 1.13, 0, 0, 0, 0, 0.72, 1, 1.1))
  b.add(new THREE.SphereGeometry(0.19, 8, 4), '#ffffff', M(0, 1.42, 0, 0, 0, 0, 0.72, 0.42, 1.1))
  for (const s of [-1, 1]) b.add(cap(0.052, 0.26), '#ffffff', M(-s * 0.03, 1.29, s * 0.235, s * -0.1, 0, -s * 0.18))
  b.finish(0.7, 0, -1)
  for (const s of [-1, 1]) b.add(cap(0.04, 0.24), '#7c4f35', M(-s * 0.02 + 0.03, 1.0, s * 0.262, 0, 0, s * 0.25))
  b.add(new THREE.CylinderGeometry(0.055, 0.06, 0.12, 8), '#7c4f35', M(0, 1.52, 0))
  b.add(new THREE.SphereGeometry(0.115, 9, 6), '#8a5a3d', M(0.01, 1.66, 0, 0, 0, 0, 1, 1.15, 0.9))
  b.add(new THREE.SphereGeometry(0.122, 9, 4, 0, 6.3, 0, 1.7), '#120d0b', M(-0.015, 1.68, 0, 0, 0, 0.35, 1, 1.15, 0.95))
  return b
}

/** A coconut palm: leaning trunk, heavy drooping fronds. Fewer of them, in fewer pieces, will do from far off. */
export function palmShape(seed: number, n = 15, seg = 6) {
  const r = rng(seed)
  const b = new Blocks('plaster')
  const tip = new THREE.Vector3(0.9 + r() * 0.8, 8.4, (r() - 0.5) * 0.9)
  const curve = new THREE.QuadraticBezierCurve3(new THREE.Vector3(), new THREE.Vector3(0.1, 5, 0), tip)
  b.add(new THREE.TubeGeometry(curve, seg > 3 ? 10 : 4, 0.2, seg > 3 ? 8 : 4), '#8a7762', undefined, (v) => {
    const k = 1 - (v.y / 9) * 0.4
    const c = curve.getPoint(Math.min(1, Math.max(0, v.y / 8.4)))
    v.x = c.x + (v.x - c.x) * k
    v.z = c.z + (v.z - c.z) * k
  })
  b.on('frond')
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 * 1.618 * 2 + r() * 0.3
    const lift = 0.9 - (i / n) * 1.25
    const L = 3.7 + r() * 0.9
    const dir = [Math.cos(a), Math.sin(a)]
    const pts = Array.from({ length: seg + 1 }, (_, k) => {
      const t = k / seg
      const out = L * (t - 0.12 * t * t)
      return [tip.x + dir[0] * out, tip.y + lift * out * (1 - t * 0.35) - 2.5 * t * t, tip.z + dir[1] * out]
    })
    for (let k = 0; k < seg; k++)
      for (const s of [-1, 1]) {
        const w = 0.95 * Math.sqrt(15 / n)
        const o = (p: number[]) => [p[0] - dir[1] * s * w, p[1] - 0.42, p[2] + dir[0] * s * w]
        const u = 0.5 + s * 0.5
        const quad = [pts[k], pts[k + 1], o(pts[k + 1]), o(pts[k])]
        const uv = [[0.5, k / seg], [0.5, (k + 1) / seg], [u, (k + 1) / seg], [u, k / seg]]
        b.quad(quad, '#ffffff', uv)
      }
  }
  return b
}

/** A broad street tree: real branches under a cloud of leaf cards. A few big cards on a plain trunk will do from far off. */
export function treeShape(seed: number, cards = 26, big = 1) {
  const r = rng(seed)
  const b = new Blocks('plaster')
  const close = big === 1
  b.add(new THREE.CylinderGeometry(0.13, 0.22, close ? 2.3 : 3.4, close ? 8 : 4), '#6b5847', M(0, close ? 1.15 : 1.7, 0))
  for (let k = 0; k < (close ? 4 : 0); k++) {
    const a = k * 1.6 + r()
    b.add(new THREE.CylinderGeometry(0.05, 0.1, 1.7, 6), '#6b5847', M(Math.cos(a) * 0.5, 2.8, Math.sin(a) * 0.5, Math.sin(a) * 0.62, 0, -Math.cos(a) * 0.62))
  }
  b.on('leaf')
  const mid = new THREE.Vector3(0, 3.9, 0)
  const n = new THREE.Vector3()
  for (let i = 0; i < cards; i++) {
    const t = Math.acos(1 - 1.55 * ((i + 0.5) / cards))
    const a = i * 2.4 + r() * 0.5
    const d = 0.75 + r() * 0.65
    const g = new THREE.PlaneGeometry((2.5 + r() * 0.7) * big, (2.5 + r() * 0.7) * big)
    g.applyMatrix4(M(Math.sin(t) * Math.cos(a) * d * 1.25, 3.9 + Math.cos(t) * d, Math.sin(t) * Math.sin(a) * d * 1.25, r() * 3, r() * 3, r() * 3))
    const p = g.getAttribute('position')
    const q = g.getAttribute('normal')
    for (let k = 0; k < 4; k++) {
      n.fromBufferAttribute(p, k).sub(mid).normalize()
      q.setXYZ(k, n.x, n.y * 0.8 + 0.25, n.z)
    }
    // darker towards the inside
    b.add(g, `hsl(0, 0%, ${Math.round(62 + d * 26)}%)`)
  }
  return b
}
export { M as place, slab, path }
