/** Small seeded generator, so a track or a city can be rebuilt from its number. */
export function rng(seed: number) {
  let a = seed * 2654435761
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
export type Rand = () => number
export const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v))
