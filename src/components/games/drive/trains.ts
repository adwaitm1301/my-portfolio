import * as THREE from 'three'
import { Blocks } from '../shared/kit'
import { place } from '../shared/models'
import { rng } from '../shared/rand'

/* The two kinds of train in town: the suburban local at CSMT, and the metro on the viaduct.
   Each coach is one shape, shared by every coach of its kind, so detail costs very little.
   Coaches run along z, with y = 0 at the rails and doors at DOORS on both sides. */

export const DOORS = [-3.05, 0, 3.05]
const HALF = 6.7
const DOOR = 0.575
const WALLS = [[-HALF, -3.05 - DOOR], [-3.05 + DOOR, -DOOR], [DOOR, 3.05 - DOOR], [3.05 + DOOR, HALF]]

const CREAM = '#ece8df'
const PURPLE = '#56307f'
const STEEL = '#8e9296'
const DARK = '#1b1b1f'
const GLASS = '#10161d'
const SKIN = ['#b97f5c', '#a06a48', '#8a5839', '#c99270']
const SHIRTS = ['#d9d4c8', '#3d6da8', '#a83c3c', '#3f7f62', '#e0a12d', '#6b4a8c', '#c95d7f', '#2f3b52']

export type Local = 'general' | 'ladies' | 'first' | 'cab'

function roof(b: Blocks, color: string, top: number) {
  const s = new THREE.Shape()
  s.moveTo(-1.5, 2.95)
  s.quadraticCurveTo(-1.45, top, -0.6, top)
  s.lineTo(0.6, top)
  s.quadraticCurveTo(1.45, top, 1.5, 2.95)
  b.add(new THREE.ExtrudeGeometry(s, { depth: HALF * 2, bevelEnabled: false, curveSegments: 8 }), color, place(0, 0, -HALF))
}

/** Frames, wheels, springs, the boxes slung underneath and the couplings. */
function running(b: Blocks, far: boolean) {
  for (const z of [-4.4, 4.4]) {
    b.finish(0.8, 0.4)
    for (const s of [-1, 1]) {
      b.box(s * 1.02, 0.42, z, 0.14, 0.3, 3, '#2b2b30')
      // from a distance the wheels are just shadow under the frame
      if (far) {
        b.box(s * 0.8, 0.14, z, 0.14, 0.7, 2.5, '#26262b')
        continue
      }
      for (const o of [-0.85, 0.85]) {
        b.finish(0.35, 0.85).add(new THREE.CylinderGeometry(0.42, 0.42, 0.14, 14), '#3a3a40', place(s * 0.8, 0.55, z + o, 0, 0, Math.PI / 2))
        b.add(new THREE.CylinderGeometry(0.13, 0.13, 0.08, 8), STEEL, place(s * 0.93, 0.55, z + o, 0, 0, Math.PI / 2))
        b.finish(0.8, 0.4).box(s * 1.08, 0.62, z + o * 0.45, 0.16, 0.34, 0.2, '#4a4a52')
      }
    }
    b.box(0, 0.5, z, 2, 0.2, 0.5, DARK)
  }
  b.finish(0.7, 0.3)
  for (const [z, d] of [[-1.5, 1.4], [0.3, 1.1], [1.75, 0.9]]) b.box(0, 0.28, z, 2.5, 0.42, d, '#25252a')
  for (const s of [-1, 1]) b.box(0, 0.62, s * 6.85, 0.34, 0.2, 0.5, DARK)
}

