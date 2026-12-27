import * as THREE from 'three'
import { Stage, Wheel } from '../shared/kit'
import type { Look } from '../shared/look'
import { clamp, rng } from '../shared/rand'
import { DT, TOP } from './car'
import { LANDS, LINES, type Place } from './circuits'
import { Dust } from './dust'
import { Engine } from './engine'
import { Eye, VIEWS } from './eye'
import { FAMILY } from './family'
import { Flood } from './flood'
import { Fleet, type Pose } from './fleet'
import { Guide } from './guide'
import { quickest, type Line } from './line'
import { SETTINGS } from './places'
import { practice, Race, zones, type Entry, type Form, type Racer } from './race'
import { print } from './sheet'
import { Shelf } from './shelf'
import { tarmac } from './tarmac'
import { STEP, Track } from './track'
import { World } from './world'

/** One of the real circuits, or a made-up one. */
export type Where = Place | 'made'
/** `intro` shows the bots racing on television. `race` is yours, and `done` is after your flag. */
export type Phase = 'intro' | 'race' | 'done'

export interface Row {
  id: number
  place: number
  name: string
  tone: string
  you: boolean
  gen: number
  /** Race time, or 0 while it is still out there. */
  time: number
  behind: number
  laps: number
  best: number
  penalty: number
}
export interface Result {
  rows: Row[]
  laps: number
  /** The highest generation you beat along with everything below it. 0 if the first one beat you. */
  beaten: number
  quickest: number
}
export type Mood = 'plain' | 'good' | 'bad'

interface Events {
  /** How much of the next circuit stands, from 0 to 1, and its road as soon as that is known. */
  build(part: number, road: Track | null): void
  phase(p: Phase): void
  result(r: Result): void
  hold(on: boolean): void
  say(text: string, mood: Mood): void
  frame(s: RaceScene): void
}

export const YOURS = '#ff6f4a'
/** From the youngest driver to the oldest. */
const TEAMS = ['#97a1ac', '#1f7a4d', '#e3b21c', '#1d4f9e', '#0e8f92', '#7b3a8f', '#c2161f']
const WINDOWS = ['faceA', 'faceB', 'faceC', 'shops'] as const
/** How far you can see, in metres. */
const FAR = 2900

const at = new THREE.Vector3()
const rest = (ms = 0) => new Promise<void>((go) => setTimeout(go, ms))
const bend = (a: number, b: number) => Math.atan2(Math.sin(b - a), Math.cos(b - a))

/** What a car's body is doing on its springs, remembered from picture to picture. */
interface Trim {
  pose: Pose
  v: number
  push: number
  fresh: boolean
}
const newTrim = (): Trim => ({ pose: { x: 0, y: 0, z: 0, yaw: 0, pitch: 0, lean: 0, steer: 0, roll: 0, wing: 0, stop: 0, scale: 1 }, v: 0, push: 0, fresh: true })

export class RaceScene extends Stage {
  readonly wheel = new Wheel()
  readonly sound = new Engine()
  phase: Phase = 'intro'
  /** Is there a whole circuit to drive on? */
  ready = false
  private gone = false
  private shelf = new Shelf()
  paused = false
  /** Coloured marks along the quickest line. */
  help = true
  race: Race | null = null
  track!: Track
  line!: Line
  forms: Form[] = []
  private world!: World
  private eye!: Eye
  private fleet: Fleet
  private dust = new Dust()
  private flood = new Flood()
  private trims: Trim[] = []
  private tones: string[] = []
  private star = 0
  private starAt = 0
  private laps = 3
  private flown = 0
  private guide = new Guide()
  private bounce = new THREE.HemisphereLight('#000000', '#000000', 1)
  private shift = 0
  private slow = 0
  private endAt = 0
  private jolt = 0
  private font: string
  private known = { lamps: 0, going: false, spun: false, warnings: 0, done: 0, ready: false, place: 0, record: 0 }

