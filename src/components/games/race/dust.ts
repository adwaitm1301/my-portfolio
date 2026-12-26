import * as THREE from 'three'

const PUFFS = 110
const SPARKS = 90
const MARKS = 1500

/** Uneven clouds rather than round blobs. */
function cloud() {
  const cv = document.createElement('canvas')
  cv.width = cv.height = 128
  const g = cv.getContext('2d')!
  for (let i = 0; i < 26; i++) {
    const a = i * 2.4
    const d = 6 + (i / 26) * 30
    const [x, y, r] = [64 + Math.cos(a) * d, 64 + Math.sin(a) * d, 20 + (i % 5) * 3]
    const c = g.createRadialGradient(x, y, 0, x, y, r)
    c.addColorStop(0, `rgba(255,255,255,${0.2 - (i / 26) * 0.1})`)
    c.addColorStop(1, 'rgba(255,255,255,0)')
    g.fillStyle = c
    g.fillRect(0, 0, 128, 128)
  }
  return new THREE.CanvasTexture(cv)
}

interface Puff {
  x: number
  y: number
  z: number
  vx: number
  vy: number
  vz: number
  size: number
  grow: number
  life: number
  age: number
  turn: number
  tone: THREE.Color
  thick: number
}

/** Smoke, dust, sparks and black lines on the road. Each kind is one draw call. */
export class Dust {
  readonly group = new THREE.Group()
  private puffs: Puff[] = []
  private free = 0
  private spots: THREE.InstancedBufferAttribute
  private inks: THREE.InstancedBufferAttribute
  private turns: THREE.InstancedBufferAttribute
  private smoke: THREE.Mesh
  private sparks = Array.from({ length: SPARKS }, () => ({ p: new THREE.Vector3(), v: new THREE.Vector3(), t: 0, floor: 0 }))
  private flecks: THREE.LineSegments
  private skids: THREE.Mesh
  private next = 0
  private last = new Map<number, { x: number; y: number; z: number; ax: number; az: number; dark: number; at: number }>()
  private own: { dispose(): void }[] = []