/** Head, shoulders and one hand up to the bar. */
function rider(b: Blocks, x: number, y: number, z: number, side: number, r: () => number) {
  const shirt = SHIRTS[Math.floor(r() * SHIRTS.length)]
  const skin = SKIN[Math.floor(r() * SKIN.length)]
  b.finish(0.9)
  b.box(x, y, z - 0.09, 0.2, 0.78, 0.14, '#2a2c36').box(x, y, z + 0.09, 0.2, 0.78, 0.14, '#2a2c36')
  b.box(x, y + 0.76, z, 0.28, 0.62, 0.42, shirt)
  b.add(new THREE.SphereGeometry(0.15, 8, 6), skin, place(x, y + 1.56, z))
  b.add(new THREE.SphereGeometry(0.158, 8, 4, 0, 6.3, 0, 1.4), '#17120f', place(x, y + 1.58, z))
  b.box(x + side * 0.1, y + 1.2, z + 0.24, 0.1, 0.56, 0.1, shirt).box(x + side * 0.1, y + 1.74, z + 0.24, 0.09, 0.12, 0.09, skin)
  if (r() < 0.4) b.box(x - side * 0.16, y + 0.82, z, 0.16, 0.4, 0.32, '#23262e')
}

/** Slanted paint between two heights, marking out a coach. */
function hatch(b: Blocks, x: number, from: number, to: number, y: number, h: number, color: string) {
  b.finish(0.6)
  for (let z = from; z < to - 0.2; z += 0.3) {
    const face = [[x, y, z], [x, y, z + 0.13], [x, y + h, z + 0.29], [x, y + h, z + 0.16]]
    b.quad(x > 0 ? face.reverse() : face, color)
  }
}

