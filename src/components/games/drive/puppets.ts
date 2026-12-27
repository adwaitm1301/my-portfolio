import * as THREE from 'three'
import { Blocks, merge } from '../shared/kit'
import { painted } from '../shared/look'
import { place } from '../shared/models'

/* ---------- bodies: every corner of a shape knows which limb it belongs to ---------- */

/** How somebody stands, as angles. Limbs swing forward, `out` lifts an arm sideways. */
export const HIP_L = 0
export const KNEE_L = 1
export const HIP_R = 2
export const KNEE_R = 3
export const ARM_L = 4
export const ELBOW_L = 5
export const ARM_R = 6
export const ELBOW_R = 7
export const OUT_L = 8
export const OUT_R = 9
export const TURN = 10
export const NOD = 11
export const LEAN = 12
export const TWIST = 13
export const POSE = 14

const [BODY, HEAD, LEFT_ARM, RIGHT_ARM, LEFT_LEG, RIGHT_LEG, SKIRT] = [0, 1, 2, 3, 4, 5, 6]
/** Marks for `finish`: which of a person's own colours a part takes. */
const [OWN, BOTTOM, SKIN] = [-1, -2, -3]

type V3 = [number, number, number]
/** From the bottom up: height, depth, width, and how far forward and sideways its middle is. */
type Ring = [y: number, rx: number, rz: number, x?: number, z?: number]

/** A smooth tube through a stack of ovals. */
function tube(rings: Ring[], around = 8) {
  const pos: number[] = []
  const idx: number[] = []
  for (const [y, rx, rz, x = 0, z = 0] of rings)
    for (let k = 0; k < around; k++) pos.push(x + Math.cos((k / around) * Math.PI * 2) * rx, y, z + Math.sin((k / around) * Math.PI * 2) * rz)
  for (let i = 0; i + 1 < rings.length; i++)
    for (let k = 0; k < around; k++) {
      const [a, b, c, d] = [i * around + k, (i + 1) * around + k, (i + 1) * around + ((k + 1) % around), i * around + ((k + 1) % around)]
      idx.push(a, b, c, a, c, d)
    }
  const top = (rings.length - 1) * around
  for (let k = 1; k + 1 < around; k++) idx.push(top, top + k + 1, top + k, 0, k, k + 1)
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.setIndex(idx)
  g.computeVertexNormals()
  return g
}
const ball = (n = 6) => new THREE.SphereGeometry(1, n, Math.max(4, n - 2))
const bead = () => new THREE.OctahedronGeometry(1)
/** A strap or a scarf, as short flat pieces along a line. */
function strap(b: Blocks, line: V3[], wide: number, color: string) {
  for (let i = 0; i + 1 < line.length; i++) {
    const [p, q] = [new THREE.Vector3(...line[i]), new THREE.Vector3(...line[i + 1])]
    const mid = p.clone().add(q).multiplyScalar(0.5)
    const out = mid.clone().setY(0)
    if (out.lengthSq() < 0.0004) out.set(0, 1, 0)
    b.add(new THREE.BoxGeometry(wide, 0.014, p.distanceTo(q) + 0.014), color, new THREE.Matrix4().lookAt(p, q, out.normalize()).setPosition(mid))
  }
}
const SLING: V3[] = [[0.02, 1.468, -0.1], [0.098, 1.4, -0.075], [0.127, 1.28, -0.01], [0.122, 1.14, 0.06], [0.1, 1.0, 0.13], [0, 0.95, 0.182], [-0.1, 1.0, 0.13], [-0.122, 1.14, 0.06], [-0.127, 1.28, -0.01], [-0.098, 1.4, -0.075], [0.02, 1.468, -0.1]]

class Figure {
  private parts: THREE.BufferGeometry[] = []

  /** Shapes that move together. They turn at `joint`, and bend again at `hinge` from there down. */
  limb(bone: number, joint: V3, hinge: V3, draw: (b: Blocks) => void, size = 1) {
    const b = new Blocks()
    draw(b)
    const g = b.geometry()
    if (size !== 1) g.translate(-joint[0], -joint[1], -joint[2]).scale(size, size, size).translate(...joint)
    const n = g.getAttribute('position').count
    g.deleteAttribute('uv')
    g.setAttribute('bone', new THREE.Float32BufferAttribute(new Array(n).fill(bone), 1))
    g.setAttribute('joint', new THREE.Float32BufferAttribute(Array.from({ length: n }, () => joint).flat(), 3))
    g.setAttribute('hinge', new THREE.Float32BufferAttribute(Array.from({ length: n }, () => hinge).flat(), 3))
    this.parts.push(g)
    return this
  }
  done() {
    const g = merge(this.parts)
    this.parts.forEach((p) => p.dispose())
    return g
  }
}

export interface Dress {
  top: 'shirt' | 'tee' | 'office' | 'kurta' | 'saree' | 'kurti'
  hair: 'short' | 'bun' | 'plait' | 'topi' | 'cap' | 'helmet'
  bag?: 'sling' | 'pack' | 'purse' | 'crate'
  hold?: 'phone' | 'bat' | 'balloons' | 'tiffin'
  moustache?: boolean
}

