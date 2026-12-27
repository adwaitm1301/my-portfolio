import * as THREE from 'three'
import type { Blocks } from '../shared/kit'
import { place } from '../shared/models'
import { rng } from '../shared/rand'
import * as C from './city'
import { AUNTY, GIRL, LAD, MAN, STUDENT, UNCLE, WOMAN, type Crowd } from './crowd'
import { board } from './station'

/* Ganeshotsav by the Gateway: a pandal with the idol, garlands, a dhol troupe, dancers and gulal in the air. */

const MARIGOLD = ['#f29a1f', '#ffc526', '#e8641a']

export function buildPandal(b: Blocks, scene: THREE.Scene, font: string) {
  const { x, z } = C.PANDAL
  const r = rng(53)
  // stage, poles and a striped roof, open towards the avenue
  b.on('plaster').box(x + 0.4, 0.1, z, 4.6, 0.8, 7.4, '#8c2f2a').box(x - 2.1, 0.1, z, 0.6, 0.4, 3, '#8c2f2a')
  b.on('paint').finish(0.7)
  for (const i of [-1.9, 2.7]) for (const k of [-3.6, 3.6]) b.add(new THREE.CylinderGeometry(0.13, 0.13, 5.4, 10), '#d9a53a', place(x + i, 3.6, z + k))
  for (let k = 0; k < 10; k++) b.box(x + 0.4, 6.3, z - 3.6 + k * 0.8, 5.4, 0.22, 0.8, k % 2 ? '#f4d35e' : '#c4332b')
  b.box(x + 2.75, 0.9, z, 0.15, 5.4, 7.2, '#7a1f3d')
  // marigold strings along the front and down the poles
  const bloom = (px: number, py: number, pz: number) => b.add(new THREE.IcosahedronGeometry(0.14, 0), MARIGOLD[Math.floor(r() * 3)], place(px, py, pz))
  for (let k = 0; k <= 40; k++) {
    const t = k / 40
    bloom(x - 1.98, 6.15 - Math.abs(Math.sin(t * Math.PI * 3)) * 0.55, z - 3.6 + t * 7.2)
  }
  for (const k of [-3.6, 3.6]) for (let y = 1.2; y < 6.2; y += 0.3) bloom(x - 2.05, y, z + k)

  // Ganpati, seated: crown, great ears, the curling trunk and a modak in hand
  const skin = '#e79a86'
  const [gx, gy] = [x + 1.2, 0.9]
  const ball = (px: number, py: number, pz: number, s: number, color: string, sx = 1, sy = 1, sz = 1) => b.add(new THREE.SphereGeometry(s, 20, 14), color, place(px, py, pz, 0, 0, 0, sx, sy, sz))
  b.box(gx, gy, z, 1.9, 0.45, 2.6, '#d9a53a')
  ball(gx, gy + 0.75, z, 0.9, '#f0b429', 0.85, 0.42, 1.45)
  ball(gx - 0.1, gy + 1.45, z, 0.78, skin, 0.9, 1, 1)
  ball(gx - 0.2, gy + 2.45, z, 0.56, skin)
  for (const s of [-1, 1]) {
    ball(gx - 0.05, gy + 2.5, z + s * 0.72, 0.5, skin, 0.22, 1, 0.85)
    ball(gx - 0.68, gy + 2.55, z + s * 0.19, 0.055, '#1c1210')
    b.add(new THREE.CylinderGeometry(0.14, 0.17, 0.95, 10), skin, place(gx - 0.38, gy + 1.5, z + s * 0.72, s * -0.5, 0, -0.7))
    ball(gx - 0.7, gy + 1.25, z + s * 0.95, 0.17, skin)
    b.add(new THREE.ConeGeometry(0.07, 0.42, 8), '#fbf3e2', place(gx - 0.68, gy + 2.14, z + s * 0.24, 0, 0, 2.2))
  }
  const trunk = new THREE.CatmullRomCurve3([[-0.66, 2.38, 0], [-0.86, 1.95, 0], [-0.88, 1.5, 0.1], [-0.82, 1.32, 0.34], [-0.82, 1.5, 0.44]].map(([px, py, pz]) => new THREE.Vector3(gx + px, gy + py, z + pz)))
  b.add(new THREE.TubeGeometry(trunk, 24, 0.14, 10), skin)
  ball(gx - 0.82, gy + 1.5, z + 0.44, 0.13, skin)
  ball(gx - 0.75, gy + 1.25, z - 0.95, 0.16, '#f6e7c1')
  b.finish(0.35, 0.7).add(new THREE.CylinderGeometry(0.34, 0.5, 0.34, 16), '#e8b830', place(gx - 0.2, gy + 3.05, z)).add(new THREE.ConeGeometry(0.34, 0.75, 16), '#e8b830', place(gx - 0.2, gy + 3.6, z))
  // the halo behind
  b.add(new THREE.TorusGeometry(1.55, 0.09, 8, 48), '#e8b830', place(gx + 0.6, gy + 2.3, z, 0, Math.PI / 2))
  b.finish(0.4, 0, 1.4)
  for (let k = 0; k < 18; k++) {
    const a = (k / 18) * Math.PI * 2
    b.add(new THREE.SphereGeometry(0.1, 8, 6), k % 2 ? '#ffd9a0' : '#ff7a3a', place(gx + 0.6, gy + 2.3 + Math.sin(a) * 1.55, z + Math.cos(a) * 1.55))
  }
  // lamps along the step
  for (let k = -3; k <= 3; k++) b.add(new THREE.SphereGeometry(0.09, 8, 6), '#ffb84a', place(x - 1.8, 1.02, z + k * 1.05))

  const sign = board(font, ['गणपती बाप्पा मोरया'], 6.4, 0.95, '#7a1f3d', '#ffe7a6')
  sign.position.set(x - 2.1, 6.85, z)
  sign.rotation.y = -Math.PI / 2
  scene.add(sign)
}