  /** Call `open` once to get going. */
  constructor(canvas: HTMLCanvasElement, look: Look, public where: Where, private on: Events, private calm: boolean) {
    super(canvas, look, SETTINGS[where].hour, 0.0005)
    this.camera.far = FAR
    this.font = getComputedStyle(canvas).fontFamily
    print(look, this.font)
    tarmac(look)
    this.flood.wire(look)
    // light thrown back up by the ground, so nothing overhead turns green
    this.bounce.groundColor.setRGB(0.3, 0.17, 0.42)
    this.scene.add(this.bounce)
    this.fleet = new Fleet(look, 8, 8, this.font)
    this.scene.add(this.fleet.group, this.dust.group)

    this.scene.add(this.guide.mesh)

    this.wheel.onKey = (k) => this.key(k)
    addEventListener('keydown', this.glance)
    addEventListener('keyup', this.glance)
    canvas.addEventListener('webglcontextrestored', this.again)
    document.addEventListener('visibilitychange', this.away)
  }

  async open() {
    await this.move(this.where)
    if (!this.gone) this.run()
  }

  private key(k: string) {
    if (this.phase !== 'race' || !this.race) return
    if (k === 'KeyP' || k === 'Escape') this.pause()
    if (this.paused) return
    if (k === 'KeyR') this.rescue()
    if (k === 'KeyC') this.nextView()
    if (k === 'KeyL') this.help = !this.help
  }

  nextView() {
    if (this.phase !== 'race') return
    this.eye.view = (this.eye.view + 1) % VIEWS.length
    this.eye.cut()
    this.on.say(VIEWS[this.eye.view], 'plain')
  }
  /** Hold B to see who is behind you. */
  private glance = (e: KeyboardEvent) => {
    if (e.code === 'KeyB') this.eye.behind = e.type === 'keydown'
  }
  /** The graphics driver dropped the page and came back. Everything returns by itself but the sky and the shadows, which are drawn only once. */
  private again = () => {
    const { hour } = this
    this.hour = null!
    this.light(hour)
    this.renderer.shadowMap.needsUpdate = true
  }
  /** Another tab is in front. The race waits, and so does the noise. */
  private away = () => {
    if (!document.hidden) return
    if (this.phase === 'race' && !this.paused) this.pause()
    else this.sound.still()
  }
  rescue() {
    const { race } = this
    if (race?.you && race.phase === 'race' && !race.you.finish) {
      race.rescue(race.you)
      this.trims[race.you.id].fresh = true
      this.eye.cut()
    }
  }
  pause(on = !this.paused) {
    this.paused = on
    if (on) this.sound.still()
    this.wheel.clear()
    this.on.hold(on)
  }
  /** The colour of a car. */
  tone(id: number) {
    return this.tones[id]
  }

  private go(p: Phase) {
    this.phase = p
    if (this.paused) this.pause(false)
    this.on.phase(p)
  }

  /** Let the family learn its way round the circuit `where` points at, then build it, a piece at a time. Yields how far it has got. */
  private *lay(): Generator<number, void> {
    const { where, scene } = this
    const t = (this.track = where === 'made' ? new Track(1 + Math.floor(Math.random() * 9999)) : new Track(3, LINES[where], LANDS[where]))
    const line = (this.line = quickest(t))
    yield 0.06
    this.forms = []
    for (const e of FAMILY) {
      this.forms.push(practice(t, line, e, rng(5)))
      yield 0.06 + 0.24 * (this.forms.length / FAMILY.length)
    }
    this.forms.sort((a, b) => a.lap - b.lap)

    this.world?.dispose()
    const set = SETTINGS[where]
    this.light(set.hour)
    // shade is lit by everything the sun falls on, and not by the blue sky alone
    this.bounce.color.setRGB(0.66, 0.48, 0.2).multiplyScalar(set.hour.day)
    // and by day the lamps behind the windows hardly show
    for (const k of WINDOWS) {
      const m = this.look.m[k]
      m.userData.full ??= m.emissiveIntensity
      m.emissiveIntensity = m.userData.full * (1 - 0.86 * set.hour.day)
    }
    yield 0.34
    const wings = zones(t, line)
    const world = (this.world = new World(this.look, this.shelf, this.flood, this.heaven, t, line, set, where, this.font))
    yield 0.4
    for (const part of world.raise(wings)) yield 0.4 + 0.52 * part
    this.flood.aim(t, set.flood?.[0], set.flood?.[1])
    yield 0.94
    scene.add(world.group)
    this.fleet.light(set.hour)
    this.guide.lay(t, line)
    this.shade(0, 0, t.size + 30)
    this.sun.shadow.radius = 1.6
    // thinner air over a bigger circuit, so its far side stays clear
    ;(scene.fog as THREE.FogExp2).density = 0.24 / t.size
    this.eye = new Eye(t, world.land, world.site.under, rng(Math.floor(Math.random() * 1e6)), this.calm)
    this.dust.clear()
  }