const HIP = 0.9
const none: V3 = [0, 0, 0]

/** Somebody about 1.75 m tall, facing +x, arms down. */
export function human(d: Dress) {
  const f = new Figure()
  const she = d.top === 'saree' || d.top === 'kurti'
  const long = d.top === 'kurta' || d.top === 'kurti'
  const k = she ? 0.92 : 1

  for (const s of [-1, 1]) {
    const hip = 0.088
    f.limb(s < 0 ? LEFT_LEG : RIGHT_LEG, [0, HIP, s * hip], [0, 0.49, s * hip], (b) => {
      const slim = long ? 0.86 : 1
      if (d.top === 'saree') b.finish(0.8, 0, SKIN).add(tube([[0.05, 0.034, 0.034], [0.3, 0.045, 0.045], [0.49, 0.05, 0.05], [0.9, 0.07, 0.07]], 6), '#ffffff', place(0, 0, s * hip))
      else b.finish(0.88, 0, BOTTOM).add(tube([[0.07, 0.062 * slim, 0.058 * slim], [0.28, 0.059 * slim, 0.056 * slim], [0.49, 0.064 * slim, 0.061 * slim], ...((long ? [[0.68, 0.062, 0.055], [0.8, 0.035, 0.03]] : [[0.7, 0.077, 0.071], [0.82, 0.078, 0.066], [0.9, 0.068, 0.055], [0.97, 0.045, 0.04]]) as Ring[])]), '#ffffff', place(0, 0, s * hip))
      const shoe = d.top === 'tee' ? '#e9e7e1' : she || long ? '#6b4027' : '#17130f'
      b.finish(0.6, 0, OWN).add(new THREE.BoxGeometry(0.26, 0.085, 0.098, 3, 1, 1), shoe, place(0.05, 0.043, s * hip), (v) => {
        if (v.y > 0) v.y *= 1 - Math.max(0, v.x) * 4.4
        v.z *= 1 - (v.x / 0.13) ** 2 * 0.24
      })
    })
  }

  f.limb(BODY, none, none, (b) => {
    if (d.top === 'office') {
      b.finish(0.82).add(tube([[0.93, 0.112, 0.148], [1.02, 0.108, 0.144], [1.16, 0.116, 0.162], [1.29, 0.124, 0.186], [1.37, 0.112, 0.2], [1.42, 0.092, 0.182], [1.455, 0.068, 0.12], [1.485, 0.05, 0.06]], 10), '#ffffff')
      b.finish(0.5, 0.1, OWN).add(tube([[0.915, 0.114, 0.15], [0.955, 0.114, 0.15]], 10), '#1c1511').finish(0.9, 0, BOTTOM).add(tube([[0.79, 0.092, 0.142], [0.86, 0.113, 0.156], [0.93, 0.113, 0.149]], 10), '#ffffff')
      strap(b.finish(0.7, 0, OWN), [[0.076, 1.452, 0], [0.12, 1.36, 0], [0.13, 1.26, 0], [0.121, 1.1, 0]], 0.036, '#5d1f1c')
    } else if (d.top === 'saree') {
      b.finish(0.75, 0, BOTTOM).add(tube([[1.13, 0.1, 0.135], [1.27, 0.122, 0.164], [1.36, 0.106, 0.18], [1.415, 0.086, 0.164], [1.45, 0.062, 0.11], [1.475, 0.046, 0.056]], 10), '#ffffff')
      b.finish(0.8, 0, SKIN).add(tube([[0.98, 0.102, 0.135], [1.14, 0.094, 0.128]], 10), '#ffffff')
      // the pallu: across the chest, over the left shoulder, down the back
      const cloth = [[0.115, 1.0, 0.13], [0.14, 1.18, 0.02], [0.132, 1.34, -0.09], [0.04, 1.45, -0.15], [-0.09, 1.4, -0.15], [-0.135, 1.2, -0.13], [-0.16, 0.9, -0.12], [-0.17, 0.62, -0.12]]
      b.finish(0.7)
      for (let i = 0; i + 1 < cloth.length; i++) {
        const [p, q] = [cloth[i], cloth[i + 1]]
        const w = 0.09
        const [u, v] = [[p[0], p[1] - (i < 3 ? w * 0.6 : 0), p[2] - w], [p[0], p[1] + (i < 3 ? w * 0.6 : 0), p[2] + w]]
        const [m, n] = [[q[0], q[1] - (i < 2 ? w * 0.6 : 0), q[2] - w], [q[0], q[1] + (i < 2 ? w * 0.6 : 0), q[2] + w]]
        b.quad([u, v, n, m], '#ffffff').quad([v, u, m, n], '#ffffff')
      }
    } else {
      const hem: Ring[] = long ? [[0.86, 0.122 * k, 0.164 * k]] : [[0.78, 0.136, 0.184], [0.86, 0.126, 0.172]]
      b.finish(d.top === 'tee' ? 0.9 : 0.82).add(tube([...hem, [0.92, 0.114 * k, 0.152 * k], [1.03, (she ? 0.096 : 0.108), (she ? 0.126 : 0.146)], [1.17, 0.116 * k, 0.162 * k], [1.29, 0.124, 0.186 * k], [1.37, 0.112, 0.2 * k], [1.42, 0.092, 0.182 * k], [1.455, 0.068, 0.12 * k], [1.485, 0.05, 0.06]], 10), '#ffffff')
      if (d.top === 'shirt') strap(b.finish(0.8), [[0.074, 1.45, 0], [0.114, 1.37, 0], [0.126, 1.28, 0], [0.117, 1.16, 0], [0.109, 1.03, 0], [0.121, 0.92, 0], [0.137, 0.79, 0]], 0.03, '#b9b9b9')
      if (d.top === 'kurti') {
        // the dupatta: low across the front, both ends thrown back
        b.finish(0.7, 0, BOTTOM)
        strap(b, [[-0.145, 0.8, -0.12], [-0.13, 1.1, -0.12], [-0.105, 1.38, -0.115], [-0.01, 1.462, -0.105], [0.09, 1.4, -0.085], [0.128, 1.31, -0.04], [0.133, 1.285, 0], [0.128, 1.31, 0.04], [0.09, 1.4, 0.085], [-0.01, 1.462, 0.105], [-0.105, 1.38, 0.115], [-0.13, 1.1, 0.12], [-0.145, 0.72, 0.12]], 0.078, '#ffffff')
      }
    }
    if (d.bag === 'sling' || d.bag === 'purse') {
      const small = d.bag === 'purse'
      b.finish(0.7, 0, OWN).box(-0.02, 0.8, 0.215, small ? 0.2 : 0.3, small ? 0.16 : 0.24, 0.08, small ? '#7a2f2a' : '#23262e')
      if (d.top !== 'saree') strap(b, SLING, 0.032, '#2a2320')
    }
    // a delivery box, as big as the person carrying it
    if (d.bag === 'crate') b.finish(0.7, 0, OWN).box(-0.36, 0.94, 0, 0.42, 0.46, 0.46, '#d5521c').box(-0.36, 1.18, 0, 0.43, 0.05, 0.47, '#f4efe6').box(-0.575, 1.02, 0, 0.012, 0.16, 0.3, '#f4efe6')
    if (d.bag === 'pack') {
      b.finish(0.8, 0, OWN).add(tube([[0.92, 0.075, 0.13, -0.19], [1.0, 0.1, 0.15, -0.2], [1.25, 0.095, 0.15, -0.2], [1.38, 0.06, 0.12, -0.17], [1.41, 0.02, 0.07, -0.16]], 8), '#22324c')
      for (const s of [-1, 1]) strap(b, [[-0.09, 1.43, s * 0.1], [0.02, 1.468, s * 0.102], [0.095, 1.4, s * 0.105], [0.118, 1.29, s * 0.11], [0.1, 1.14, s * 0.125], [0.02, 1.06, s * 0.155]], 0.042, '#1a2536')
    }
  })

  if (long || d.top === 'saree')
    f.limb(SKIRT, [0, HIP, 0], [0, 0.49, 0], (b) => {
      if (d.top === 'saree') {
        b.finish(0.75).add(tube([[0.05, 0.2, 0.2], [0.09, 0.195, 0.195], [0.35, 0.165, 0.175], [0.65, 0.145, 0.17], [0.88, 0.125, 0.165], [1.02, 0.106, 0.142]], 12), '#ffffff')
        b.finish(0.5, 0.35, OWN).add(tube([[0.045, 0.203, 0.203], [0.1, 0.197, 0.197]], 12), '#d9ab4a')
      } else b.finish(0.82).add(tube([[d.top === 'kurti' ? 0.42 : 0.5, 0.165 * k, 0.185 * k], [0.68, 0.142 * k, 0.172 * k], [0.9, 0.118 * k, 0.157 * k]], 12), '#ffffff')
    })

  for (const s of [-1, 1]) {
    const [o, e] = [0.192 * k, 0.21 * k]
    f.limb(s < 0 ? LEFT_ARM : RIGHT_ARM, [0, 1.4, s * o], [0, 1.13, s * e], (b) => {
      const at = place(0, 0, s * e)
      const sleeve = d.top === 'office' || d.top === 'kurta'
      const top = d.top === 'saree' ? BOTTOM : 0
      if (sleeve) b.finish(0.82, 0, top).add(tube([[0.89, 0.042, 0.042], [1.0, 0.045, 0.045], [1.13, 0.05, 0.05], [1.28, 0.057, 0.055], [1.37, 0.064, 0.058, 0, -s * 0.006], [1.42, 0.056, 0.05, 0, -s * 0.018], [1.45, 0.03, 0.03, 0, -s * 0.034]], 8), '#ffffff', at)
      else b.finish(0.85, 0, top).add(tube([[d.top === 'kurti' ? 1.1 : 1.2, 0.056, 0.055], [1.29, 0.058, 0.056], [1.37, 0.064, 0.058, 0, -s * 0.006], [1.42, 0.056, 0.05, 0, -s * 0.018], [1.45, 0.03, 0.03, 0, -s * 0.034]], 8), '#ffffff', at)
      b.finish(0.72, 0, SKIN).add(tube(sleeve ? [[0.86, 0.026, 0.022], [0.92, 0.03, 0.028]] : [[0.86, 0.026, 0.022], [0.95, 0.033, 0.031], [1.08, 0.041, 0.038], [1.25, 0.045, 0.043]], 6), '#ffffff', at)
      b.add(ball(7), '#ffffff', place(0.01, 0.8, s * e, 0, 0, 0.12, 0.04, 0.078, 0.026)).add(bead(), '#ffffff', place(0.045, 0.832, s * e - s * 0.006, 0, 0, 0.5, 0.016, 0.042, 0.016))
      if (she) b.finish(0.3, 0.8, OWN).add(tube([[0.885, 0.035, 0.032], [0.91, 0.036, 0.034]], 7), '#e0b04c', at)
      if (s > 0 && d.hold === 'phone') b.finish(0.2, 0.2, OWN).box(0.035, 0.75, s * e, 0.012, 0.15, 0.075, '#0c0d12').finish(0.4, 0, 1.6).box(0.028, 0.758, s * e, 0.004, 0.134, 0.064, '#a9cdf0')
      if (s > 0 && d.hold === 'bat') b.finish(0.55, 0, OWN).add(new THREE.CylinderGeometry(0.018, 0.018, 0.3, 6), '#1d1d20', place(0.05, 0.72, s * e)).add(new THREE.BoxGeometry(0.04, 0.55, 0.11), '#e3c592', place(0.05, 0.33, s * e))
      if (s < 0 && d.hold === 'tiffin') b.finish(0.3, 0.8, OWN).add(new THREE.CylinderGeometry(0.075, 0.075, 0.22, 10), '#b9bcc2', place(0.01, 0.62, s * e)).box(0.01, 0.73, s * e, 0.02, 0.08, 0.1, '#8d9096')
      if (s > 0 && d.hold === 'balloons') {
        b.finish(0.5, 0, OWN).add(new THREE.CylinderGeometry(0.012, 0.012, 1.5, 5), '#6b5136', place(0.05, 0.25, s * e))
        const tones = ['#d8362a', '#f2b632', '#2f7fd0', '#e86aa6', '#3fa45b', '#f07d2a']
        for (let i = 0; i < 13; i++) {
          const [q, r] = [i * 2.4, 0.13 + (i % 4) * 0.09]
          b.finish(0.25, 0, OWN).add(ball(8), tones[i % 6], place(0.05 + Math.cos(q) * r, -0.62 - (i % 5) * 0.13, s * e + Math.sin(q) * r, 0, 0, 0, 0.12, 0.15, 0.12))
        }
      }
    })
  }

  f.limb(HEAD, [0, 1.5, 0], none, (b) => {
    b.finish(0.7, 0, SKIN).add(tube([[1.44, 0.05 * k, 0.05 * k], [1.56, 0.045 * k, 0.045 * k]], 7), '#ffffff')
    b.add(new THREE.SphereGeometry(1, 12, 9), '#ffffff', place(0.012, 1.628, 0, 0, 0, 0, 0.1, 0.13, 0.083), (v) => {
      // a jaw narrower than the brow
      if (v.y < 0) v.z *= 1 + v.y * 0.26
      if (v.y < -0.3 && v.x > 0) v.x *= 1.05
    })
    for (const s of [-1, 1]) b.add(bead(), '#ffffff', place(0.0, 1.622, s * 0.084, 0, 0, 0, 0.022, 0.034, 0.012))
    b.add(bead(), '#ffffff', place(0.112, 1.612, 0, 0, 0, 0.3, 0.02, 0.03, 0.015))
    b.finish(0.3, 0, OWN)
    for (const s of [-1, 1]) b.add(bead(), '#f1ece4', place(0.096, 1.643, s * 0.035, 0, 0, 0, 0.014, 0.011, 0.019)).add(bead(), '#120b08', place(0.104, 1.643, s * 0.034, 0, 0, 0, 0.01, 0.0105, 0.0095))
    b.finish(0.9, 0, OWN)
    for (const s of [-1, 1]) b.add(new THREE.BoxGeometry(0.01, 0.007, 0.032), '#241813', place(0.098, 1.673, s * 0.034, 0, -s * 0.42))
    b.add(new THREE.BoxGeometry(0.012, 0.009, 0.036), '#7a3a33', place(0.097, 1.567, 0))
    if (d.moustache) b.add(new THREE.BoxGeometry(0.018, 0.014, 0.06), '#1a120e', place(0.106, 1.585, 0))
    if (she) b.finish(0.4, 0, OWN).add(bead(), '#b3201a', place(0.111, 1.685, 0, 0, 0, 0, 0.006, 0.008, 0.008))
    const dark = d.moustache && d.hair === 'topi' ? '#8d8781' : '#140e0c'
    if (d.hair === 'helmet') {
      b.finish(0.25, 0.1, OWN).add(new THREE.SphereGeometry(1, 14, 8, 0, 6.3, 0, 1.95), '#1c2c55', place(-0.006, 1.655, 0, 0, 0, 0.18, 0.13, 0.142, 0.115)).box(0.12, 1.655, 0, 0.08, 0.014, 0.15, '#1c2c55')
      return
    }
    const snug = d.hair === 'cap' || d.hair === 'topi' ? 0.93 : 1
    const loose = d.hair === 'short'
    b.finish(0.75, 0, OWN).add(new THREE.SphereGeometry(1, 16, 8, 0, 6.3, 0, 1.66), dark, place(-0.004, 1.643, 0, 0, 0, 0.52, 0.119 * snug, 0.134 * snug, 0.094 * snug), (v) => {
      const front = Math.max(0, v.x)
      // the rim climbs over the forehead and comes back down in front of the ears
      if (v.y < 0.35) v.y += front * front * (she ? 0.34 : 0.3) * (1 - 0.55 * Math.abs(v.z))
      if (loose && v.y > 0.3) {
        v.x *= 1 + 0.1 * front
        v.y *= 1.05 + 0.1 * front * (1 + v.z)
      }
    })
    if (she) b.add(new THREE.BoxGeometry(0.075, 0.004, 0.006), d.top === 'saree' ? '#a01c18' : '#8f6a50', place(0.03, 1.776, 0, 0, 0, -0.42))
    if (d.hair === 'bun') b.add(ball(8), dark, place(-0.125, 1.655, 0, 0, 0, 0, 0.055, 0.058, 0.06)).finish(0.8, 0, OWN).add(new THREE.TorusGeometry(0.055, 0.014, 5, 10), '#f3efe4', place(-0.105, 1.66, 0, 0, Math.PI / 2))
    if (d.hair === 'plait') for (let i = 0; i < 6; i++) b.add(ball(6), dark, place(-0.115 - (i < 3 ? i * 0.012 : 0.03), 1.6 - i * 0.075, 0, 0, 0, 0, 0.036 - i * 0.003, 0.048, 0.042 - i * 0.003))
    if (d.hair === 'topi') b.finish(0.85, 0, OWN).add(tube([[1.7, 0.118, 0.092], [1.775, 0.108, 0.055], [1.79, 0.09, 0.02]], 10), '#f4f1ea', place(-0.012, 0, 0))
    if (d.hair === 'cap') b.finish(0.8, 0, OWN).add(new THREE.SphereGeometry(1, 14, 6, 0, 6.3, 0, 1.6), '#f1efe8', place(-0.006, 1.668, 0, 0, 0, 0.14, 0.124, 0.118, 0.1)).box(0.14, 1.67, 0, 0.12, 0.012, 0.13, '#f1efe8')
  }, 1.1)
  return f.done()
}