/** `far` leaves out what can't be made out from across the station. */
export function localCoach(kind: Local, seed: number, far = false) {
  const b = new Blocks()
  const r = rng(seed)
  // floor, ceiling and the partition you see through the doorways
  b.finish(0.8).box(0, 0.72, 0, 2.96, 0.2, HALF * 2, '#3a3438')
  b.finish(0.9, 0, 0.55).box(0, 0.92, 0, 0.08, 2, HALF * 2 - 0.1, '#8d7a60')
  b.finish(0.4, 0, 1.6)
  for (let z = -6; z <= 6; z += 1.5) b.box(0, 2.9, z, 2.2, 0.04, 0.5, '#fff1d2')
  b.finish(0.4, 0.3)
  roof(b, '#b9bcbd', 3.55)
  // ventilators along the roof
  b.finish(0.55, 0.45)
  for (let z = -5.4; z <= 5.5; z += 1.8) b.box(0, 3.52, z, 0.9, 0.14, 0.7, '#8f9496').box(0, 3.66, z, 0.6, 0.05, 0.5, '#76797c')

  for (const side of [-1, 1]) {
    const x = side * 1.45
    const out = side * 1.497
    for (const [a, c] of WALLS) {
      const [mid, long] = [(a + c) / 2, c - a]
      b.finish(0.35, 0.3).box(x, 0.72, mid, 0.09, 0.88, long, CREAM).box(x, 2.5, mid, 0.09, 0.46, long, CREAM)
      b.box(out, 0.74, mid, 0.012, 0.16, long, PURPLE).box(out, 1.24, mid, 0.012, 0.28, long, PURPLE).box(out, 2.74, mid, 0.012, 0.12, long, PURPLE)
      const n = long > 2.4 ? 3 : 2
      const wide = (long - 0.14 * (n + 1)) / n
      for (let i = 0; i <= n; i++) b.box(x, 1.6, a + 0.07 + i * (wide + 0.14), 0.09, 0.9, 0.14, CREAM)
      for (let i = 0; i < n; i++) {
        const z = a + 0.14 + wide / 2 + i * (wide + 0.14)
        b.finish(0.3, 0, 1.25).box(side * 1.37, 1.6, z, 0.02, 0.9, wide, '#e2b277')
        if (far) continue
        // somebody by the window
        if (r() < 0.55) {
          const at = z + (r() - 0.5) * (wide - 0.3)
          b.finish(0.9).box(side * 1.39, 1.6, at, 0.02, 0.34, 0.36, SHIRTS[Math.floor(r() * SHIRTS.length)])
          b.add(new THREE.SphereGeometry(0.12, 8, 6), SKIN[Math.floor(r() * SKIN.length)], place(side * 1.39, 2.06, at, 0, 0, 0, 0.3, 1, 1))
        }
        // the bars
        b.finish(0.35, 0.8)
        for (let k = 0; k < 4; k++) b.box(side * 1.475, 1.72 + k * 0.2, z, 0.025, 0.035, wide, STEEL)
        b.box(side * 1.475, 1.6, z, 0.028, 0.9, 0.04, STEEL)
        b.finish(0.4, 0.4).box(side * 1.48, 2.5, z, 0.05, 0.06, wide + 0.08, '#c9c5bb')
      }
      if (kind === 'ladies' && long > 2.4) {
        b.finish(0.6).box(out + side * 0.002, 0.93, mid, 0.008, 0.28, long - 0.2, '#f1c933')
        hatch(b, out + side * 0.01, a + 0.15, c - 0.1, 0.93, 0.28, '#2e8b57')
      }
      if (kind === 'first') {
        b.finish(0.6).box(out + side * 0.002, 0.93, mid, 0.008, 0.28, long - 0.2, '#f1c933')
        hatch(b, out + side * 0.01, a + 0.15, c - 0.1, 0.93, 0.28, '#c23b2e')
      }
    }
    for (const z of DOORS) {
      b.finish(0.35, 0.3).box(x, 2.76, z, 0.09, 0.2, DOOR * 2, CREAM)
      if (far) continue
      // frame, grab pole, rail overhead and the step
      b.finish(0.3, 0.85)
      for (const s of [-1, 1]) b.box(side * 1.49, 0.92, z + s * (DOOR - 0.02), 0.05, 1.84, 0.05, '#e6b422')
      b.add(new THREE.CylinderGeometry(0.035, 0.035, 1.84, 8), '#d8dadd', place(side * 1.4, 1.84, z))
      b.box(side * 1.42, 2.68, z, 0.05, 0.05, DOOR * 2, '#d8dadd')
      b.finish(0.7, 0.5).box(side * 1.56, 0.56, z, 0.2, 0.07, DOOR * 2 + 0.1, '#4a4a50')
      // there is always room for one more
      const n = r() < 0.25 ? 0 : r() < 0.6 ? 1 : 2
      for (let i = 0; i < n; i++) rider(b, side * (1.3 - i * 0.14), 0.92, z + (n === 1 ? (r() - 0.5) * 0.4 : i ? 0.25 : -0.28), side, r)
    }
    // the maroon pin stripe and the gutter
    b.finish(0.4, 0.4).box(side * 1.5, 2.93, 0, 0.05, 0.05, HALF * 2, '#6d7072')
  }

  const end = (s: number) => {
    b.finish(0.35, 0.3).box(0, 0.72, s * (HALF - 0.05), 2.98, 2.3, 0.1, CREAM).box(0, 1.24, s * (HALF + 0.002), 2.98, 0.28, 0.012, PURPLE)
    b.finish(0.9).box(0, 0.92, s * (HALF + 0.11), 1.3, 1.95, 0.2, '#242428')
  }
  end(-1)
  if (kind !== 'cab') end(1)
  else {
    const z = HALF + 0.2
    b.finish(0.35, 0.3).box(0, 0.72, z - 0.15, 2.98, 2.35, 0.3, CREAM)
    b.finish(0.4, 0.2).box(0, 0.72, z, 2.9, 0.95, 0.06, '#f2c12e').box(0, 2.78, z, 2.9, 0.24, 0.06, PURPLE)
    b.finish(0.08, 0.4)
    for (const s of [-1, 1]) b.box(s * 0.7, 1.75, z + 0.01, 1.22, 0.92, 0.06, GLASS)
    b.finish(0.6).box(0, 1.72, z + 0.03, 0.12, 1, 0.06, PURPLE)
    for (const s of [-1, 1]) b.box(s * 0.55, 1.8, z + 0.05, 0.03, 0.5, 0.02, STEEL)
    // the destination board, lit
    b.finish(0.4, 0, 1.2).box(0, 2.72, z + 0.04, 1.3, 0.28, 0.04, '#14140f')
    b.finish(0.4, 0, 3)
    for (let i = 0; i < 9; i++) b.box(-0.48 + i * 0.12, 2.8, z + 0.065, 0.07, 0.12, 0.01, '#ffab2b')
    for (const s of [-1, 1]) {
      b.finish(0.2, 0, 5).add(new THREE.CylinderGeometry(0.13, 0.13, 0.06, 12), '#fff3cf', place(s * 1.05, 1.32, z + 0.04, Math.PI / 2))
      b.finish(0.3, 0, 2).add(new THREE.CylinderGeometry(0.07, 0.07, 0.06, 10), '#ff2a1c', place(s * 0.72, 1.32, z + 0.04, Math.PI / 2))
    }
    b.finish(0.7).box(0, 0.5, z + 0.02, 2.9, 0.24, 0.14, '#b3261e')
    hatchEnd(b, z + 0.095)
    for (const s of [-1, 1]) b.finish(0.4, 0.8).add(new THREE.CylinderGeometry(0.2, 0.2, 0.22, 10), '#55575c', place(s * 0.9, 0.62, z + 0.2, Math.PI / 2))
  }
  // every cab coach picks up its power from the wire
  if (kind === 'cab' || kind === 'first') {
    b.finish(0.4, 0.8).box(0, 3.55, -2.6, 1.6, 0.1, 1.5, '#4a4c52')
    b.add(new THREE.BoxGeometry(0.06, 1.15, 0.06), '#5b5e66', place(0, 4.05, -2.9, 0.75))
    b.add(new THREE.BoxGeometry(0.06, 1.15, 0.06), '#5b5e66', place(0, 4.65, -2.9, -0.75))
    b.box(0, 5.02, -2.5, 1.7, 0.05, 0.12, '#2c2d33')
  }
  running(b, far)
  return b.geometry()
}

