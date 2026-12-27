import * as THREE from 'three'
import type { Blocks } from './kit'
import { place } from './models'
import type { Rand } from './rand'

export interface House {
  x: number
  z: number
  w: number
  d: number
  h: number
  kind: string
  tone: number
}

const deco = ['#fff0d6', '#ffe0c2', '#dfe9d8', '#ffd3bd', '#fff3c9']
const plain = ['#e8bda2', '#d9b7ae', '#ecd2a6', '#c9bcc4', '#e2c6b0', '#c4ccd6']

/** One building, with a row of Mumbai shops along the street if it has them. Ledges, tanks and the like go in `t`, which can be left out from far away. */
export function house(b: Blocks, h: House, r: Rand, shops: boolean, t: Blocks = b) {
  const deck = !shops ? 0.4 : h.kind === 'tower' ? 5.2 : 4.1
  const rows = Math.max(1, Math.round((h.h - deck) / 3.2))
  const top = deck + rows * 3.2
  const tone = h.kind === 'deco' ? deco[h.tone % 5] : h.kind === 'tower' ? ['#ffffff', '#ffe9da', '#dfe8ff'][h.tone % 3] : plain[h.tone % 6]
  const glass = h.kind === 'tower' && h.tone % 5 < 3
  const skin = h.kind === 'deco' ? 'faceA' : glass ? 'faceC' : 'faceB'
  const [x1, x2, z1, z2] = [h.x - h.w / 2, h.x + h.w / 2, h.z - h.d / 2, h.z + h.d / 2]
  const wall = (p: number[], q: number[], y1: number, y2: number, u: number, v: number, u0: number, v0: number) => {
    b.quad([[p[0], y1, p[1]], [q[0], y1, q[1]], [q[0], y2, q[1]], [p[0], y2, p[1]]], tone, [[u0, v0], [u0 + u, v0], [u0 + u, v0 + v], [u0, v0 + v]])
  }
  const sides: [number[], number[], number][] = [
    [[x1, z2], [x2, z2], h.w],
    [[x2, z1], [x1, z1], h.w],
    [[x2, z2], [x2, z1], h.d],
    [[x1, z1], [x1, z2], h.d],
  ]
  for (const [p, q, n] of sides) {
    const cols = Math.max(1, Math.round(n / 3.2))
    b.on(skin)
    // a different corner of the picture for every wall, so no two look alike
    wall(p, q, deck, top, cols / 4, rows / 4, Math.floor(r() * 4) / 4, Math.floor(r() * 4) / 4)
    if (!shops) continue
    b.on('shops')
    const many = Math.max(1, Math.round(n / 4.4))
    const keep = '#ffffff'
    const u0 = Math.floor(r() * 8) / 8
    b.quad([[p[0], 0, p[1]], [q[0], 0, q[1]], [q[0], deck - 0.35, q[1]], [p[0], deck - 0.35, p[1]]], keep, [[u0, 0], [u0 + many / 8, 0], [u0 + many / 8, 1], [u0, 1]])
  }
  b.on('plaster').quad([[x1, top + 0.12, z1], [x2, top + 0.12, z1], [x2, top + 0.12, z2], [x1, top + 0.12, z2]], '#8d8279')
  b.box(h.x - h.w * 0.2, top, h.z + h.d * 0.12, 3, 2.7, 3.2, tone)
  if (shops) b.box(h.x, deck - 0.4, h.z, h.w + 1.7, 0.4, h.d + 1.7, tone)
  if (h.kind === 'deco') {
    // the stepped fin over the door
    b.box(x1 + 0.1, deck, h.z, 0.9, rows * 3.2 + 2.6, 1.7, '#fff6e6').box(x1 + 0.1, deck, h.z - 1.15, 0.7, rows * 3.2 + 1.6, 0.6, '#fff6e6').box(x1 + 0.1, deck, h.z + 1.15, 0.7, rows * 3.2 + 1.6, 0.6, '#fff6e6')
  }
  t.on('plaster')
  if (!shops) t.box(h.x, deck - 0.4, h.z, h.w + 0.4, 0.4, h.d + 0.4, tone)
  if (h.kind === 'deco') {
    for (let y = deck + 3.2; y < top + 0.1; y += 3.2) t.box(h.x, y - 0.24, h.z, h.w + 0.8, 0.22, h.d + 0.8, '#fff6e6')
  } else if (!glass)
    for (let y = deck + 3.2; y < top; y += 3.2) for (const s of [-1, 1]) t.box(h.x + s * (h.w / 2 + 0.3), y - 0.16, h.z, 0.62, 0.16, h.d * 0.94, '#e9ddcf')
  // roof: parapet, stair room, tanks, a dish or a mast
  for (const s of [-1, 1]) t.box(h.x + s * (h.w / 2 - 0.12), top, h.z, 0.24, 1, h.d, tone).box(h.x, top, h.z + s * (h.d / 2 - 0.12), h.w, 1, 0.24, tone)
  t.on('paint').finish(0.5)
  for (let k = 0; k < 1 + (h.tone % 2); k++) t.add(new THREE.CylinderGeometry(0.72, 0.78, 1.5, 14), '#0f1013', place(h.x + h.w * 0.22, top + 1.4, h.z - h.d * 0.2 + k * 1.8)).add(new THREE.CylinderGeometry(0.3, 0.72, 0.3, 14), '#0f1013', place(h.x + h.w * 0.22, top + 2.3, h.z - h.d * 0.2 + k * 1.8))
  if (h.kind === 'tower') {
    b.on('paint').finish(0.4, 0.8).add(new THREE.CylinderGeometry(0.04, 0.1, 8, 4, 1, true), '#6a6c72', place(h.x - h.w * 0.2, top + 6.6, h.z + h.d * 0.12))
    b.finish(0.4, 0, 8).box(h.x - h.w * 0.2, top + 10.55, h.z + h.d * 0.12, 0.28, 0.28, 0.28, '#ff2412')
  }
}