/** Four legs and a head. Front legs use the arm angles, back legs the leg angles. */
export function beast(kind: 'cow' | 'dog', coat: string, patch: string) {
  const f = new Figure()
  const cow = kind === 'cow'
  // long, tall, how thick
  const [L, H, T] = cow ? [0.68, 1.02, 0.34] : [0.25, 0.42, 0.105]
  const lie = (rings: Ring[], n = 10) => tube(rings, n).applyMatrix4(new THREE.Matrix4().makeRotationZ(-Math.PI / 2))
  f.limb(BODY, none, none, (b) => {
    // tube heights become lengths along the back, and its x becomes minus y
    b.finish(0.85, 0, OWN).add(lie([[-L * 1.32, T * 0.35, T * 0.3, -H * 1.0], [-L * 1.2, T * 0.75, T * 0.62, -H * 0.98], [-L * 0.7, T * 0.95, T * 0.85, -H * 0.96], [0, T * 1.05, T * 0.95, -H * 0.93], [L * 0.7, T * 0.95, T * 0.8, -H * 0.97], [L * 1.12, T * 0.6, T * 0.5, -H * 1.04], [L * 1.25, T * 0.3, T * 0.3, -H * 1.06]]), coat)
    if (cow) b.add(ball(8), coat, place(L * 0.72, H * 1.34, 0, 0, 0, 0, 0.24, 0.16, 0.13)).add(ball(8), patch, place(-L * 0.5, H * 1.08, 0.16, 0, 0, 0, 0.3, 0.2, 0.17))
    const tail = cow ? 0.75 : 0.26
    b.add(new THREE.CylinderGeometry(cow ? 0.018 : 0.012, cow ? 0.024 : 0.02, tail, 5), coat, cow ? place(-L * 1.36, H * 0.72, 0, 0, 0, -0.1) : place(-L * 1.55, H * 1.32, 0, 0, 0, 0.75))
    if (cow) b.add(ball(6), patch, place(-L * 1.41, H * 0.36, 0, 0, 0, 0, 0.04, 0.1, 0.04))
  })
  for (const [bone, x, s] of [[LEFT_ARM, 0.82, -1], [RIGHT_ARM, 0.82, 1], [LEFT_LEG, -0.95, -1], [RIGHT_LEG, -0.95, 1]] as const) {
    const [q, z] = [x * L, s * T * 0.52]
    f.limb(bone, [q, H * 0.78, z], [q, H * 0.42, z], (b) => {
      b.finish(0.85, 0, OWN).add(tube([[H * 0.05, T * 0.16, T * 0.15], [H * 0.4, T * 0.17, T * 0.16], [H * 0.62, T * 0.27, T * 0.22], [H * 0.95, T * 0.36, T * 0.28]], 6), coat, place(q, 0, z))
      b.add(new THREE.BoxGeometry(T * 0.44, H * 0.07, T * 0.34), cow ? '#2b2420' : coat, place(q + T * 0.05, H * 0.035, z))
    })
  }
  f.limb(HEAD, [L * 1.05, H * 1.12, 0], none, (b) => {
    const [hx, hy] = cow ? [L * 1.62, H * 1.38] : [L * 1.62, H * 1.45]
    const u = cow ? 1 : 0.42
    b.finish(0.85, 0, OWN).add(new THREE.CylinderGeometry(0.13 * u, 0.2 * u, Math.hypot(hx - L * 1.05, hy - H * 1.05) * 1.15, 8), coat, place((hx + L * 1.0) / 2, (hy + H * 1.05) / 2, 0, 0, 0, -0.85, 1, 1, 0.8))
    b.add(ball(8), coat, place(hx, hy, 0, 0, 0, -0.35, 0.2 * u, 0.15 * u, 0.125 * u)).add(ball(8), cow ? '#8d7a72' : patch, place(hx + 0.2 * u, hy - 0.1 * u, 0, 0, 0, -0.45, 0.17 * u, 0.09 * u, 0.085 * u))
    b.finish(0.4, 0, OWN)
    for (const s of [-1, 1]) {
      b.add(bead(), '#0e0a08', place(hx + 0.09 * u, hy + 0.05 * u, s * 0.105 * u, 0, 0, 0, 0.026 * u, 0.026 * u, 0.02 * u))
      b.add(bead(), coat, cow ? place(hx - 0.08, hy + 0.05, s * 0.22, 0, 0, 0, 0.05, 0.045, 0.13) : place(hx - 0.02, hy + 0.075, s * 0.036, 0, 0, 0, 0.02, 0.045, 0.014))
      if (cow) b.add(new THREE.ConeGeometry(0.028, 0.26, 6), '#4b4038', place(hx - 0.09, hy + 0.22, s * 0.11, s * 0.35))
    }
    b.add(bead(), '#120d0b', place(hx + 0.36 * u, hy - 0.16 * u, 0, 0, 0, 0, 0.03 * u, 0.03 * u, 0.05 * u))
  })
  return f.done()
}