/** Black and yellow warning paint across the buffer beam. */
function hatchEnd(b: Blocks, z: number) {
  b.finish(0.6)
  for (let x = -1.4; x < 1.25; x += 0.34) b.quad([[x, 0.5, z], [x + 0.16, 0.5, z], [x + 0.28, 0.74, z], [x + 0.12, 0.74, z]], '#f1c933')
}

/** The outside of the coach the player rides in. Its walls and floor come from ride.ts, so this leaves the windows and doorways open. */
export function skin(metro: boolean) {
  const b = new Blocks()
  const [coat, band] = metro ? ['#d7dbe0', '#1668b8'] : [CREAM, PURPLE]
  b.finish(0.35, 0.3)
  roof(b, metro ? '#c3c8ce' : '#b9bcbd', metro ? 3.45 : 3.55)
  for (const side of [-1, 1]) {
    const [x, out] = [side * 1.487, side * 1.5]
    for (const [a, c] of WALLS) {
      const [mid, long] = [(a + c) / 2, c - a]
      const n = long > 2.4 ? 2 : 1
      b.finish(0.35, 0.3).box(x, 0.72, mid, 0.02, 0.88, long, coat).box(x, 2.5, mid, 0.02, 0.46, long, coat)
      for (let i = 0; i <= n; i++) b.box(x, 1.6, a + 0.05 + (i * (long - 0.1)) / n, 0.02, 0.9, 0.1, metro ? '#262b33' : coat)
      b.box(out, metro ? 1.02 : 1.24, mid, 0.012, 0.3, long, band).box(out, 2.74, mid, 0.012, 0.1, long, band)
      b.box(out, metro ? 1.42 : 0.74, mid, 0.012, metro ? 0.05 : 0.16, long, metro ? '#e8a91e' : band)
    }
    for (const z of DOORS) {
      b.finish(0.35, 0.3).box(x, 2.76, z, 0.02, 0.2, DOOR * 2, coat).box(x, 0.72, z, 0.02, 0.2, DOOR * 2, coat)
      if (metro) continue
      b.finish(0.3, 0.85)
      for (const s of [-1, 1]) b.box(side * 1.49, 0.92, z + s * (DOOR + 0.02), 0.05, 1.84, 0.05, '#e6b422')
      b.finish(0.7, 0.5).box(side * 1.6, 0.56, z, 0.24, 0.07, DOOR * 2 + 0.1, '#4a4a50')
    }
    b.finish(0.4, 0.4).box(side * 1.5, 2.93, 0, 0.05, 0.05, HALF * 2, '#6d7072')
  }
  running(b, false)
  return b.geometry()
}

