import { ARM_L, ARM_R, ELBOW_L, ELBOW_R, HIP_L, HIP_R, KNEE_L, KNEE_R, LEAN, NOD, OUT_L, OUT_R, TURN, TWIST } from './puppets'

/* Everything a body can do, written as joint angles for one moment in time. */

export type Pose = Float32Array
export type Act =
  | 'walk'
  | 'stand'
  | 'talk'
  | 'listen'
  | 'text'
  | 'call'
  | 'sit'
  | 'hail'
  | 'hang'
  | 'photo'
  | 'pose'
  | 'sip'
  | 'serve'
  | 'jump'
  | 'scold'
  | 'halt'
  | 'feed'
  | 'sell'
  | 'direct'
  | 'push'
  | 'bat'
  | 'swing'
  | 'bowl'
  | 'crouch'
  | 'trot'
  | 'graze'

const { sin, cos, max, min, PI } = Math
const [HIP, THIGH] = [0.9, 0.41]

/** How wide the legs swing at a speed, and how much ground one full cycle covers. */
const swing = (v: number) => min(0.74, 0.2 + v * 0.17)
export const stride = (v: number) => 3.6 * sin(swing(v))

/** How far a body sinks so that its lower foot is on the ground. */
export function sink(p: Pose) {
  const foot = (a: number, k: number) => HIP - THIGH * cos(a) - (HIP - THIGH) * cos(a + k)
  return min(foot(p[HIP_L], p[KNEE_L]), foot(p[HIP_R], p[KNEE_R]))
}

function legs(p: Pose, l: number, lk: number, r: number, rk: number) {
  p[HIP_L] = l
  p[KNEE_L] = lk
  p[HIP_R] = r
  p[KNEE_R] = rk
}
function left(p: Pose, arm: number, elbow: number, out = 0.08) {
  p[ARM_L] = arm
  p[ELBOW_L] = elbow
  p[OUT_L] = out
}
function right(p: Pose, arm: number, elbow: number, out = 0.08) {
  p[ARM_R] = arm
  p[ELBOW_R] = elbow
  p[OUT_R] = out
}
const pulse = (t: number, every: number, on: number) => {
  const k = ((t % every) + every) % every
  return min(1, max(0, min(k, on - k) * 4))
}