/** Wings use the sideways arm angles. */
export function pigeon() {
  const f = new Figure()
  const grey = '#7d8794'
  f.limb(BODY, none, none, (b) => {
    b.finish(0.7, 0, OWN).add(ball(7), grey, place(0, 0.11, 0, 0, 0, 0.28, 0.12, 0.062, 0.06)).add(new THREE.BoxGeometry(0.12, 0.012, 0.055), '#4c545f', place(-0.15, 0.085, 0, 0, 0, 0.2))
    b.finish(0.35, 0.3, OWN).add(ball(6), '#3f7f6c', place(0.085, 0.165, 0, 0, 0, 0.9, 0.05, 0.033, 0.033)).finish(0.6, 0, OWN).add(ball(6), '#5b6572', place(0.112, 0.205, 0, 0, 0, 0, 0.031, 0.028, 0.026)).add(new THREE.ConeGeometry(0.009, 0.034, 4), '#2a2622', place(0.15, 0.2, 0, 0, 0, -Math.PI / 2))
    for (const s of [-1, 1]) b.box(0.0, 0, s * 0.022, 0.012, 0.06, 0.01, '#b5524a')
  })
  for (const s of [-1, 1])
    f.limb(s < 0 ? LEFT_ARM : RIGHT_ARM, [0, 0.14, s * 0.045], none, (b) => {
      // folded against the body until the arm lifts
      b.finish(0.7, 0, OWN).add(new THREE.BoxGeometry(0.17, 0.2, 0.01, 1, 2, 1), '#98a2ae', place(-0.03, 0.045, s * 0.062), (v) => void (v.x -= v.y < -0.05 ? 0.05 : 0)).add(new THREE.BoxGeometry(0.03, 0.16, 0.014), '#3a4149', place(-0.075, 0.05, s * 0.063))
    })
  return f.done()
}

