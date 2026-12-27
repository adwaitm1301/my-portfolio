import * as THREE from 'three'
import { AFTERNOON, DUSK, heaven, type Heaven, type Hour } from '../shared/look'
import { clamp } from '../shared/rand'

/** The city after dark: a high moon, a blue haze and the lamps doing most of the work. */
const MOONLIT: Hour = { sun: new THREE.Vector3(-0.35, 0.74, 0.5).normalize(), haze: new THREE.Color(0.035, 0.045, 0.085), day: 0, night: 1, light: '#9fb6ff', power: 1.1, exposure: 1.08, air: 4.2 }

/** `wins` is how bright the windows and shop signs are, `lamps` the street lamps. */
const SKIES = [
  { hour: AFTERNOON, wins: 0.12, lamps: 0 },
  { hour: DUSK, wins: 1, lamps: 0.7 },
  { hour: MOONLIT, wins: 1.9, lamps: 1 },
]
const [DAY, EVENING, DARK] = [0, 1, 2]

/** One day, in real seconds: when, which sky, and what the clock says (hours from midnight). */
const DIARY = [
  [0, EVENING, 17.75],
  [35, EVENING, 18.5],
  [65, DARK, 19.5],
  [175, DARK, 29],
  [205, DAY, 31],
  [280, DAY, 40],
  [310, EVENING, 41.75],
]
const LONG = DIARY[DIARY.length - 1][0]

export class Sky {
  /** The light as it is this moment. The vector and colour are changed in place, so others can hold on to them. */
  readonly now: Hour = { ...DUSK, sun: DUSK.sun.clone(), haze: DUSK.haze.clone() }
  wins = 1
  lamps = 0.7
  /** The two skies being blended, and how far along. */
  from = EVENING
  to = EVENING
  k = 0
  readonly views: THREE.CubeTexture[]
  private baked: Heaven[]
  private dome: THREE.Mesh<THREE.BoxGeometry, THREE.ShaderMaterial>
  private t = 8
  private hurry = 0
  private a = new THREE.Color()
  private b = new THREE.Color()

  constructor(renderer: THREE.WebGLRenderer, private scene: THREE.Scene, private sun: THREE.DirectionalLight, evening: Heaven) {
    this.baked = SKIES.map((s, i) => (i === EVENING ? evening : heaven(renderer, s.hour, 768)))
    this.views = this.baked.map((h) => h.view)
    this.dome = new THREE.Mesh(
      new THREE.BoxGeometry(1200, 1200, 1200),
      new THREE.ShaderMaterial({
        side: THREE.BackSide,
        depthWrite: false,
        uniforms: { a: { value: this.views[EVENING] }, b: { value: this.views[EVENING] }, k: { value: 0 }, over: { value: 0 }, grey: { value: new THREE.Color() } },
        vertexShader: 'varying vec3 d; void main(){ d = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
        fragmentShader: `uniform samplerCube a, b; uniform float k, over; uniform vec3 grey; varying vec3 d;
          void main(){ vec3 r = normalize(d); vec3 c = mix(textureCube(a, r).rgb, textureCube(b, r).rgb, k);
          gl_FragColor = vec4(mix(c, grey * (1.15 - .5 * max(r.y, 0.)), over), 1.);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
          }`,
      }),
    )
    this.dome.frustumCulled = false
    this.dome.renderOrder = -10
    this.dome.onBeforeRender = (_r, _s, camera) => {
      this.dome.position.copy(camera.position)
      this.dome.updateMatrixWorld()
    }
    scene.background = null
    scene.add(this.dome)
  }

  /** Run the clock on to the next sky. */
  skip() {
    const here = DIARY.findIndex((d, i) => this.t >= d[0] && this.t < DIARY[i + 1][0])
    const sky = DIARY[here][1] === DIARY[here + 1][1] ? DIARY[here][1] : DIARY[here + 1][1]
    // the first later entry that has settled on a different sky
    for (let i = 1; i < DIARY.length * 2; i++) {
      const d = DIARY[(here + i) % (DIARY.length - 1)]
      if (d[1] !== sky) {
        this.hurry = (d[0] - this.t + LONG) % LONG
        return
      }
    }
  }

  get clock() {
    const i = DIARY.findIndex((d, n) => this.t >= d[0] && this.t < DIARY[n + 1][0])
    const [p, q] = [DIARY[i], DIARY[i + 1]]
    const h = (p[2] + ((q[2] - p[2]) * (this.t - p[0])) / (q[0] - p[0])) % 24
    const min = Math.floor((h % 1) * 6) * 10
    return `${Math.floor(h) % 12 || 12}:${String(min).padStart(2, '0')} ${h < 12 ? 'am' : 'pm'}`
  }

  step(dt: number) {
    let go = dt
    if (this.hurry > 0) {
      go = Math.min(this.hurry, dt * 14)
      this.hurry -= go
    }
    this.t = (this.t + go) % LONG
    const i = DIARY.findIndex((d, n) => this.t >= d[0] && this.t < DIARY[n + 1][0])
    const [p, q] = [DIARY[i], DIARY[i + 1]]
    const raw = clamp((this.t - p[0]) / (q[0] - p[0]), 0, 1)
    const k = p[1] === q[1] ? 0 : raw * raw * (3 - 2 * raw)
    this.from = p[1]
    this.to = q[1]
    this.k = k
    const [u, v] = [SKIES[p[1]], SKIES[q[1]]]
    const mix = (m: number, n: number) => m + (n - m) * k
    const { now, scene, sun } = this
    now.sun.copy(u.hour.sun).lerp(v.hour.sun, k).normalize()
    now.haze.copy(u.hour.haze).lerp(v.hour.haze, k)
    now.day = mix(u.hour.day, v.hour.day)
    now.night = mix(u.hour.night, v.hour.night)
    now.exposure = mix(u.hour.exposure, v.hour.exposure)
    this.wins = mix(u.wins, v.wins)
    this.lamps = mix(u.lamps, v.lamps)
    sun.color.copy(this.a.set(u.hour.light)).lerp(this.b.set(v.hour.light), k)
    sun.intensity = mix(u.hour.power, v.hour.power)
    // the lighting cube changes over half way, with a dip so the swap is not seen
    scene.environment = this.baked[k < 0.5 ? p[1] : q[1]].light
    const air = k < 0.5 ? u.hour.air : v.hour.air
    scene.environmentIntensity = air * (p[1] === q[1] ? 1 : 0.7 + 0.3 * Math.abs(1 - 2 * k))
    ;(scene.fog as THREE.FogExp2).color.copy(now.haze)
    const m = this.dome.material.uniforms
    m.a.value = this.views[p[1]]
    m.b.value = this.views[q[1]]
    m.k.value = k
  }

  /** Pull a cloud over, after `step` has set the clear sky. */
  cloud(wet: number) {
    const m = this.dome.material.uniforms
    m.over.value = wet * 0.92
    if (!wet) return
    const { now, scene, sun } = this
    const lit = 0.035 + (1 - now.night) * 0.2
    const grey = m.grey.value as THREE.Color
    grey.setRGB(lit * 0.82, lit * 0.9, lit * 1.05)
    now.haze.lerp(grey, wet * 0.9)
    ;(scene.fog as THREE.FogExp2).color.copy(now.haze)
    sun.intensity *= 1 - 0.75 * wet
    scene.environmentIntensity *= 1 - 0.25 * wet
  }

  dispose() {
    this.baked.forEach((h, i) => i !== EVENING && h.dispose())
    this.dome.geometry.dispose()
    this.dome.material.dispose()
  }
}