/** `t` is seconds on this person's own clock, `step` how far through a stride they are, `v` their speed. */
export function strike(p: Pose, act: Act, t: number, step: number, v: number, own: number) {
  p.fill(0)
  const breath = sin(t * 1.7 + own) * 0.012
  // nobody stands perfectly still: weight goes from one leg to the other
  const shift = sin(t * 0.43 + own * 3)
  legs(p, 0.05 + shift * 0.02, -0.07 - max(0, shift) * 0.12, -0.04 - shift * 0.02, -0.05 - max(0, -shift) * 0.12)
  left(p, 0.04 + breath, 0.22)
  right(p, 0.02 - breath, 0.25)
  p[LEAN] = breath
  p[TURN] = sin(t * 0.31 + own * 7) * 0.45 * pulse(t + own * 9, 7, 3.4)
  p[NOD] = -0.02

  switch (act) {
    case 'walk': {
      const A = swing(v)
      const run = min(1, max(0, (v - 2.1) / 1.4))
      const leg = (a: number) => [A * sin(a) + run * 0.12, -(0.08 + (1.9 + run * 0.9) * A * max(0, cos(a + 0.45)) ** 1.6)]
      const [l, r] = [leg(step), leg(step + PI)]
      legs(p, l[0], l[1], r[0], r[1])
      const k = 0.72 + run * 0.5
      left(p, -A * k * sin(step), 0.28 + run * 1.15 + max(0, -sin(step)) * 0.2, 0.07)
      right(p, A * k * sin(step), 0.28 + run * 1.15 + max(0, sin(step)) * 0.2, 0.07)
      p[LEAN] = 0.02 + v * 0.016 + run * 0.07
      p[TWIST] = -0.07 * sin(step)
      p[NOD] = 0.02 + run * 0.06
      p[TURN] *= 0.6
      break
    }
    case 'talk': {
      const b = 0.5 + 0.5 * sin(t * 0.9 + own * 5)
      right(p, 0.45 + 0.24 * sin(t * 4.3 + own), 1.15 + 0.4 * sin(t * 3.1 + own * 2), 0.18 + 0.2 * b * sin(t * 2.3))
      left(p, 0.12 + b * (0.36 + 0.2 * sin(t * 3.7)), 0.4 + b * (0.75 + 0.35 * sin(t * 2.9 + 1)), 0.12)
      p[NOD] = 0.05 * sin(t * 5.1 + own)
      p[TURN] = 0.16 * sin(t * 1.1 + own)
      p[LEAN] = 0.03 + 0.03 * sin(t * 1.3)
      break
    }
    case 'listen': {
      if (own % 0.5 < 0.25) {
        // arms folded
        left(p, 0.62, 1.85, -0.42)
        right(p, 0.5, 1.95, -0.36)
      } else right(p, -0.32, 0.95, 0.42)
      p[NOD] = 0.03 + 0.09 * max(0, sin(t * 6)) * pulse(t + own * 4, 4.2, 1.2)
      p[TURN] = 0.1 * sin(t * 0.7 + own)
      break
    }
    case 'text':
      right(p, 0.52, 1.42 + 0.02 * sin(t * 9), 0.02)
      left(p, 0.4, 1.35, -0.12)
      p[NOD] = 0.42
      p[TURN] = 0
      break
    case 'call':
      right(p, 0.72, 2.42, 0.42)
      left(p, 0.15 + 0.25 * pulse(t + own, 3.1, 1.4), 0.3 + 0.8 * pulse(t + own, 3.1, 1.4))
      p[TURN] = -0.12 + 0.3 * sin(t * 0.5)
      break
    case 'sit':
      legs(p, 1.46, -1.4 + 0.08 * sin(t * 1.1 + own), 1.42, -1.34 - 0.08 * sin(t * 0.9 + own * 2))
      left(p, 0.42, 0.72, 0.02)
      right(p, 0.38, 0.78, 0.02)
      p[LEAN] = 0.06
      p[TURN] = 0.5 * sin(t * 0.21 + own * 6) * pulse(t + own * 5, 9, 5)
      break
    case 'hail':
      right(p, 2.3, 0.35 + 0.42 * sin(t * 8.5), 0.34)
      p[LEAN] = 0.05
      p[TURN] = 0
      break
    case 'hang':
      // one hand on the pole, weight out over the step
      legs(p, 0.16, -0.12, -0.12, -0.06)
      right(p, 1.72 + 0.03 * sin(t * 2.1), 0.42, 0.06)
      left(p, -0.12 + breath * 3, 0.3, 0.16)
      p[LEAN] = 0.05 + 0.02 * sin(t * 1.9)
      p[TURN] = 0.18 * sin(t * 0.4)
      break
    case 'photo':
      right(p, 1.18, 0.86, -0.1)
      left(p, 1.18, 0.86, -0.1)
      p[LEAN] = -0.05
      p[TURN] = 0
      break
    case 'pose': {
      const k = Math.floor(t / 2.6 + own * 4) % 3
      if (k === 0) right(p, 2.6, 0.2, 0.5)
      if (k === 1) {
        right(p, 0.25, 1.35, 0.95)
        left(p, 0.25, 1.35, 0.95)
      }
      if (k === 2) {
        right(p, 0.3, 0.2, 1.25)
        left(p, 0.3, 0.2, 1.25)
      }
      p[TURN] = 0
      break
    }
    case 'sip': {
      const k = pulse(t + own * 3, 4.6, 1.7)
      right(p, 0.35 + 0.42 * k, 1.35 + 0.78 * k, 0.08)
      p[NOD] = -0.12 * k
      break
    }
    case 'serve':
      right(p, 0.85 + 0.16 * sin(t * 5.2), 0.95 + 0.18 * cos(t * 5.2), 0.1 * cos(t * 5.2))
      left(p, 0.7, 0.95 + 0.1 * sin(t * 2), 0.05)
      p[NOD] = 0.3
      p[LEAN] = 0.1
      break
    case 'jump':
      legs(p, 0.62, -0.7, -0.35, -0.75)
      left(p, 0.9, 0.5, 1.15)
      right(p, 0.9, 0.5, 1.15)
      p[LEAN] = -0.12
      p[TURN] = 0
      break
    case 'scold':
      right(p, 1.75, 1.35 + 0.42 * sin(t * 13), 0.22)
      left(p, -0.35, 1.0, 0.45)
      p[LEAN] = 0.12
      p[TURN] = 0
      break
    case 'halt': {
      // the palm that stops Mumbai traffic
      const A = swing(v)
      const leg = (a: number) => [A * sin(a), -(0.08 + 1.9 * A * max(0, cos(a + 0.45)) ** 1.6)]
      const [l, r] = [leg(step), leg(step + PI)]
      if (v > 0.15) legs(p, l[0], l[1], r[0], r[1])
      left(p, 0.1 - 0.3 * sin(step), 0.3)
      right(p, 0.28, 0.22, 1.32)
      p[TURN] = 0.75
      break
    }
    case 'feed':
      right(p, 0.85 + 0.4 * pulse(t, 1.6, 0.6), 0.4, 0.25)
      p[NOD] = 0.32
      p[LEAN] = 0.1
      break
    case 'sell':
      right(p, 1.0, 1.25, 0.12)
      left(p, 0.5 + 0.7 * pulse(t + own, 3.4, 1.5), 0.6, 0.2)
      break
    case 'direct': {
      const k = Math.floor(t / 2.4) % 3
      if (k === 0) {
        right(p, 2.9, 0.1, 0.15)
        left(p, 0.1, 0.2)
      } else if (k === 1) {
        left(p, 0.2, 0.15, 1.4)
        right(p, 0.6, 0.9 + 0.75 * sin(t * 6), 0.85)
      } else {
        right(p, 0.1, 0.1, 1.45)
        left(p, 0.1, 0.1, 1.45)
      }
      p[TURN] = 0.4 * sin(t * 1.3)
      break
    }
    case 'push': {
      const A = swing(v)
      const leg = (a: number) => [A * sin(a) - 0.12, -(0.12 + 1.8 * A * max(0, cos(a + 0.45)) ** 1.6)]
      const [l, r] = [leg(step), leg(step + PI)]
      if (v > 0.05) legs(p, l[0], l[1], r[0], r[1])
      left(p, 0.95, 0.35, -0.05)
      right(p, 0.95, 0.35, -0.05)
      p[LEAN] = 0.3
      p[NOD] = -0.2
      break
    }
    case 'bat':
      legs(p, 0.22, -0.42, -0.16, -0.34)
      left(p, 0.62 + 0.06 * sin(t * 5), 0.42, -0.34)
      right(p, 0.42 + 0.06 * sin(t * 5), 0.55, -0.22)
      p[LEAN] = 0.34
      p[NOD] = -0.2
      p[TURN] = 0.2
      break
    case 'swing': {
      // `step` runs from 0 to 1 through the stroke
      const k = min(1, step * 1.25)
      const s = sin(k * PI * 0.5)
      legs(p, 0.22 + 0.3 * s, -0.4 + 0.2 * s, -0.18 - 0.2 * s, -0.34)
      right(p, -1.1 + 3.1 * s, 0.35, -0.12)
      left(p, -0.7 + 2.6 * s, 0.5, -0.3)
      p[TWIST] = -0.7 + 1.5 * s
      p[LEAN] = 0.26 - 0.14 * s
      p[TURN] = 0.3 - 0.4 * s
      break
    }
    case 'bowl': {
      const s = min(1, step)
      legs(p, 0.55 - 0.9 * s, -0.25, -0.5 + 1.1 * s, -0.5 * (1 - s))
      right(p, -1.7 + 5.2 * s, 0.05, 0.12)
      left(p, 2.4 - 2.9 * s, 0.35, 0.3)
      p[LEAN] = -0.16 + 0.55 * s
      break
    }
    case 'crouch':
      legs(p, 0.95, -1.35, 0.85, -1.3)
      left(p, 0.75, 0.75, -0.08)
      right(p, 0.75, 0.75, -0.08)
      p[LEAN] = 0.45
      p[NOD] = -0.35
      break
    case 'trot':
    case 'graze': {
      // on four legs: the back pair on the leg angles, the front pair on the arms
      const A = min(0.5, v * 0.34)
      const leg = (a: number) => [A * sin(a), -1.5 * A * max(0, cos(a + 0.4))]
      const [a, b, c, d] = [leg(step), leg(step + PI), leg(step + PI * 0.9), leg(step - PI * 0.1)]
      legs(p, a[0], a[1], b[0], b[1])
      left(p, c[0], -c[1], 0)
      right(p, d[0], -d[1], 0)
      p[LEAN] = 0
      p[NOD] = act === 'graze' ? 0.75 + 0.1 * sin(t * 3) : 0.06 * sin(step * 2)
      p[TURN] = 0.3 * sin(t * 0.5 + own * 5)
    }
  }
}

/** Swap left and right. */
export function mirror(p: Pose) {
  for (const [a, b] of [[HIP_L, HIP_R], [KNEE_L, KNEE_R], [ARM_L, ARM_R], [ELBOW_L, ELBOW_R], [OUT_L, OUT_R]]) [p[a], p[b]] = [p[b], p[a]]
  p[TURN] *= -1
  p[TWIST] *= -1
}