/* ---------- the bend itself ---------- */

const BEND = /* glsl */ `
  attribute float bone; attribute vec3 joint, hinge;
  uniform highp sampler2D acts;
  vec4 act(int k){ return texelFetch(acts, ivec2(k, gl_InstanceID), 0); }
  void spin(inout vec2 v, float a){ float c = cos(a), s = sin(a); v = vec2(c * v.x - s * v.y, s * v.x + c * v.y); }
  vec3 posed;
  void bend(inout vec3 n){
    vec3 p = position;
    vec4 legs = act(0), arms = act(1), more = act(2), trunk = act(3);
    if (bone > 5.5) {
      // the front of a skirt follows the leading leg, the back the trailing one
      float a = (p.x > 0. ? max(legs.x, legs.z) : min(legs.x, legs.z)) * .82 * smoothstep(joint.y + .04, joint.y - .12, p.y);
      p -= joint; spin(p.xy, a); p += joint; spin(n.xy, a);
    } else if (bone > 1.5) {
      vec2 a = bone > 4.5 ? legs.zw : bone > 3.5 ? legs.xy : bone > 2.5 ? arms.zw : arms.xy;
      float k = a.y * smoothstep(hinge.y + .05, hinge.y - .05, p.y);
      p -= hinge; spin(p.xy, k); p += hinge - joint; spin(n.xy, k);
      spin(p.xy, a.x); spin(n.xy, a.x);
      if (bone < 3.5) { float o = bone > 2.5 ? -more.y : more.x; spin(p.yz, o); spin(n.yz, o); }
      p += joint;
    } else if (bone > .5) {
      p -= joint; spin(p.xy, -more.w); spin(n.xy, -more.w); spin(p.xz, more.z); spin(n.xz, more.z); p += joint;
    }
    if (bone < 3.5) {
      vec3 hips = vec3(0., ${HIP}, 0.);
      p -= hips; spin(p.xz, trunk.y); spin(n.xz, trunk.y); spin(p.xy, -trunk.x); spin(n.xy, -trunk.x); p += hips;
    }
    posed = p;
  }`