export class Festival {
  private bits: THREE.Points<THREE.BufferGeometry, THREE.PointsMaterial>
  private fall: number[] = []
  private t = 0

  constructor(scene: THREE.Scene, crowd: Crowd) {
    const { x, z } = C.PANDAL
    const r = rng(59)
    const drum = new THREE.MeshStandardMaterial({ color: '#9a4a22', roughness: 0.6 })
    const skin = new THREE.MeshStandardMaterial({ color: '#efe2c4', roughness: 0.8 })
    const barrel = new THREE.CylinderGeometry(0.29, 0.29, 0.62, 16)
    // four dhols in a row, facing the idol
    for (let k = 0; k < 4; k++) {
      const [px, pz] = [x - 4.4, z - 2.7 + k * 1.8]
      crowd.keeper(px, pz, 0, 'serve', k % 2 ? LAD : MAN)
      const m = new THREE.Mesh(barrel, [drum, skin, skin])
      m.rotation.x = Math.PI / 2
      m.position.set(px + 0.4, 1.02, pz)
      scene.add(m)
    }
    const bodies = [LAD, GIRL, STUDENT, WOMAN, MAN, AUNTY, UNCLE]
    for (let i = 0; i < 16; i++) crowd.keeper(x - 6 - r() * 4.5, z - 4.5 + r() * 8.5, r() * 6, i % 3 ? 'jump' : 'talk', bodies[i % bodies.length])
    for (let i = 0; i < 5; i++) crowd.keeper(x - 2.8, z - 3 + i * 1.5, 0, 'photo', bodies[(i + 3) % bodies.length])

    const pos: number[] = []
    const col: number[] = []
    const tint = new THREE.Color()
    for (let i = 0; i < 260; i++) {
      pos.push(x - 8 + r() * 6, r() * 4.5, z - 5 + r() * 10)
      tint.set(['#ff2f7a', '#ff8a1f', '#ffd21f'][i % 3])
      col.push(tint.r, tint.g, tint.b)
      this.fall.push(0.4 + r() * 0.8)
    }
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3))
    this.bits = new THREE.Points(g, new THREE.PointsMaterial({ size: 0.13, vertexColors: true }))
    scene.add(this.bits)
  }

  step(dt: number) {
    this.t += dt
    const p = this.bits.geometry.getAttribute('position') as THREE.BufferAttribute
    for (let i = 0; i < p.count; i++) {
      let y = p.getY(i) - this.fall[i] * dt
      if (y < 0.2) y += 4.2
      p.setY(i, y)
      p.setX(i, p.getX(i) + Math.sin(this.t * 2 + i) * dt * 0.35)
    }
    p.needsUpdate = true
  }
}
