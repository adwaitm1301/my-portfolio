const SIDE = 12
const NONE: never[] = []
const key = (i: number, j: number) => i * 4096 + j

/** Things sorted into squares by where they are, so that only the neighbours need looking at. */
export class Nearby<T> {
  private cells = new Map<number, T[]>()

  /** Listed in every square within `room` of the box. */
  add(item: T, x1: number, x2: number, z1: number, z2: number, room = 3) {
    for (let i = Math.floor((x1 - room) / SIDE); i <= Math.floor((x2 + room) / SIDE); i++)
      for (let j = Math.floor((z1 - room) / SIDE); j <= Math.floor((z2 + room) / SIDE); j++) {
        const k = key(i, j)
        const c = this.cells.get(k)
        if (c) c.push(item)
        else this.cells.set(k, [item])
      }
  }
  at(x: number, z: number): readonly T[] {
    return this.cells.get(key(Math.floor(x / SIDE), Math.floor(z / SIDE))) ?? NONE
  }
  /** Every item, once. */
  all(f: (item: T) => void) {
    new Set([...this.cells.values()].flat()).forEach(f)
  }
  clear() {
    this.cells.clear()
  }
}