export interface Tones {
  top: THREE.Color
  bottom: THREE.Color
  skin: THREE.Color
  /** 1 in the sun, 0 in the shade. */
  lit?: number
}

/** The same person from across the street, in a fraction of the detail. */
export function distant(she: boolean) {
  const f = new Figure()
  for (const s of [-1, 1])
    f.limb(s < 0 ? LEFT_LEG : RIGHT_LEG, [0, HIP, s * 0.088], [0, 0.49, s * 0.088], (b) => {
      b.finish(0.9, 0, she ? SKIN : BOTTOM).add(tube([[0.06, 0.055, 0.052], [0.49, 0.062, 0.058], [0.92, 0.074, 0.066]], 5), '#ffffff', place(0, 0, s * 0.088)).finish(0.7, 0, OWN).add(new THREE.BoxGeometry(0.25, 0.07, 0.09), '#2a1f18', place(0.05, 0.035, s * 0.088))
    })
  f.limb(BODY, none, none, (b) => void b.finish(0.85).add(tube([[0.79, 0.13, 0.17], [1.03, 0.104, 0.138], [1.29, 0.122, 0.186], [1.42, 0.09, 0.176], [1.48, 0.05, 0.06]], 7), '#ffffff'))
  if (she) f.limb(SKIRT, [0, HIP, 0], [0, 0.49, 0], (b) => void b.finish(0.8).add(tube([[0.06, 0.19, 0.19], [0.55, 0.15, 0.175], [1.0, 0.108, 0.145]], 7), '#ffffff'))
  for (const s of [-1, 1])
    f.limb(s < 0 ? LEFT_ARM : RIGHT_ARM, [0, 1.4, s * 0.19], [0, 1.13, s * 0.205], (b) => {
      const at = place(0, 0, s * 0.205)
      b.finish(0.85, 0, she ? BOTTOM : 0).add(tube([[1.16, 0.052, 0.05], [1.37, 0.062, 0.056], [1.44, 0.04, 0.036]], 5), '#ffffff', at).finish(0.75, 0, SKIN).add(tube([[0.74, 0.024, 0.03], [0.88, 0.03, 0.026], [1.18, 0.043, 0.04]], 4), '#ffffff', at)
    })
  f.limb(HEAD, [0, 1.5, 0], none, (b) => {
    b.finish(0.75, 0, SKIN).add(new THREE.SphereGeometry(1, 7, 5), '#ffffff', place(0.012, 1.628, 0, 0, 0, 0, 0.1, 0.13, 0.085)).add(tube([[1.42, 0.048, 0.048], [1.54, 0.045, 0.045]], 5), '#ffffff')
    b.finish(0.8, 0, OWN).add(new THREE.SphereGeometry(1, 7, 4, 0, 6.3, 0, 1.66), '#15100e', place(-0.004, 1.643, 0, 0, 0, 0.52, 0.12, 0.135, 0.096))
    if (she) b.add(ball(5), '#15100e', place(-0.125, 1.63, 0, 0, 0, 0, 0.05, 0.06, 0.055))
  }, 1.1)
  return f.done()
}

