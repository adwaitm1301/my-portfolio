interface Kept {
  dispose(): void
}

/**
 * Pictures and surfaces the circuits share. Each is made when a circuit first asks for it, and kept until the game
 * closes: one that is thrown away has to be painted and compiled all over again.
 */
export class Shelf {
  private things = new Map<string, unknown>()
  private bin: Kept[] = []

  /** `make` gets a function that notes down what must be cleaned up at the end. */
  take<T>(name: string, make: (own: <K extends Kept>(k: K) => K) => T) {
    if (!this.things.has(name))
      this.things.set(
        name,
        make((k) => {
          this.bin.push(k)
          return k
        }),
      )
    return this.things.get(name) as T
  }

  dispose() {
    for (const k of this.bin) k.dispose()
  }
}