export function metroCoach(cab: boolean) {
  const b = new Blocks()
  const silver = '#d7dbe0'
  const blue = '#1668b8'
  b.finish(0.25, 0.65).box(0, 0.72, 0, 2.9, 0.95, HALF * 2, silver).box(0, 2.6, 0, 2.9, 0.36, HALF * 2, silver)
  roof(b, '#c3c8ce', 3.45)
  b.finish(0.5, 0.4)
  for (const z of [-3, 2.4]) b.box(0, 3.42, z, 1.7, 0.24, 2.4, '#9aa0a8').box(0, 3.66, z, 1.3, 0.04, 2, '#6f747c')
  // one long band of windows, warm inside
  b.finish(0.12, 0.3, 0.9).box(0, 1.67, 0, 2.86, 0.93, HALF * 2 - 0.3, '#8fa7b8')
  b.finish(0.3, 0.5)
  for (const [a, c] of WALLS) {
    for (let i = 0; i <= 2; i++) b.box(0, 1.67, a + 0.08 + (i * (c - a - 0.16)) / 2, 2.92, 0.93, 0.16, '#262b33')
  }
  b.finish(0.25, 0.5).box(0, 1.02, 0, 2.93, 0.34, HALF * 2, blue).box(0, 2.72, 0, 2.93, 0.08, HALF * 2, blue).box(0, 1.42, 0, 2.93, 0.05, HALF * 2, '#e8a91e')
  // sliding doors, shut
  for (const z of DOORS) {
    b.finish(0.2, 0.75).box(0, 0.75, z, 2.95, 1.9, DOOR * 2, '#b9c0c9')
    b.finish(0.08, 0.3, 0.7).box(0, 1.55, z - 0.27, 2.97, 0.95, 0.38, '#7d97aa').box(0, 1.55, z + 0.27, 2.97, 0.95, 0.38, '#7d97aa')
    b.finish(0.6).box(0, 0.75, z, 2.97, 1.9, 0.035, '#2a2f37')
    b.finish(0.4, 0, 2).box(0, 2.66, z, 2.96, 0.06, 0.18, '#59e08a')
  }
  b.finish(0.9).box(0, 0.92, -HALF - 0.1, 2.3, 1.95, 0.2, '#33363d')
  if (!cab) b.box(0, 0.92, HALF + 0.1, 2.3, 1.95, 0.2, '#33363d')
  else {
    // a raked nose with one wide windscreen
    const s = new THREE.Shape()
    s.moveTo(0, 0.72)
    s.lineTo(1.25, 0.72)
    s.quadraticCurveTo(1.35, 1.35, 0.95, 1.85)
    s.lineTo(0.25, 3.25)
    s.lineTo(0, 3.3)
    b.finish(0.22, 0.65).add(new THREE.ExtrudeGeometry(s, { depth: 2.9, bevelEnabled: false, curveSegments: 8 }), silver, place(1.45, 0, HALF, 0, -Math.PI / 2))
    b.finish(0.05, 0.5).add(new THREE.BoxGeometry(2.55, 1.5, 0.04), GLASS, place(0, 2.53, HALF + 0.62, -0.46))
    b.finish(0.4, 0, 1.4).box(0, 3.02, HALF + 0.4, 1.3, 0.2, 0.05, '#ffab2b')
    for (const k of [-1, 1]) {
      b.finish(0.2, 0, 5).box(k * 0.95, 1.2, HALF + 1.28, 0.42, 0.12, 0.05, '#fff3cf')
      b.finish(0.3, 0, 2).box(k * 0.95, 1.04, HALF + 1.29, 0.42, 0.07, 0.05, '#ff2a1c')
    }
    b.finish(0.3, 0.4).box(0, 0.72, HALF + 1.2, 2.9, 0.22, 0.18, blue)
  }
  running(b, false)
  return b.geometry()
}