/** And from the far end of the road, where they are only a few dots high. */
export function speck(she: boolean) {
  const f = new Figure()
  if (she) f.limb(SKIRT, [0, HIP, 0], [0, 0.49, 0], (b) => void b.finish(0.8).add(tube([[0.05, 0.19, 0.19], [1.0, 0.11, 0.15]], 5), '#ffffff'))
  else for (const s of [-1, 1]) f.limb(s < 0 ? LEFT_LEG : RIGHT_LEG, [0, HIP, s * 0.088], [0, 0.49, s * 0.088], (b) => void b.finish(0.9, 0, BOTTOM).add(tube([[0.03, 0.075, 0.06], [0.92, 0.08, 0.072]], 3), '#ffffff', place(0, 0, s * 0.088)))
  f.limb(BODY, none, none, (b) => void b.finish(0.85).add(tube([[0.8, 0.13, 0.17], [1.3, 0.124, 0.19], [1.48, 0.06, 0.08]], 5), '#ffffff'))
  for (const s of [-1, 1]) f.limb(s < 0 ? LEFT_ARM : RIGHT_ARM, [0, 1.4, s * 0.19], [0, 1.13, s * 0.205], (b) => void b.finish(0.8, 0, she ? SKIN : 0).add(tube([[0.76, 0.04, 0.04], [1.43, 0.06, 0.055]], 3), '#ffffff', place(0, 0, s * 0.205)))
  f.limb(HEAD, [0, 1.5, 0], none, (b) => {
    b.finish(0.75, 0, SKIN).add(new THREE.OctahedronGeometry(1), '#ffffff', place(0.015, 1.6, 0, 0, 0, 0, 0.115, 0.17, 0.1))
    b.finish(0.8, 0, OWN).add(new THREE.OctahedronGeometry(1), '#15100e', place(-0.02, 1.68, 0, 0, 0, 0.4, 0.125, 0.11, 0.105))
  }, 1.1)
  return f.done()
}