  /** A race between the bots, with nobody at the wheel, for the opening screen. */
  private watchBots() {
    this.line_up(this.forms, 99, true)
    // let them spread out first
    for (let k = 0; k < 60 * 7; k++) this.race!.step(0, 0)
    this.race!.hits.length = 0
    this.star = 2
    this.starAt = 0
  }

  private line_up(forms: Form[], laps: number, bots: boolean) {
    const entries: Entry[] = forms.map((f) => f.entry)
    if (!bots) entries.push({ name: 'YOU', gen: 0, w: null })
    const race = (this.race = new Race(this.track, this.line, entries, laps, rng(Math.floor(Math.random() * 1e6)), bots))
    race.racers.forEach((q, i) => {
      const f = forms[i]
      if (f) Object.assign(q, { habit: f.habit, pace: f.pace, solo: f.lap })
    })
    this.trims = race.racers.map(newTrim)
    this.tones = race.racers.map((q, i) => (q.you ? YOURS : TEAMS[Math.max(0, FAMILY.indexOf(q.entry))]))
    this.fleet.write(race.racers.map((q) => (q.you ? 'ADWAIT.SITE' : q.entry.name)))
    this.dust.clear()
    this.eye.cut()
    this.world.lamps(0)
    this.world.wave(() => '#0f2a16')
  }

  /** Line up on the grid. */
  start(laps = this.laps) {
    if (!this.ready) return
    const forms = this.forms
    this.laps = laps
    this.line_up(forms, laps, false)
    this.known = { lamps: 0, going: false, spun: false, warnings: 0, done: 0, ready: false, place: 0, record: 0 }
    this.flown = 0
    this.endAt = 0
    this.sound.wake()
    this.wheel.clear()
    this.go('race')
  }

  /** Back to the opening screen. */
  leave() {
    if (!this.ready) return
    this.sound.still()
    this.watchBots()
    this.go('intro')
  }

  /** Go to another circuit. The page stays awake while it is built. */
  async move(where: Where) {
    this.where = where
    this.ready = false
    this.sound.still()
    this.on.build(0, null)
    if (this.phase !== 'intro') this.go('intro')
    await rest(30)
    for (const part of this.lay()) {
      if (this.gone) return
      this.on.build(part, this.track)
      // the clock starts again with the new circuit: until then a late picture says nothing about how fast this computer draws
      this.clock = this.slow = 0
      await rest()
    }
    if (this.gone) return
    this.watchBots()
    // a surface seen for the first time takes a moment to compile
    await Promise.race([this.renderer.compileAsync(this.scene, this.camera), rest(6000)])
    if (this.gone) return
    // the first picture is the slowest, so it is drawn before anyone looks
    this.ready = true
    this.clock = 0
    this.draw(0, 0)
    this.guide.mesh.visible = true
    this.renderer.render(this.scene, this.camera)
    await rest(30)
    if (!this.gone) this.on.build(1, this.track)
  }

  protected step() {
    if (this.paused || !this.ready) return
    const { race } = this
    if (!race) return
    const mine = this.phase === 'race'
    race.step(mine ? this.wheel.turn : 0, mine ? this.wheel.gas : 0)
    this.ground(race)
    if (mine) this.notice(race)
    if (this.phase === 'done') {
      this.endAt -= DT
      if (this.endAt < 0) {
        this.endAt = 0.5
        this.on.result(this.result(race))
      }
    }
    if (this.phase === 'intro' && race.order[0].car.gone > this.track.n * 6) this.watchBots()
  }

