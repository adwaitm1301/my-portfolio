/** Small synthesised effects, so there are no audio files to load. */
export class Sound {
  muted = false
  private ctx: AudioContext | null = null

  get context() {
    return this.ctx
  }
  private noise: AudioBuffer | null = null

  /** Browsers only allow audio after a click, so this runs from the start button. */
  wake() {
    try {
      this.ctx ??= new AudioContext()
      void this.ctx.resume()
      if (this.noise) return
      const n = this.ctx.createBuffer(1, this.ctx.sampleRate * 0.4, this.ctx.sampleRate)
      const d = n.getChannelData(0)
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1
      this.noise = n
    } catch {
      this.ctx = null
    }
  }

  shot(volume: number, tone = 1400, length = 0.13) {
    const c = this.ctx
    if (!c || !this.noise || this.muted || volume < 0.01) return
    const src = c.createBufferSource()
    src.buffer = this.noise
    const f = c.createBiquadFilter()
    f.type = 'lowpass'
    f.frequency.setValueAtTime(tone, c.currentTime)
    f.frequency.exponentialRampToValueAtTime(160, c.currentTime + length)
    const g = c.createGain()
    g.gain.setValueAtTime(volume, c.currentTime)
    g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + length)
    src.connect(f).connect(g).connect(c.destination)
    src.start()
    src.stop(c.currentTime + length)
  }

  tone(from: number, to: number, length: number, volume = 0.12) {
    const c = this.ctx
    if (!c || this.muted) return
    const o = c.createOscillator()
    const g = c.createGain()
    o.type = 'triangle'
    o.frequency.setValueAtTime(from, c.currentTime)
    o.frequency.exponentialRampToValueAtTime(to, c.currentTime + length)
    g.gain.setValueAtTime(volume, c.currentTime)
    g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + length)
    o.connect(g).connect(c.destination)
    o.start()
    o.stop(c.currentTime + length)
  }

  /** Somebody else's horn. `tone` is 0 to 1 and belongs to that vehicle, `pan` is -1 for left. */
  horn(kind: string, tone: number, long: boolean, volume: number, pan: number) {
    const c = this.ctx
    if (!c || this.muted || volume < 0.004) return
    const small = kind === 'scooter' || kind === 'couple'
    const [low, wave]: [number, OscillatorType] = kind === 'bus' || kind === 'truck' ? [185, 'sawtooth'] : kind === 'auto' || kind === 'share' ? [430, 'square'] : small ? [560, 'square'] : kind === 'cycle' ? [1900, 'sine'] : [360, 'sawtooth']
    const note = low * (0.9 + tone * 0.3)
    const g = c.createGain()
    const f = c.createBiquadFilter()
    f.type = 'lowpass'
    f.frequency.value = 900 + volume * 9000
    const side = c.createStereoPanner()
    side.pan.value = pan
    f.connect(g).connect(side).connect(c.destination)
    g.gain.value = 0
    // peep, peep-peep, or leaning on it
    const beeps = long ? [[0, 0.5 + tone * 0.4]] : tone < 0.4 ? [[0, 0.1], [0.16, 0.12]] : tone < 0.7 ? [[0, 0.16]] : [[0, 0.08], [0.13, 0.08], [0.26, 0.2]]
    const end = beeps[beeps.length - 1][0] + beeps[beeps.length - 1][1] + 0.05
    for (const [at, l] of beeps) {
      g.gain.setTargetAtTime(volume * (wave === 'sine' ? 0.7 : 0.42), c.currentTime + at, 0.008)
      g.gain.setTargetAtTime(0, c.currentTime + at + l, 0.014)
    }
    for (const k of kind === 'cycle' ? [1] : [1, 1.26]) {
      const o = c.createOscillator()
      o.type = wave
      o.frequency.value = note * k
      o.connect(f)
      o.start()
      o.stop(c.currentTime + end + 0.05)
    }
  }

  private motor: { a: OscillatorNode; b: OscillatorNode; g: GainNode; f: BiquadFilterNode } | null = null

  /** An engine note. `push` is the share of top speed, `gas` whether the foot is down. */
  engine(push: number, gas: boolean) {
    const c = this.ctx
    if (!c) return
    if (!this.motor) {
      const [a, b, g, f] = [c.createOscillator(), c.createOscillator(), c.createGain(), c.createBiquadFilter()]
      a.type = 'sawtooth'
      b.type = 'square'
      f.type = 'lowpass'
      g.gain.value = 0
      a.connect(f)
      b.connect(f)
      f.connect(g).connect(c.destination)
      a.start()
      b.start()
      this.motor = { a, b, g, f }
    }
    // eight gears: the note climbs, then drops at each change
    const gear = Math.min(7, Math.floor(push * 8))
    const note = 105 + (push * 8 - gear) * 95 + gear * 17
    const { a, b, g, f } = this.motor
    const at = c.currentTime
    a.frequency.setTargetAtTime(note, at, 0.03)
    b.frequency.setTargetAtTime(note * 1.503, at, 0.03)
    f.frequency.setTargetAtTime(500 + push * 1700 + (gas ? 700 : 0), at, 0.05)
    g.gain.setTargetAtTime(this.muted ? 0 : gas ? 0.05 : 0.026, at, 0.06)
  }

  quiet() {
    if (this.ctx) this.motor?.g.gain.setTargetAtTime(0, this.ctx.currentTime, 0.1)
  }

  close() {
    this.motor = null
    void this.ctx?.close()
    this.ctx = null
  }
}
