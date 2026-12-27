import * as THREE from 'three'
import type { Blocks } from '../shared/kit'
import { place } from '../shared/models'
import { rng } from '../shared/rand'
import * as C from './city'

/** The handcarts on the pavement: tea, vada pav, fruit and green coconuts. */
export function stalls(b: Blocks, list: C.Stall[]) {
  const r = rng(17)
  for (const s of list) {
    const [c, n] = [Math.cos(s.a), Math.sin(s.a)]
    // forward is where the customers stand, left runs along the cart
    const at = (f: number, l: number, y: number, rx = 0, rz = 0, sx = 1, sy = 1, sz = 1) => place(s.x + c * f - n * l, y, s.z + n * f + c * l, rx, -s.a, rz, sx, sy, sz)
    const box = (f: number, l: number, y: number, w: number, h: number, d: number, color: string) => b.add(new THREE.BoxGeometry(w, h, d).translate(0, h / 2, 0), color, at(f, l, y))
    b.on('paint').finish(0.8, 0, -1)
    const wood = ['#7a5230', '#2f6b8a', '#8a3b2c'][Math.floor(r() * 3)]
    box(0, 0, 0.72, 0.86, 0.08, 1.8, '#8b6239')
    box(0.4, 0, 0.46, 0.04, 0.28, 1.76, wood)
    box(-0.4, 0, 0.46, 0.04, 0.28, 1.76, wood)
    for (const f of [-0.36, 0.36]) for (const l of [-0.8, 0.8]) box(f, l, 0.1, 0.06, 0.64, 0.06, '#5b3f25')
    // bicycle wheels at each end, chocked with half a brick
    for (const f of [-0.45, 0.45])
      for (const l of [-0.5, 0.5]) b.finish(0.7, 0.2, -1).add(new THREE.TorusGeometry(0.25, 0.022, 5, 16), '#18181b', at(f, l, 0.37, 0, 0).multiply(new THREE.Matrix4().makeRotationY(Math.PI / 2))).add(new THREE.CylinderGeometry(0.03, 0.03, 0.05, 6), '#8d9096', at(f, l, 0.37, 0, Math.PI / 2))
    b.finish(0.85, 0, -1)
    const cover = (color: string, stripe: string) => {
      for (const f of [-0.38, 0.38]) for (const l of [-0.86, 0.86]) box(f, l, 0.78, 0.035, 1.3, 0.035, '#4c4f55')
      for (let k = 0; k < 6; k++) b.add(new THREE.BoxGeometry(1.3, 0.03, 0.35), k % 2 ? color : stripe, at(0.1, -0.87 + k * 0.35, 2.1, 0, -0.16))
      for (let k = 0; k < 6; k++) b.add(new THREE.BoxGeometry(0.02, 0.2, 0.35), k % 2 ? stripe : color, at(0.745, -0.87 + k * 0.35, 1.9))
    }
    if (s.kind === 'chai') {
      cover('#2b5f9e', '#e9e2d2')
      // stove, kettle, and glasses in their wire carrier
      box(-0.05, -0.45, 0.8, 0.42, 0.16, 0.42, '#3a3b40')
      b.finish(0.3, 0.75, -1).add(new THREE.CylinderGeometry(0.15, 0.19, 0.24, 12), '#b4b7bd', at(-0.05, -0.45, 1.1)).add(new THREE.SphereGeometry(0.15, 10, 5, 0, 6.3, 0, 1.57), '#c6c9ce', at(-0.05, -0.45, 1.22, 0, 0, 1, 0.55, 1)).add(new THREE.CylinderGeometry(0.018, 0.03, 0.22, 6), '#b4b7bd', at(0.17, -0.45, 1.16, 0, -0.9))
      b.add(new THREE.TorusGeometry(0.11, 0.012, 5, 10, Math.PI), '#5b5d63', at(-0.05, -0.45, 1.25))
      b.finish(0.25, 0, 0.25)
      for (let k = 0; k < 8; k++) b.add(new THREE.CylinderGeometry(0.032, 0.026, 0.085, 7), '#b9682c', at(0.18 - (k % 2) * 0.12, 0.1 + (k >> 1) * 0.12, 0.845))
      for (const [l, col] of [[0.62, '#c7472f'], [0.76, '#d9b13b']] as const) b.finish(0.4, 0.1, -1).add(new THREE.CylinderGeometry(0.075, 0.075, 0.24, 9), col, at(-0.18, l, 0.92))
    } else if (s.kind === 'vada') {
      cover('#e3a51c', '#c0301f')
      // a glass case full of vadas, and the pan they came out of
      b.finish(0.08, 0.1, -1).box(s.x + c * 0.18 + n * 0.42, 1.2, s.z + n * 0.18 - c * 0.42, 0.44, 0.02, 0.74, '#d8dde2', s.a)
      for (const f of [-0.02, 0.38]) for (const l of [-0.78, -0.06]) box(f, l, 0.8, 0.025, 0.41, 0.025, '#c6c9ce')
      b.finish(0.8, 0, 0.12)
      for (let k = 0; k < 14; k++) b.add(new THREE.SphereGeometry(0.058, 7, 5), k % 3 ? '#c98a2a' : '#b9741f', at(0.05 + (k % 3) * 0.12, -0.7 + (k % 5) * 0.14, 0.85 + (k > 9 ? 0.08 : 0)))
      b.finish(0.4, 0.6, -1).add(new THREE.SphereGeometry(0.27, 14, 6, 0, 6.3, 1.9, 1.24), '#2a2b2f', at(-0.05, 0.45, 1.06))
      b.finish(0.2, 0, 0.2).add(new THREE.CircleGeometry(0.235, 14).rotateX(-Math.PI / 2), '#d99a35', at(-0.05, 0.45, 0.985))
    } else if (s.kind === 'fruit') {
      // no roof, just an umbrella that has seen better days
      const heap = (f: number, l: number, color: string, size: number, n: number) => {
        b.finish(0.55, 0, 0.06)
        for (let k = 0; k < n; k++) {
          const ring = k < n * 0.55 ? 0 : k < n * 0.85 ? 1 : 2
          const [t, q] = [k * 2.4, [0.15, 0.09, 0.02][ring] + r() * 0.03]
          b.add(new THREE.SphereGeometry(size, 7, 5), color, at(f + Math.cos(t) * q, l + Math.sin(t) * q * 1.1, 0.83 + ring * size * 1.45, r() * 3, r() * 3, 1, 0.9, 1.1))
        }
      }
      for (const [f, l, col] of [[0.2, -0.62, '#e89a1c'], [0.2, -0.2, '#d8431f'], [0.2, 0.22, '#e6b422'], [0.2, 0.64, '#7da52e'], [-0.2, -0.62, '#e2701a'], [-0.2, -0.2, '#a8c13c'], [-0.2, 0.22, '#b3261f'], [-0.2, 0.64, '#eab63a']] as const) heap(f, l, col, 0.052, 13)
      b.finish(0.6, 0.3, -1).add(new THREE.CylinderGeometry(0.02, 0.02, 2.3, 6), '#55585e', at(-0.42, 0.05, 1.3))
      b.finish(0.9, 0, -1).add(new THREE.ConeGeometry(1.15, 0.34, 8, 1, true), ['#c23a2c', '#2d7a5a', '#3868a8'][Math.floor(r() * 3)], at(-0.3, 0.05, 2.42)).add(new THREE.ConeGeometry(1.14, 0.33, 8, 1, true).scale(-1, 1, 1), '#8d3a30', at(-0.3, 0.05, 2.415))
    } else {
      cover('#2f7d4f', '#efe6cf')
      b.finish(0.6, 0, -1)
      for (let k = 0; k < 26; k++) {
        const row = k < 14 ? 0 : k < 22 ? 1 : 2
        const j = row === 0 ? k : row === 1 ? k - 14 : k - 22
        const wide = [7, 4, 2][row]
        b.add(new THREE.SphereGeometry(0.125, 9, 7), ['#5f8c2f', '#6f9a38', '#7d8a34'][k % 3], at(-0.14 + (Math.floor(j / wide) * 0.26), -0.78 + row * 0.13 + (j % wide) * 0.25, 0.9 + row * 0.2, 0, r() * 0.6 - 0.3, 1, 1.12, 1))
      }
      // the ones that have been drunk
      b.finish(0.9, 0, -1).add(new THREE.CylinderGeometry(0.2, 0.16, 0.34, 9, 1, true), '#3f6fa0', at(-0.25, 1.18, 0.28))
    }
  }
}

/** The watchman's hut has a chair nobody sits on. */
export function chair(b: Blocks) {
  const h = C.HUT
  b.on('paint').finish(0.7, 0, -1).box(h.x + 0.2, 0.1, h.z + 1.6, 0.4, 0.42, 0.4, '#2f5f94').box(h.x + 0.38, 0.5, h.z + 1.6, 0.05, 0.42, 0.4, '#2f5f94')
}