  /** Height of the road under a spot near point `i`. */
  private height(i: number, x: number, z: number) {
    const t = this.track
    const along = clamp(((x - t.xs[i]) * t.dx[i] + (z - t.zs[i]) * t.dz[i]) / STEP, -1, 1)
    return t.ys[i] + (t.ys[t.wrap(i + (along < 0 ? -1 : 1))] - t.ys[i]) * Math.abs(along)
  }

  /** What tyres leave behind: rubber, smoke, dust. And what contact throws up. */
  private ground(race: Race) {
    const { dust, track: t } = this
    const eye = this.eye.at
    const now = race.time
    if (race.phase === 'race')
      for (const q of race.racers) {
        const c = q.car
        if ((c.x - eye.x) ** 2 + (c.z - eye.z) ** 2 > 150 * 150) continue
        const [ca, sa] = [Math.cos(c.a), Math.sin(c.a)]
        const paved = c.ground === 'road' || c.ground === 'kerb' || c.ground === 'tarmac'
        const slide = clamp((Math.abs(c.slip) - 0.5) / 3, 0, 1)
        const lock = c.pedal < -0.92 && c.v > 14 ? 0.24 : 0
        const launch = now < 2.4 && c.pedal > 0.8 && c.v > 1 && c.v < 24 ? 0.4 : 0
        const dark = paved ? Math.max(slide * 0.7, lock, launch) : 0
        for (const [k, s] of [-1, 1].entries()) {
          const [x, z] = [c.x - ca * 1.78 - sa * s * 0.77, c.z - sa * 1.78 + ca * s * 0.77]
          dust.skid(q.id * 2 + k, now, x, this.height(c.i, x, z) + 0.036, z, -sa * 0.17, ca * 0.17, dark)
        }
        const smoke = Math.max(slide - 0.25, launch * (q.you && race.spun ? 2.4 : 0.6), c.dazed ? 0.5 : 0)
        const back = c.v * 0.12
        if (paved && smoke > 0.1 && Math.random() < DT * 30 * smoke) {
          const s = Math.random() < 0.5 ? -0.8 : 0.8
          dust.puff(c.x - ca * 1.9 - sa * s, t.ys[c.i] + 0.35, c.z - sa * 1.9 + ca * s, ca * back, 0.7, sa * back, 1.1, 1.1, '#dfe0e4', 0.5 * smoke + 0.14)
        }
        if (!paved && Math.abs(c.v) > 5 && Math.random() < DT * 42 * Math.min(1, c.v / 22)) {
          const s = Math.random() * 1.8 - 0.9
          const sand = c.ground === 'gravel'
          dust.puff(c.x - ca * 1.8 - sa * s, t.ys[c.i] + 0.3, c.z - sa * 1.8 + ca * s, ca * back * 1.6, 1.4 + Math.random(), sa * back * 1.6, sand ? 1.6 : 1.1, sand ? 1.7 : 1, sand ? '#d9c08e' : '#8d8a5c', sand ? 0.85 : 0.5)
        }
        // the floor touches down where the road dips, or at the end of a long straight
        const press = t.dip[c.i] * c.v * c.v
        if (!this.calm && c.v > 58 && (press > 2.2 || Math.sin(now * 2.1 + q.id * 1.7) > 0.86))
          for (let k = 0; k < 2; k++) dust.spark(c.x - ca * 2, t.ys[c.i] + 0.08, c.z - sa * 2, ca * c.v * 0.6 + (Math.random() - 0.5) * 5, 1 + Math.random() * 3.6, sa * c.v * 0.6 + (Math.random() - 0.5) * 5, 0.25 + Math.random() * 0.35)
      }
    const you = race.you?.car
    for (const h of race.hits) {
      const far = Math.hypot(h.x - eye.x, h.z - eye.z)
      if (far > 160) continue
      const y = this.height(t.at(h.x, h.z), h.x, h.z) + 0.4
      if (!this.calm) for (let k = 0; k < Math.min(12, h.force * 2.2); k++) dust.spark(h.x, y, h.z, h.a.v * Math.cos(h.a.a) * 0.6 + (Math.random() - 0.5) * 9, 1 + Math.random() * 4, h.a.v * Math.sin(h.a.a) * 0.6 + (Math.random() - 0.5) * 9, 0.3 + Math.random() * 0.4)
      if (h.force > 5) for (let k = 0; k < 4; k++) dust.puff(h.x, y, h.z, (Math.random() - 0.5) * 5, 1, (Math.random() - 0.5) * 5, 1, 0.9, '#b9b6b0', 0.5)
      const mine = !!you && (h.a === you || h.b === you)
      if (mine) this.jolt = Math.max(this.jolt, Math.min(1, h.force / 14))
      if (this.phase === 'race' || this.phase === 'done') this.sound.thud(h.force, mine ? 1 : 0.5 / (1 + far / 14))
    }
    race.hits.length = 0
  }

