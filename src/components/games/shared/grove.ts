import * as THREE from 'three'
import type { Look, Surface } from './look'

/** One of many: where it stands, which way it faces, and a colour of its own. */
export interface Spot {
  x: number
  z: number
  yaw: number
  y?: number
  s?: number
  tall?: number
  tone?: string
}
/** Anything that can hand over its pieces, one material at a time. */
export interface Shape {
  each(f: (s: Surface, g: THREE.BufferGeometry) => void): void
}
/** What it looks like from up to `reach` metres away. `most` is how many can be drawn this way at once. */
export interface Level {
  shape: Shape
  reach: number
  most?: number
}

const CELL = 64
const key = (i: number, j: number) => i * 4096 + j
const m = new THREE.Matrix4()
const at = new THREE.Vector3()
const turn = new THREE.Quaternion()
const size = new THREE.Vector3()
const UP = new THREE.Vector3(0, 1, 0)
const dye = new THREE.Color()

interface Tier {
  reach: number
  most: number
  n: number
  parts: THREE.InstancedMesh[]
}

/** Any number of copies of one thing: full detail close up, plain further off, and nothing at all out of sight. */
export class Grove {
  readonly group = new THREE.Group()
  private tiers: Tier[]
  /** Stand-ins that only throw shadows, brought out when the shadows are drawn again. */
  private ghosts: THREE.InstancedMesh[] = []
  private spots: Float32Array
  private tones: Float32Array | null = null
  private cells = new Map<number, number[]>()
  private far: number

  constructor(look: Look, levels: Level[], list: Spot[], tinted: Surface = 'leaf', shadow = true) {
    const n = list.length
    this.spots = new Float32Array(n * 16)
    if (list.some((p) => p.tone)) this.tones = new Float32Array(n * 3).fill(1)
    list.forEach((p, i) => {
      const s = p.s ?? 1
      m.compose(at.set(p.x, p.y ?? 0, p.z), turn.setFromAxisAngle(UP, p.yaw), size.set(s, s * (p.tall ?? 1), s)).toArray(this.spots, i * 16)
      if (p.tone) dye.set(p.tone).toArray(this.tones!, i * 3)
      const k = key(Math.floor(p.x / CELL), Math.floor(p.z / CELL))
      const c = this.cells.get(k)
      if (c) c.push(i)
      else this.cells.set(k, [i])
    })
    this.far = levels[levels.length - 1].reach
    const many = (shape: Shape, most: number) => {
      const parts: THREE.InstancedMesh[] = []
      shape.each((s, g) => {
        const part = new THREE.InstancedMesh(g, look.m[s], most)
        part.frustumCulled = part.matrixAutoUpdate = false
        part.receiveShadow = true
        part.count = 0
        part.instanceMatrix.setUsage(THREE.DynamicDrawUsage)
        if (this.tones && (s === tinted || tinted === 'paint')) {
          part.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(most * 3).fill(1), 3).setUsage(THREE.DynamicDrawUsage)
        }
        this.group.add(part)
        parts.push(part)
      })
      return parts
    }
    this.tiers = levels.map(({ shape, reach, most = 150 }) => ({ reach, most: Math.min(n, most), n: 0, parts: many(shape, Math.min(n, most)) }))
    if (shadow) {
      levels[levels.length - 1].shape.each((s, g) => {
        const base = look.m[s]
        // invisible to the eye, solid to the sun
        const veil = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false, depthTest: false, map: base.alphaTest ? base.map : null, alphaTest: base.alphaTest, side: base.side })
        const ghost = new THREE.InstancedMesh(g, veil, n)
        ghost.frustumCulled = ghost.matrixAutoUpdate = false
        ghost.castShadow = true
        ghost.visible = false
        this.group.add(ghost)
        this.ghosts.push(ghost)
      })
    }
  }

  /** Bring on whatever the camera can see. The margin covers the few frames until the next call. */
  update(camera: THREE.PerspectiveCamera, share = 1) {
    const e = camera.matrixWorld.elements
    const { x, y, z } = camera.position
    const flat = Math.hypot(e[8], e[10])
    const fx = -e[8] / (flat || 1), fz = -e[10] / (flat || 1)
    const wide = Math.atan(Math.tan((camera.fov * Math.PI) / 360) * camera.aspect) + 0.3
    // looking steeply down, everything around is in view
    const edge = flat < 0.75 ? -2 : Math.cos(Math.min(3.1, wide))
    for (const t of this.tiers) t.n = 0
    const { spots, tones, tiers } = this
    const far = this.far * share
    const r = Math.ceil(far / CELL)
    const ci = Math.floor(x / CELL), cj = Math.floor(z / CELL)
    for (let i = ci - r; i <= ci + r; i++)
      for (let j = cj - r; j <= cj + r; j++) {
        const cell = this.cells.get(key(i, j))
        if (!cell) continue
        const mx = (i + 0.5) * CELL - x, mz = (j + 0.5) * CELL - z
        const md = Math.hypot(mx, mz)
        if (md > far + CELL * 0.71) continue
        // the whole square is behind us
        if (md > CELL && mx * fx + mz * fz < edge * md - CELL * 0.71) continue
        for (const k of cell) {
          const o = k * 16
          const dx = spots[o + 12] - x, dz = spots[o + 14] - z, dy = spots[o + 13] - y
          const flat = Math.sqrt(dx * dx + dz * dz)
          if (flat > 14 && dx * fx + dz * fz < edge * flat) continue
          const d = Math.sqrt(flat * flat + dy * dy)
          for (const t of tiers) {
            if (d > t.reach * share || t.n >= t.most) continue
            const n = t.n++
            for (const p of t.parts) {
              const a = p.instanceMatrix.array as Float32Array
              for (let q = 0; q < 16; q++) a[n * 16 + q] = spots[o + q]
              if (p.instanceColor) {
                const c = p.instanceColor.array as Float32Array
                for (let q = 0; q < 3; q++) c[n * 3 + q] = tones![k * 3 + q]
              }
            }
            break
          }
        }
      }
    for (const t of tiers)
      for (const p of t.parts) {
        p.count = t.n
        p.visible = t.n > 0
        if (!t.n) continue
        p.instanceMatrix.clearUpdateRanges()
        p.instanceMatrix.addUpdateRange(0, t.n * 16)
        p.instanceMatrix.needsUpdate = true
        if (!p.instanceColor) continue
        p.instanceColor.clearUpdateRanges()
        p.instanceColor.addUpdateRange(0, t.n * 3)
        p.instanceColor.needsUpdate = true
      }
  }

  /** Stand everything within `half` metres in the sun for one frame, or put it away again. */
  shade(on: { x: number; z: number; half: number } | null) {
    for (const g of this.ghosts) {
      g.visible = !!on
      if (!on) continue
      let n = 0
      for (let k = 0; k < this.spots.length; k += 16) {
        if (Math.abs(this.spots[k + 12] - on.x) > on.half || Math.abs(this.spots[k + 14] - on.z) > on.half) continue
        ;(g.instanceMatrix.array as Float32Array).set(this.spots.subarray(k, k + 16), n++ * 16)
      }
      g.count = n
      g.visible = n > 0
      g.instanceMatrix.needsUpdate = true
    }
  }
}