/* ---------- everyone of one kind, drawn in one go ---------- */

const WIDE = 7

const slopes = new WeakMap<THREE.Vector3, { value: THREE.Vector2 }>()
/** Which way shadows fall for this sun. Call again after moving it. */
export function slope(sun: THREE.Vector3) {
  let s = slopes.get(sun)
  if (!s) slopes.set(sun, (s = { value: new THREE.Vector2() }))
  s.value.set(-sun.x / sun.y, -sun.z / sun.y)
  return s
}

/** Whatever it is put on goes flat on the ground, pointing away from the sun. Drawn once per pixel, however much overlaps. */
export function cast(sun: THREE.Vector3, haze: number, bend = '', acts: THREE.Texture | null = null) {
  return new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    transparent: true,
    depthWrite: false,
    stencilWrite: true,
    stencilRef: 1,
    stencilFunc: THREE.NotEqualStencilFunc,
    stencilZPass: THREE.ReplaceStencilOp,
    uniforms: { acts: { value: acts }, slope: slope(sun) },
    vertexShader: /* glsl */ `
      ${bend}
      uniform vec2 slope; varying float dark;
      void main(){
        ${bend ? 'vec3 n = vec3(0., 1., 0.); bend(n); vec3 p = posed; float lit = act(4).a;' : 'vec3 p = position; float lit = instanceColor.r;'}
        vec4 w = instanceMatrix * vec4(p, 1.);
        float h = max(0., w.y - .1);
        w.xz += slope * h;
        w.y = .135;
        vec4 v = viewMatrix * w;
        // the further from its owner, the softer
        dark = lit * mix(.62, .3, min(1., h / 2.4)) * exp(-${(haze * haze).toExponential(4)} * dot(v.xyz, v.xyz));
        gl_Position = projectionMatrix * v;
      }`,
    fragmentShader: 'varying float dark; void main(){ if (dark < .02) discard; gl_FragColor = vec4(.045, .04, .065, dark); }',
  })
}

export class Troupe {
  readonly mesh: THREE.InstancedMesh
  private data: Float32Array
  private acts: THREE.DataTexture
  private n = 0

  constructor(body: THREE.BufferGeometry, readonly most: number, shadow?: { sun: THREE.Vector3; haze: number }) {
    this.data = new Float32Array(WIDE * most * 4)
    const acts = (this.acts = new THREE.DataTexture(this.data, WIDE, most, THREE.RGBAFormat, THREE.FloatType))
    const paint = shadow ? cast(shadow.sun, shadow.haze, BEND, acts) : painted((s) => {
      s.uniforms.acts = { value: acts }
      s.vertexShader = s.vertexShader
        .replace('#include <common>', `#include <common>\n${BEND}`)
        .replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\nbend(objectNormal);')
        .replace('#include <begin_vertex>', 'vec3 transformed = posed;')
        .replace('vSurf = surf;', 'vSurf = surf;\nif (surf.z < -2.5) vColor.rgb *= act(6).rgb; else if (surf.z < -1.5) vColor.rgb *= act(5).rgb; else if (surf.z > -.5) vColor.rgb *= act(4).rgb;')
    })
    this.mesh = new THREE.InstancedMesh(body, paint, most)
    this.mesh.frustumCulled = false
    this.mesh.receiveShadow = !shadow
    if (shadow) this.mesh.renderOrder = 2
    this.mesh.count = 0
  }

  put(m: THREE.Matrix4, pose: Float32Array, t: Tones, lit = 1) {
    if (this.n >= this.most) return
    const i = this.n++
    this.mesh.setMatrixAt(i, m)
    const o = i * WIDE * 4
    const d = this.data
    d.set(pose, o)
    d[o + 16] = t.top.r
    d[o + 17] = t.top.g
    d[o + 18] = t.top.b
    d[o + 19] = lit
    d[o + 20] = t.bottom.r
    d[o + 21] = t.bottom.g
    d[o + 22] = t.bottom.b
    d[o + 24] = t.skin.r
    d[o + 25] = t.skin.g
    d[o + 26] = t.skin.b
  }

  /** Show whoever was put on stage since the last call. */
  show() {
    this.mesh.count = this.n
    this.mesh.visible = this.n > 0
    this.mesh.instanceMatrix.needsUpdate = true
    this.acts.needsUpdate = true
    this.n = 0
  }

  dispose() {
    this.acts.dispose()
    this.mesh.dispose()
  }
}