  /** Tell the driver what just happened. */
  private notice(race: Race) {
    const k = this.known
    const you = race.you!
    const { say } = this.on
    if (race.lamps !== k.lamps) {
      k.lamps = race.lamps
      this.world.lamps(race.lamps)
      if (race.lamps) this.sound.beep(440)
    }
    if (race.phase === 'race' && !k.going) {
      k.going = true
      this.sound.beep(880, 0.4)
      say('Lights out', 'good')
    }
    if (race.spun && !k.spun) {
      k.spun = true
      say('Too much gas on the grid. Wheelspin', 'bad')
    }
    if (you.warnings !== k.warnings) {
      k.warnings = you.warnings
      say(you.warnings > 3 ? 'Track limits: 5 second penalty' : `Track limits: warning ${you.warnings} of 3`, 'bad')
    }
    if (you.ready && !k.ready) say('DRS open', 'good')
    k.ready = you.ready
    if (you.done !== k.done) {
      k.done = you.done
      const best = race.record.by === you && race.record.lap !== k.record
      if (you.finish) {
        this.eye.cut()
        this.endAt = 1.4
        this.go('done')
        return
      }
      if (you.done === race.laps - 1) say(best ? 'Fastest lap. Final lap' : 'Final lap', best ? 'good' : 'plain')
      else if (best) say('Fastest lap', 'good')
    }
    k.record = race.record.lap
  }

  private result(race: Race): Result {
    const rows = this.rows(race)
    const mine = rows.findIndex((q) => q.you)
    const rivals = rows.filter((q) => !q.you).sort((a, b) => a.gen - b.gen)
    let beaten = 0
    for (const q of rivals) {
      if (rows.indexOf(q) < mine) break
      beaten = q.gen
    }
    return { rows, laps: race.laps, beaten, quickest: race.record.lap }
  }

  rows(race: Race): Row[] {
    return race.order.map((q) => ({ id: q.id, place: q.place, name: q.entry.name, tone: this.tones[q.id], you: q.you, gen: q.entry.gen, time: q.finish ? q.finish + q.penalty : 0, behind: q.gap, laps: q.done, best: q.best, penalty: q.penalty }))
  }

  /** Where a car is right now, between two steps, and how it sits on its springs. */
  private sit(q: Racer, mix: number, dt: number): Pose {
    const { car: c } = q
    const k = this.trims[q.id]
    const p = k.pose
    const t = this.track
    p.x = q.px + (c.x - q.px) * mix
    p.z = q.pz + (c.z - q.pz) * mix
    p.yaw = q.pa + bend(q.pa, c.a) * mix
    const i = c.i
    const along = clamp(((p.x - t.xs[i]) * t.dx[i] + (p.z - t.zs[i]) * t.dz[i]) / STEP, -1, 1)
    const j = t.wrap(i + (along < 0 ? -1 : 1))
    const u = Math.abs(along)
    const slope = t.rise[i] + (t.rise[j] - t.rise[i]) * u
    const way = p.yaw - Math.atan2(t.dz[i], t.dx[i])
    const kerb = c.ground === 'kerb' ? 0.05 : 0
    const loose = c.ground === 'grass' || c.ground === 'gravel'
    const y = t.ys[i] + (t.ys[j] - t.ys[i]) * u + 0.02 + kerb
    const soft = k.fresh ? 1 : 1 - Math.exp(-dt * 26)
    p.y += (y - p.y) * soft
    const push = k.fresh ? 0 : (c.v - k.v) / Math.max(dt, 1e-3)
    k.v = c.v
    k.push += (clamp(push, -50, 25) - k.push) * (1 - Math.exp(-dt * 7))
    const ease = k.fresh ? 1 : 1 - Math.exp(-dt * 13)
    const rough = loose ? Math.sin(this.clock * 31 + q.id) * 0.012 * Math.min(1, c.v / 15) : 0
    p.pitch += (Math.atan(slope * Math.cos(way)) + k.push * 0.0007 + rough - p.pitch) * ease
    p.lean += (Math.atan(slope * Math.sin(way)) - clamp(c.v * c.spin, -40, 40) * 0.0008 + rough * 0.7 - p.lean) * ease
    p.steer += (c.steer - p.steer) * (k.fresh ? 1 : 1 - Math.exp(-dt * 18))
    p.roll = (p.roll + (c.v * dt) / 0.357) % (Math.PI * 200)
    p.wing += ((c.drs ? 1 : 0) - p.wing) * (1 - Math.exp(-dt * 12))
    p.stop += ((c.pedal < -0.1 ? 1 : 0) - p.stop) * (1 - Math.exp(-dt * 16))
    k.fresh = false
    return p
  }

