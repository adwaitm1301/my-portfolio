/** Everything you hear in the race, made on the spot. No audio files. */
export class Engine {
  private ctx: AudioContext | null = null
  private out: GainNode | null = null
  private hiss: AudioBuffer | null = null
  private quiet = false
  private mine: Motor | null = null
  private theirs: (Motor & { pan: StereoPannerNode }) | null = null
  private tyres: Rustle | null = null
  private ground: Rustle | null = null
  private wind: Rustle | null = null
  private fans: Rustle | null = null

  /** Browsers only allow sound after a click, so this runs from a button. */
  wake() {
    try {
      if (!this.ctx) this.build()
      void this.ctx?.resume()
    } catch {
      this.ctx = null
    }
  }

  get muted() {
    return this.quiet
  }
  set muted(v: boolean) {
    this.quiet = v
    if (this.ctx && this.out) this.out.gain.setTargetAtTime(v ? 0 : 1, this.ctx.currentTime, 0.04)
  }

  private build() {
    const c = (this.ctx = new AudioContext())
    const squeeze = c.createDynamicsCompressor()
    this.out = c.createGain()
    this.out.gain.value = this.quiet ? 0 : 1
    this.out.connect(squeeze).connect(c.destination)
    const n = c.createBuffer(1, c.sampleRate * 2, c.sampleRate)
    const d = n.getChannelData(0)
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1
    this.hiss = n
    this.mine = this.motor(this.out)
    const pan = c.createStereoPanner()
    pan.connect(this.out)
    this.theirs = { ...this.motor(pan), pan }
    this.tyres = this.rustle('bandpass', 1150, 5)
    this.ground = this.rustle('lowpass', 260, 0.7)
    this.wind = this.rustle('bandpass', 520, 0.6)
    this.fans = this.rustle('bandpass', 760, 0.8)
  }

  /** Six cylinders: strong even harmonics over a low note, slightly dirty. */
  private motor(to: AudioNode): Motor {
    const c = this.ctx!
    const parts = [0, 0.32, 1, 0.24, 0.62, 0.18, 0.5, 0.1, 0.26, 0.07, 0.2, 0.05, 0.12]
    const wave = c.createPeriodicWave(new Float32Array(parts.length), Float32Array.from(parts))
    const drive = c.createWaveShaper()
    drive.curve = Float32Array.from({ length: 257 }, (_, i) => Math.tanh((i / 128 - 1) * 2.4))
    const tone = c.createBiquadFilter()
    tone.type = 'lowpass'
    tone.Q.value = 1.2
    const vol = c.createGain()
    vol.gain.value = 0
    const osc = [-6, 7].map((cents) => {
      const o = c.createOscillator()
      o.setPeriodicWave(wave)
      o.detune.value = cents
      o.connect(drive)
      o.start()
      return o
    })
    drive.connect(tone).connect(vol).connect(to)
    return { osc, tone, vol }
  }

  private rustle(type: BiquadFilterType, freq: number, sharp: number): Rustle {
    const c = this.ctx!
    const src = c.createBufferSource()
    src.buffer = this.hiss
    src.loop = true
    const tone = c.createBiquadFilter()
    tone.type = type
    tone.frequency.value = freq
    tone.Q.value = sharp
    const vol = c.createGain()
    vol.gain.value = 0
    src.connect(tone).connect(vol).connect(this.out!)
    src.start()
    return { tone, vol }
  }

  /** Your car. `revs` and `gas` from 0 to 1, `slide` how hard the tyres complain, `rough` how loose the ground is. */
  drive(revs: number, gas: number, speed: number, slide: number, rough: number) {
    const { ctx, mine, tyres, ground, wind } = this
    if (!ctx || !mine || !tyres || !ground || !wind) return
    const at = ctx.currentTime
    for (const o of mine.osc) o.frequency.setTargetAtTime(62 + revs * 205, at, 0.022)
    mine.tone.frequency.setTargetAtTime(700 + revs * 2300 + gas * 1500, at, 0.05)
    mine.vol.gain.setTargetAtTime(0.026 + gas * 0.034 + revs * 0.012, at, 0.05)
    tyres.vol.gain.setTargetAtTime(Math.min(0.09, slide * 0.09), at, 0.05)
    tyres.tone.frequency.setTargetAtTime(900 + speed * 5, at, 0.1)
    ground.vol.gain.setTargetAtTime(Math.min(0.32, rough * 0.32), at, 0.04)
    wind.vol.gain.setTargetAtTime(Math.min(0.05, (speed / 89) ** 2 * 0.05), at, 0.1)
  }

  /** The nearest other car: how far away, on which side, and how fast it comes closer. */
  other(revs: number, far: number, side: number, closing: number) {
    const { ctx, theirs } = this
    if (!ctx || !theirs) return
    const at = ctx.currentTime
    for (const o of theirs.osc) o.frequency.setTargetAtTime((58 + revs * 200) * (1 + closing / 340), at, 0.04)
    theirs.tone.frequency.setTargetAtTime(500 + 2600 / (1 + far * 0.05), at, 0.06)
    theirs.vol.gain.setTargetAtTime(far > 160 ? 0 : 0.04 / (1 + (far / 9) ** 1.5), at, 0.06)
    theirs.pan.pan.setTargetAtTime(Math.max(-0.9, Math.min(0.9, side)), at, 0.06)
  }

  cheer(level: number) {
    if (this.ctx && this.fans) this.fans.vol.gain.setTargetAtTime(level * 0.05, this.ctx.currentTime, 0.4)
  }

  /** Contact. `force` in metres a second. */
  thud(force: number, volume = 1) {
    const { ctx, out, hiss } = this
    if (!ctx || !out || !hiss) return
    const at = ctx.currentTime
    const loud = Math.min(0.5, 0.05 + force * 0.035) * volume
    if (loud < 0.01) return
    const src = ctx.createBufferSource()
    src.buffer = hiss
    const f = ctx.createBiquadFilter()
    f.type = 'lowpass'
    f.frequency.setValueAtTime(900 + force * 180, at)
    f.frequency.exponentialRampToValueAtTime(140, at + 0.22)
    const g = ctx.createGain()
    g.gain.setValueAtTime(loud, at)
    g.gain.exponentialRampToValueAtTime(0.001, at + 0.28)
    src.connect(f).connect(g).connect(out)
    src.start(at, Math.random())
    src.stop(at + 0.3)
  }

  beep(note: number, length = 0.14, volume = 0.07) {
    const { ctx, out } = this
    if (!ctx || !out) return
    const at = ctx.currentTime
    const o = ctx.createOscillator()
    const g = ctx.createGain()
    o.type = 'triangle'
    o.frequency.value = note
    g.gain.setValueAtTime(volume, at)
    g.gain.exponentialRampToValueAtTime(0.001, at + length)
    o.connect(g).connect(out)
    o.start(at)
    o.stop(at + length)
  }

  /** Nobody is driving. */
  still() {
    const { ctx } = this
    if (!ctx) return
    for (const k of [this.mine, this.theirs, this.tyres, this.ground, this.wind, this.fans]) k?.vol.gain.setTargetAtTime(0, ctx.currentTime, 0.12)
  }

  close() {
    void this.ctx?.close()
    this.ctx = null
  }
}

interface Rustle {
  tone: BiquadFilterNode
  vol: GainNode
}
interface Motor extends Rustle {
  osc: OscillatorNode[]
}