  constructor() {
    for (let i = 0; i < PUFFS; i++) this.puffs.push({ x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, size: 1, grow: 1, life: 0, age: 1, turn: 0, tone: new THREE.Color(), thick: 0 })
    const quad = new THREE.PlaneGeometry(1, 1)
    const g = new THREE.InstancedBufferGeometry()
    g.setAttribute('position', quad.getAttribute('position'))
    g.setAttribute('uv', quad.getAttribute('uv'))
    g.setIndex(quad.index)
    const list = (n: number) => {
      const a = new THREE.InstancedBufferAttribute(new Float32Array(PUFFS * n), n)
      a.setUsage(THREE.DynamicDrawUsage)
      return a
    }
    g.setAttribute('spot', (this.spots = list(4)))
    g.setAttribute('ink', (this.inks = list(4)))
    g.setAttribute('turn', (this.turns = list(1)))
    const map = cloud()
    const m = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { map: { value: map } },
      vertexShader: /* glsl */ `
        attribute vec4 spot, ink; attribute float turn; varying vec2 vUv; varying vec4 vInk;
        void main(){
          vUv = uv; vInk = ink;
          vec4 p = viewMatrix * vec4(spot.xyz, 1.);
          // nothing right in front of the lens
          vInk.a *= smoothstep(1.2, 5., -p.z);
          float c = cos(turn), s = sin(turn);
          p.xy += mat2(c, s, -s, c) * position.xy * spot.w;
          gl_Position = projectionMatrix * p;
        }`,
      fragmentShader: /* glsl */ `
        uniform sampler2D map; varying vec2 vUv; varying vec4 vInk;
        void main(){
          gl_FragColor = vec4(vInk.rgb, texture2D(map, vUv).a * vInk.a);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    })
    this.smoke = new THREE.Mesh(g, m)
    this.smoke.frustumCulled = false
    this.smoke.renderOrder = 4

    const trail = new THREE.BufferGeometry()
    trail.setAttribute('position', new THREE.BufferAttribute(new Float32Array(SPARKS * 6), 3))
    const fire = new THREE.LineBasicMaterial({ color: '#ffc46a', toneMapped: false })
    this.flecks = new THREE.LineSegments(trail, fire)
    this.flecks.frustumCulled = false

    const s = new THREE.BufferGeometry()
    const pos = new THREE.BufferAttribute(new Float32Array(MARKS * 12), 3)
    const col = new THREE.BufferAttribute(new Float32Array(MARKS * 16), 4)
    pos.setUsage(THREE.DynamicDrawUsage)
    col.setUsage(THREE.DynamicDrawUsage)
    s.setAttribute('position', pos)
    s.setAttribute('color', col)
    s.setIndex(Array.from({ length: MARKS }, (_, i) => [0, 1, 2, 2, 1, 3].map((k) => i * 4 + k)).flat())
    const black = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3, side: THREE.DoubleSide })
    this.skids = new THREE.Mesh(s, black)
    this.skids.frustumCulled = false
    this.group.add(this.skids, this.smoke, this.flecks)
    this.own.push(map, m, fire, black, quad, g, trail, s)
  }

  puff(x: number, y: number, z: number, vx: number, vy: number, vz: number, size: number, life: number, tone: string, thick: number) {
    const p = this.puffs[this.free]
    this.free = (this.free + 1) % PUFFS
    Object.assign(p, { x, y, z, vx, vy, vz, size, grow: size * 2.4, life, age: 0, turn: Math.random() * 6, thick })
    p.tone.set(tone)
  }

  spark(x: number, y: number, z: number, vx: number, vy: number, vz: number, life: number) {
    const s = this.sparks.find((q) => q.t <= 0)
    if (!s) return
    s.p.set(x, y, z)
    s.v.set(vx, vy, vz)
    s.t = life
    s.floor = y - 0.04
  }

  /** Lay rubber under one wheel, joined to where the same wheel was a moment ago. (ax, az) points across the tread. */
  skid(wheel: number, now: number, x: number, y: number, z: number, ax: number, az: number, dark: number) {
    const was = this.last.get(wheel)
    this.last.set(wheel, { x, y, z, ax, az, dark, at: now })
    if (!was || now - was.at > 0.1 || (was.dark < 0.03 && dark < 0.03)) return
    const g = this.skids.geometry
    const [p, c] = [g.getAttribute('position') as THREE.BufferAttribute, g.getAttribute('color') as THREE.BufferAttribute]
    const i = this.next * 4
    this.next = (this.next + 1) % MARKS
    p.setXYZ(i, was.x - was.ax, was.y, was.z - was.az)
    p.setXYZ(i + 1, was.x + was.ax, was.y, was.z + was.az)
    p.setXYZ(i + 2, x - ax, y, z - az)
    p.setXYZ(i + 3, x + ax, y, z + az)
    for (let k = 0; k < 4; k++) c.setXYZW(i + k, 0.012, 0.012, 0.014, k < 2 ? was.dark : dark)
    p.addUpdateRange(i * 3, 12)
    c.addUpdateRange(i * 4, 16)
    p.needsUpdate = c.needsUpdate = true
  }

  draw(dt: number) {
    let live = 0
    this.puffs.forEach((p, i) => {
      p.age += dt
      const u = p.age / Math.max(p.life, 0.01)
      if (u >= 1) return this.inks.setW(i, 0)
      live++
      const slow = Math.exp(-dt * 1.6)
      p.vx *= slow
      p.vz *= slow
      p.x += p.vx * dt
      p.y += p.vy * dt
      p.z += p.vz * dt
      this.spots.setXYZW(i, p.x, p.y, p.z, p.size + p.grow * Math.sqrt(u))
      this.inks.setXYZW(i, p.tone.r, p.tone.g, p.tone.b, p.thick * (1 - u) * Math.min(1, u * 8))
      this.turns.setX(i, p.turn + u * 0.8)
    })
    this.smoke.visible = live > 0
    if (live) this.spots.needsUpdate = this.inks.needsUpdate = this.turns.needsUpdate = true

    let lit = 0
    const q = this.flecks.geometry.getAttribute('position') as THREE.BufferAttribute
    this.sparks.forEach((s, i) => {
      if (s.t > 0) {
        lit++
        s.t -= dt
        s.v.y -= 9.8 * dt
        s.p.addScaledVector(s.v, dt)
        if (s.p.y < s.floor) {
          s.p.y = s.floor
          s.v.y = Math.abs(s.v.y) * 0.4
        }
      }
      const on = s.t > 0 ? 0.022 : 0
      q.setXYZ(i * 2, s.p.x, s.p.y, s.p.z)
      q.setXYZ(i * 2 + 1, s.p.x - s.v.x * on, s.p.y - s.v.y * on, s.p.z - s.v.z * on)
    })
    this.flecks.visible = lit > 0
    if (lit) q.needsUpdate = true
  }

  clear() {
    for (const p of this.puffs) p.age = p.life + 1
    for (const s of this.sparks) s.t = 0
    this.last.clear()
    const c = this.skids.geometry.getAttribute('color') as THREE.BufferAttribute
    ;(c.array as Float32Array).fill(0)
    c.clearUpdateRanges()
    c.needsUpdate = true
  }

  dispose() {
    for (const o of this.own) o.dispose()
  }
}