  protected draw(dt: number, mix: number) {
    if (!this.ready) return
    if (this.paused) dt = 0
    const { race, eye, fleet, phase } = this
    const tall = this.camera.aspect < 1
    fleet.begin()
    let watch: THREE.Vector3 | null = null
    let jolt = 0
    if (race) {
      const poses = race.racers.map((q) => this.sit(q, mix, dt))
      const you = race.you
      if (you && phase === 'race') {
        const p = poses[you.id]
        // a flight along the grid while everyone waits
        if (race.phase !== 'race') this.flown += dt
        eye.grid(p, dt, this.calm ? 1 : this.flown / 2.9, tall)
        this.hear(race, you, dt)
        watch = at.set(p.x, p.y, p.z).clone()
        const c = you.car
        jolt = this.calm ? 0 : (c.v / TOP) ** 3 * 0.007 + (c.ground === 'grass' || c.ground === 'gravel' ? 0.03 * Math.min(1, c.v / 20) : 0) + (c.ground === 'kerb' ? 0.012 * Math.min(1, c.v / 20) : 0) + this.jolt * 0.1
      } else {
        if (you) this.star = you.id
        else if (this.clock > this.starAt) {
          // follow whoever is closest to someone else
          this.starAt = this.clock + 13
          const near = race.order.slice(1).sort((a, b) => a.ahead - b.ahead)
          this.star = near[Math.floor(Math.random() * 2)]?.id ?? 0
          eye.cut()
        }
        const q = race.racers[this.star]
        eye.tv(poses[q.id], q.car.v, q.car.i, dt, this.clock, tall)
        if (phase === 'done') this.sound.still()
      }
      this.jolt = Math.max(0, this.jolt - dt * 3)
      race.racers.forEach((_, i) => fleet.add(poses[i], this.tones[i], eye.at, i))
      if (this.clock > this.slow) this.slowly(race)
    }
    fleet.end()
    const { mesh } = this.guide
    // not while the camera is still flying along the grid
    mesh.visible = this.help && phase === 'race' && !!race?.you && (race.phase === 'race' || this.calm || this.flown > 2.9)
    if (mesh.visible) {
      const { car: c } = race!.you!
      const t = this.track
      this.guide.aim((c.i * STEP + (c.x - t.xs[c.i]) * t.dx[c.i] + (c.z - t.zs[c.i]) * t.dz[c.i] + t.n * STEP) % (t.n * STEP), c.v)
    }
    this.dust.draw(dt)

    const { camera } = this
    camera.position.copy(eye.at)
    if (jolt) camera.position.add(at.set(Math.sin(this.clock * 47) * 0.6, Math.sin(this.clock * 61), Math.sin(this.clock * 53) * 0.6).multiplyScalar(jolt))
    camera.lookAt(eye.aim)
    camera.fov = eye.fov
    camera.near = eye.near
    camera.far = FAR
    this.frameUp(dt, tall)
    this.world.draw(this.clock, eye.at, false, watch)
    this.on.frame(this)
  }

