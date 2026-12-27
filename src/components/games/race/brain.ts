import { Car, TOP } from './car'
import { HALF, STEP, type Track } from './track'

/* ---------- the network: 8 inputs, 8 hidden, 2 outputs ---------- */

export const EYES = [-1.3, -0.7, -0.25, 0, 0.25, 0.7, 1.3]
export const IN = EYES.length + 1
export const HID = 8
export const OUT = 2
export const GENES = (IN + 1) * HID + (HID + 1) * OUT
/** Metres it can see. */
export const SIGHT = 140

export class Brain {
  readonly seen = new Float32Array(IN)
  readonly mid = new Float32Array(HID)
  readonly act = new Float32Array(OUT)
  /** How well it has done so far, averaged over its runs. */
  score = 0
  runs = 0
  constructor(readonly w: Float32Array) {}

  /** Seven distances to the edge of the road and the current speed. Nothing else. `shift` moves where it thinks it is, in metres to the right. */
  look(c: Car, t: Track, shift = 0) {
    const [x, z] = [c.x - Math.sin(c.a) * shift, c.z + Math.cos(c.a) * shift]
    for (let k = 0; k < EYES.length; k++) {
      const dx = Math.cos(c.a + EYES[k])
      const dz = Math.sin(c.a + EYES[k])
      let far = 0
      while (far < SIGHT) {
        const gap = HALF - t.reach(x + dx * far, z + dz * far)
        if (gap <= 0.05) break
        far += Math.max(gap, 0.6)
      }
      this.seen[k] = Math.sqrt(Math.min(far, SIGHT) / SIGHT)
    }
    this.seen[IN - 1] = c.v / TOP
  }

  think() {
    const { w, seen, mid, act } = this
    let p = 0
    for (let h = 0; h < HID; h++) {
      let s = w[p++]
      for (let i = 0; i < IN; i++) s += w[p++] * seen[i]
      mid[h] = Math.tanh(s)
    }
    for (let o = 0; o < OUT; o++) {
      let s = w[p++]
      for (let h = 0; h < HID; h++) s += w[p++] * mid[h]
      act[o] = Math.tanh(s)
    }
  }
}

/** Grid boxes: eight metres apart, left and right in turn. Box 0 is at the front. */
export const box = (k: number): [number, number] => [-(6 + k * 8) / STEP, k % 2 ? 3 : -3]
