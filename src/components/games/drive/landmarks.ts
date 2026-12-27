import * as THREE from 'three'
import { house } from '../shared/house'
import type { Blocks } from '../shared/kit'
import { path, place, slab } from '../shared/models'
import { rng } from '../shared/rand'
import * as C from './city'
import { board } from './station'

/* South Mumbai, squeezed to fit: the sights people steer by. */

const STONE = '#c9a878'
const WHITE = '#f3efe6'

export function buildLandmarks(b: Blocks, scene: THREE.Scene, font: string) {
  const sign = (lines: string[], x: number, y: number, z: number, yaw: number, w: number, h: number) => {
    const m = board(font, lines, w, h, '#16323f', '#fff5e2')
    m.position.set(x, y, z)
    m.rotation.y = yaw
    scene.add(m)
  }

  // the name over the old terminus
  const T = C.STATION
  sign(['CHHATRAPATI SHIVAJI MAHARAJ TERMINUS'], T.x, 9.4, T.z + T.d / 2 + 0.5, 0, 17, 1.1)
  sign(['GATEWAY OF INDIA'], C.GATE.x - 4.9, 16.9, C.GATE.z, -Math.PI / 2, 12, 1.3)

  // the palace hotel across the road from the Gateway: red domes on grey stone
  const H = C.PALACE
  house(b, { ...H, h: 17, kind: 'deco', tone: 3 }, rng(61), false)
  const dome = (x: number, y: number, z: number, s: number) => {
    b.on('plaster').add(new THREE.CylinderGeometry(s, s * 1.08, s * 0.9, 14), '#e5d8c6', place(x, y + s * 0.45, z))
    b.on('paint').finish(0.55, 0.1).add(new THREE.SphereGeometry(s * 1.06, 20, 10, 0, 6.3, 0, 1.6), '#a8402f', place(x, y + s * 0.9, z, 0, 0, 0, 1, 1.3, 1)).add(new THREE.ConeGeometry(s * 0.1, s * 1.1, 6), '#d9b36a', place(x, y + s * 2.7, z))
  }
  const top = H.h
  dome(H.x, top, H.z, 6)
  for (const i of [-1, 1]) for (const k of [-1, 1]) dome(H.x + i * (H.w / 2 - 2.4), top, H.z + k * (H.d / 2 - 2.4), 2.1)
  sign(['THE TAJ MAHAL PALACE'], H.x - H.w / 2 - 0.4, 4.6, H.z, -Math.PI / 2, 15, 1.4)

  // the university clock tower, beside the maidan
  const R = C.CLOCKTOWER
  const tiers: [number, number, number][] = [
    [0, 9, 16],
    [16, 7.4, 13],
    [29, 6, 11],
  ]
  for (const [y, w, h] of tiers) {
    b.on('plaster').box(R.x, y, R.z, w, h, w, STONE).box(R.x, y + h - 0.5, R.z, w + 0.9, 0.6, w + 0.9, '#e8d9bb')
    for (const i of [-1, 1]) for (const k of [-1, 1]) b.box(R.x + (i * w) / 2, y, R.z + (k * w) / 2, 0.7, h + 1.4, 0.7, '#b89464')
    b.on('paint').finish(0.4, 0, 0.9)
    for (const s of [-1, 1]) b.box(R.x + s * (w / 2 + 0.02), y + h * 0.25, R.z, 0.08, h * 0.5, w * 0.24, '#d79a55').box(R.x, y + h * 0.25, R.z + s * (w / 2 + 0.02), w * 0.24, h * 0.5, 0.08, '#d79a55')
  }
  b.finish(0.5, 0, 1.6)
  for (const [dx, dz, rx, rz] of [[1, 0, 0, Math.PI / 2], [-1, 0, 0, Math.PI / 2], [0, 1, Math.PI / 2, 0], [0, -1, Math.PI / 2, 0]]) b.add(new THREE.CylinderGeometry(2, 2, 0.2, 30), '#fff3d4', place(R.x + dx * 3.15, 36, R.z + dz * 3.15, rx, 0, rz))
  b.on('plaster').add(new THREE.CylinderGeometry(2, 3.4, 5, 8), STONE, place(R.x, 42.5, R.z)).add(new THREE.ConeGeometry(2.4, 11, 8), '#8d6a48', place(R.x, 50.5, R.z))

  // the cricket stadium: a bowl of stands and four floodlight masts
  const S = C.STADIUM
  const bowl = (r: number, y: number, h: number, color: string) => b.on('plaster').add(new THREE.CylinderGeometry(r, r, h, 40, 1, true), color, place(S.x, y + h / 2, S.z)).add(new THREE.CylinderGeometry(r - 0.3, r - 0.3, h, 40, 1, true).scale(-1, 1, 1), color, place(S.x, y + h / 2, S.z))
  bowl(21, 0, 7, '#dcd5c8')
  bowl(21.3, 7, 2.4, '#2c5c8f')
  b.on('paint').finish(0.9)
  for (let k = 0; k < 4; k++) b.add(new THREE.RingGeometry(11 + k * 2.4, 13.2 + k * 2.4, 40).rotateX(-Math.PI / 2), k % 2 ? '#2f6aa8' : '#e0932f', place(S.x, 1 + k * 1.7, S.z))
  b.add(new THREE.CircleGeometry(11, 40).rotateX(-Math.PI / 2), '#4f8a3c', place(S.x, 0.2, S.z))
  for (const i of [-1, 1])
    for (const k of [-1, 1]) {
      const [x, z] = [S.x + i * 17.5, S.z + k * 17.5]
      b.finish(0.45, 0.7).add(new THREE.CylinderGeometry(0.28, 0.45, 30, 8), '#8b8f96', place(x, 15, z))
      b.finish(0.4, 0, 6).add(new THREE.BoxGeometry(5, 2.6, 0.4), '#fdf6dd', place(x, 31, z, 0, Math.atan2(-i, -k)))
    }
  sign(['WANKHEDE STADIUM'], S.x - 21.7, 5, S.z, -Math.PI / 2, 14, 1.6)

  // the white shrine out in the sea, at the end of its causeway
  const M = C.ISLET
  const shore = C.coast(M.z)
  b.on('plaster').box((M.x + shore) / 2, -1.6, M.z, shore - M.x, 1.9, 2.6, '#9a8f84').box(M.x, -1.8, M.z, 21, 2.4, 21, '#8f867c')
  b.box(M.x, 0.6, M.z, 12, 5.5, 12, WHITE).box(M.x, 6.1, M.z, 13, 0.5, 13, WHITE)
  b.add(new THREE.SphereGeometry(4.2, 24, 12, 0, 6.3, 0, 1.75), WHITE, place(M.x, 6.9, M.z, 0, 0, 0, 1, 1.15, 1))
  for (const i of [-1, 1]) for (const k of [-1, 1]) b.add(new THREE.CylinderGeometry(0.55, 0.7, 9, 10), WHITE, place(M.x + i * 5.6, 5, M.z + k * 5.6)).add(new THREE.SphereGeometry(0.85, 12, 8), WHITE, place(M.x + i * 5.6, 10, M.z + k * 5.6))
  b.add(new THREE.CylinderGeometry(0.9, 1.15, 17, 12), WHITE, place(M.x - 8.4, 9, M.z - 8.4)).add(new THREE.ConeGeometry(1.1, 2.6, 10), '#3c7a62', place(M.x - 8.4, 18.8, M.z - 8.4))

  // a welcome arch of bunting over the seafront road
  const z = 92
  const x = C.marine(z)
  b.on('paint').finish(0.6)
  for (const s of [-1, 1]) b.add(slab(path([[-0.25, 0], [0.25, 0], [0.25, 6.4], [-0.25, 6.4]]), 0.5, 0.06), '#c42a18', place(x + s * 8, 0, z))
  b.box(x, 6.2, z, 16.5, 0.18, 0.3, '#c42a18')
  sign(['MARINE DRIVE', 'मरीन ड्राइव्ह'], x, 7.2, z, 0, 9, 1.8)
}
