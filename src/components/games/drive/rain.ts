import * as THREE from 'three'
import { rng } from '../shared/rand'

/* The monsoon: falling streaks round the camera, and a spell that comes and goes on its own. */

/** Seconds: first downpour, how long one lasts, and how long the dry gap is. */
const [FIRST, SPELL, DRY] = [70, 75, 140]
const [WIDE, TALL, DROPS] = [46, 22, 2200]

export class Rain {
  /** 0 is dry, 1 is pouring. */
  wet = 0
  /** The camera has a roof over it. */
  covered = false
  private on = false
  private next = FIRST
  private t = 0
  private mesh: THREE.LineSegments<THREE.BufferGeometry, THREE.ShaderMaterial>

  constructor(scene: THREE.Scene) {
    const r = rng(23)
    const pos: number[] = []
    const tail: number[] = []
    for (let i = 0; i < DROPS; i++) {
      const at = [r() * WIDE, r() * TALL, r() * WIDE]
      pos.push(...at, ...at)
      tail.push(0, 1)
    }
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
    g.setAttribute('tail', new THREE.Float32BufferAttribute(tail, 1))
    this.mesh = new THREE.LineSegments(
      g,
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        uniforms: { t: { value: 0 }, eye: { value: new THREE.Vector3() }, k: { value: 0 } },
        vertexShader: `attribute float tail; uniform float t; uniform vec3 eye; varying float a;
          void main(){
            vec3 size = vec3(${WIDE}., ${TALL}., ${WIDE}.);
            vec3 p = mod(position + vec3(t * 2.5, -t * 24., 0.) - eye, size) - size * .5 + eye;
            p += vec3(-.09, .85, 0.) * tail;
            a = 1. - tail * .8;
            gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.);
          }`,
        fragmentShader: `uniform float k; varying float a; void main(){ gl_FragColor = vec4(.72, .78, .88, .42 * a * k); }`,
      }),
    )
    this.mesh.frustumCulled = false
    this.mesh.renderOrder = 8
    this.mesh.visible = false
    scene.add(this.mesh)
  }

  toggle() {
    this.on = !this.on
    this.next = this.t + (this.on ? SPELL : DRY)
    return this.on
  }

  /** True on the step where the weather turns. */
  step(dt: number, eye: THREE.Vector3) {
    this.t += dt
    const turned = this.t > this.next
    if (turned) this.toggle()
    // clouds gather and clear over a few seconds
    this.wet = Math.min(1, Math.max(0, this.wet + (this.on ? dt / 6 : -dt / 9)))
    this.mesh.visible = this.wet > 0.01 && !this.covered
    const u = this.mesh.material.uniforms
    u.t.value = this.t % 600
    u.eye.value.copy(eye)
    u.k.value = this.wet
    return turned
  }

  get raining() {
    return this.on
  }
}
