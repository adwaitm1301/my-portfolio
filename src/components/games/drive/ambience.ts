/* What the city sounds like from the cab, made from noise on the spot: surf, chatter, trains, rain and drums. */

export interface Around {
  /** Metres to each thing. */
  sea: number
  people: number
  train: number
  drums: number
  /** How hard it is raining, 0 to 1. */
  rain: number
  muted: boolean
}

type Layer = { g: GainNode; f: BiquadFilterNode }

const near = (d: number, reach: number) => Math.max(0, 1 - d / reach) ** 2

export class Ambience {
  private out: GainNode
  private noise: AudioBuffer
  private surf: Layer
  private talk: Layer
  private voices: Layer
  private rumble: Layer
  private rain: Layer
  private t = 0
  private babble = 1
  private due = 0
  private clack = 0
  private beat = 0
  private drum = 0
  private owed = 0

  constructor(private c: AudioContext) {
    this.out = c.createGain()
    this.out.connect(c.destination)
    this.noise = c.createBuffer(1, c.sampleRate * 3, c.sampleRate)
    const d = this.noise.getChannelData(0)
    let brown = 0
    for (let i = 0; i < d.length; i++) {
      const white = Math.random() * 2 - 1
      brown = (brown + white * 0.04) / 1.01
      d[i] = white * 0.5 + brown * 2
    }
    this.surf = this.layer('lowpass', 600, 0.5)
    this.talk = this.layer('bandpass', 420, 1.4)
    this.voices = this.layer('bandpass', 1150, 3)
    this.rumble = this.layer('lowpass', 150, 0.8)
    this.rain = this.layer('highpass', 1600, 0.4)
  }

  private layer(type: BiquadFilterType, at: number, q: number): Layer {
    const src = this.c.createBufferSource()
    src.buffer = this.noise
    src.loop = true
    const f = this.c.createBiquadFilter()
    f.type = type
    f.frequency.value = at
    f.Q.value = q
    const g = this.c.createGain()
    g.gain.value = 0
    src.connect(f).connect(g).connect(this.out)
    src.start(0, Math.random() * 2)
    return { g, f }
  }

  private set(l: Layer, v: number, lag = 0.25) {
    l.g.gain.setTargetAtTime(v, this.c.currentTime, lag)
  }

  /** One short knock: a slice of noise, or a note that falls. */
  private hit(volume: number, from: number, to: number, length: number, rough: boolean) {
    const c = this.c
    const g = c.createGain()
    g.gain.setValueAtTime(volume, c.currentTime)
    g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + length)
    g.connect(this.out)
    if (rough) {
      const src = c.createBufferSource()
      src.buffer = this.noise
      const f = c.createBiquadFilter()
      f.type = 'bandpass'
      f.frequency.value = from
      src.connect(f).connect(g)
      src.start(0, Math.random() * 2)
      src.stop(c.currentTime + length)
      return
    }
    const o = c.createOscillator()
    o.frequency.setValueAtTime(from, c.currentTime)
    o.frequency.exponentialRampToValueAtTime(to, c.currentTime + length)
    o.connect(g)
    o.start()
    o.stop(c.currentTime + length)
  }

  step(dt: number, a: Around) {
    this.t += dt
    // fifteen times a second is as fine as an ear needs
    if ((this.owed += dt) < 1 / 15) return
    this.owed = 0
    this.out.gain.setTargetAtTime(a.muted ? 0 : 1, this.c.currentTime, 0.1)
    if (a.muted) return
    // two swells that never quite line up
    const swell = 0.55 + 0.3 * Math.sin(this.t * 0.7) + 0.15 * Math.sin(this.t * 1.73)
    this.set(this.surf, near(a.sea, 70) * 0.11 * swell)
    this.surf.f.frequency.setTargetAtTime(350 + swell * 700, this.c.currentTime, 0.4)

    // chatter rises and falls in bursts
    if (this.t > this.due) {
      this.due = this.t + 0.09 + Math.random() * 0.16
      this.babble = 0.4 + Math.random()
      this.voices.f.frequency.setTargetAtTime(800 + Math.random() * 900, this.c.currentTime, 0.05)
    }
    const crowd = near(a.people, 75)
    this.set(this.talk, crowd * 0.09 * this.babble, 0.08)
    this.set(this.voices, crowd * 0.035 * (1.4 - this.babble * 0.7), 0.05)

    const train = near(a.train, 110)
    this.set(this.rumble, train * 0.5)
    // wheels over a rail joint, in pairs
    if (train > 0.04 && this.t > this.clack) {
      this.clack = this.t + (this.beat++ % 2 ? 0.46 : 0.13)
      this.hit(train * 0.22, 900, 900, 0.07, true)
    }

    this.set(this.rain, a.rain * 0.085)

    const drums = near(a.drums, 80)
    if (drums > 0.01 && this.t > this.drum) {
      this.drum = this.t + 0.2
      const i = this.beat++ % 8
      if (i === 0 || i === 3 || i === 4) this.hit(drums * 0.32, 130, 52, 0.22, false)
      if (i !== 3) this.hit(drums * (i % 2 ? 0.09 : 0.14), 1900, 1900, 0.06, true)
    }
  }

  /** Read a station announcement in an Indian voice, if this computer has one. */
  announce(text: string) {
    const s = window.speechSynthesis
    const voice = s?.getVoices().find((v) => v.lang.replace('_', '-') === 'en-IN')
    if (!voice || s.speaking) return
    const u = new SpeechSynthesisUtterance(text)
    Object.assign(u, { voice, rate: 0.92, volume: 0.7 })
    s.speak(u)
  }

  dispose() {
    window.speechSynthesis?.cancel()
    this.out.disconnect()
  }
}