  /** On the opening screen the picture moves over to make room for the words. On a phone it moves up, clear of the pedals. */
  private frameUp(dt: number, tall: boolean) {
    const { camera, canvas } = this
    const want = this.phase === 'intro' ? 1 : 0
    this.shift += (want - this.shift) * (this.clock < 0.5 ? 1 : 1 - Math.exp(-dt * 3))
    const [w, h] = [canvas.clientWidth || 1, canvas.clientHeight || 1]
    const up = tall ? 0.2 * this.shift + (this.phase === 'race' ? 0.06 : 0) : 0
    if (this.shift > 0.004 || up) camera.setViewOffset(w, h, tall ? 0 : -w * 0.17 * this.shift, h * up, w, h)
    else {
      if (camera.view?.enabled) camera.clearViewOffset()
      camera.updateProjectionMatrix()
    }
  }

  /** Things that need no more than a couple of looks a second: the big screens and the light panels. */
  private slowly(race: Race) {
    this.slow = this.clock + 0.5
    const lead = race.order[0]
    const lap = Math.min(race.laps, lead.done + 1)
    this.world.show(
      race.laps > 50 ? 'PRACTICE' : race.flag ? 'CHEQUERED FLAG' : `LAP ${lap} OF ${race.laps}`,
      race.order.map((q, i) => ({ name: q.entry.name, note: q.finish && i ? `+${q.gap.toFixed(1)}` : i ? `+${q.gap.toFixed(1)}` : 'Leader', tone: this.tones[q.id] })),
    )
    const n = this.track.n
    const bad = race.phase === 'race' && race.time > 5 ? race.racers.filter((q) => !q.finish && (q.car.v < 9 || race.time - q.hitAt < 2.5)).map((q) => q.car.i / n) : []
    this.world.wave((f) => (race.flag ? '#e9e6de' : bad.some((b) => (b - f + 1) % 1 < 0.06) ? '#ffc400' : race.phase === 'race' && race.time < 12 ? '#19c455' : '#0f2a16'))
  }

  /** What reaches your ears. */
  private hear(race: Race, you: Racer, dt: number) {
    if (this.paused || !dt) return
    const c = you.car
    const slide = clamp((Math.abs(c.slip) - 0.7) / 3, 0, 1) + (c.pedal < -0.92 && c.v > 20 ? 0.14 : 0) + (race.spun ? 0.7 : 0)
    const rough = c.ground === 'gravel' ? 1 : c.ground === 'grass' ? 0.55 : c.ground === 'kerb' ? 0.5 : 0
    this.sound.drive(c.revs, Math.max(0, c.pedal), c.v, slide, rough * Math.min(1, Math.abs(c.v) / 14))
    let near: Racer | null = null
    let far = 1e9
    for (const q of race.racers) {
      const d = Math.hypot(q.car.x - c.x, q.car.z - c.z)
      if (q !== you && d < far) [near, far] = [q, d]
    }
    if (near) {
      const [dx, dz] = [near.car.x - c.x, near.car.z - c.z]
      const side = (dz * Math.cos(c.a) - dx * Math.sin(c.a)) / Math.max(far, 1)
      const away = (Math.cos(near.car.a) * near.car.v - Math.cos(c.a) * c.v) * dx + (Math.sin(near.car.a) * near.car.v - Math.sin(c.a) * c.v) * dz
      this.sound.other(near.car.revs, far, side * 0.8, clamp(-away / Math.max(far, 1), -60, 60))
    }
    const d = Math.min(c.i, this.track.n - c.i) * STEP
    this.sound.cheer(clamp(1.2 - d / 160, 0.12, 1))
  }

  dispose() {
    this.gone = true
    this.wheel.dispose()
    removeEventListener('keydown', this.glance)
    removeEventListener('keyup', this.glance)
    this.canvas.removeEventListener('webglcontextrestored', this.again)
    document.removeEventListener('visibilitychange', this.away)
    this.guide.dispose()
    this.sound.close()
    this.world?.dispose()
    this.shelf.dispose()
    this.fleet.dispose()
    this.dust.dispose()
    this.flood.dispose()
    super.dispose()
  }
}
