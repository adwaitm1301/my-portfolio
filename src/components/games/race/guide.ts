import * as THREE from 'three'
import type { Line } from './line'
import { STEP, type Track } from './track'

/**
 * The quickest line, painted on the road ahead of you: green where you can stay flat out,
 * red where you are too fast for what comes next. The whole lap is laid once, and only the stretch
 * in front of the car is shown.
 */
export class Guide {
  readonly mesh: THREE.Mesh
  private uniforms = { here: { value: 0 }, speed: { value: 0 }, lap: { value: 1 } }

  constructor() {
    const m = new THREE.ShaderMaterial({
      uniforms: this.uniforms,
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -5,
      polygonOffsetUnits: -5,
      vertexShader: `
        attribute vec3 way; varying vec3 vWay;
        void main(){ vWay = way; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
      // way: metres along the lap, -1 to 1 across the strip, and the speed the line asks for there
      fragmentShader: `
        uniform float here, speed, lap; varying vec3 vWay;
        void main(){
          float d = mod(vWay.x - here, lap);
          float show = smoothstep(5., 15., d) * (1. - smoothstep(95., 180., d));
          if (show < .01) discard;
          float over = clamp((speed - vWay.z + 1.) / 11., 0., 1.);
          vec3 c = over < .5 ? mix(vec3(.02,.66,.13), vec3(1.,.62,.02), over * 2.) : mix(vec3(1.,.62,.02), vec3(1.,.03,.01), over * 2. - 1.);
          // chevrons that point the way round, softer where they get too small to see
          float s = vWay.x / 3.5 + abs(vWay.y) * .3;
          float f = max(fwidth(s), .02);
          s = fract(s);
          float mark = mix(smoothstep(0., f, s) * (1. - smoothstep(.56, .56 + f, s)), .56, smoothstep(.12, .45, f));
          float edge = 1. - smoothstep(.82, 1., abs(vWay.y));
          gl_FragColor = vec4(c, show * edge * (.2 + .58 * mark));
          #include <colorspace_fragment>
        }`,
    })
    this.mesh = new THREE.Mesh(new THREE.BufferGeometry(), m)
    this.mesh.frustumCulled = false
    this.mesh.renderOrder = 2
    this.mesh.visible = false
  }

  lay(t: Track, line: Line) {
    const [pos, way, idx]: number[][] = [[], [], []]
    for (let i = 0; i <= t.n; i++) {
      const j = t.wrap(i)
      for (const e of [-1, 1]) {
        const o = line.o[j] + e * 0.62
        pos.push(t.xs[j] - t.dz[j] * o, t.ys[j] + 0.045, t.zs[j] + t.dx[j] * o)
        way.push(i * STEP, e, line.v[j])
      }
      if (i < t.n) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 2, i * 2 + 1, i * 2 + 3)
    }
    this.mesh.geometry.dispose()
    const g = (this.mesh.geometry = new THREE.BufferGeometry())
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
    g.setAttribute('way', new THREE.Float32BufferAttribute(way, 3))
    g.setIndex(idx)
    this.uniforms.lap.value = t.n * STEP
  }

  /** Metres round the lap, and how fast you are going. */
  aim(here: number, speed: number) {
    this.uniforms.here.value = here
    // in small steps, so the colours do not shimmer
    this.uniforms.speed.value += (speed - this.uniforms.speed.value) * 0.25
  }

  dispose() {
    this.mesh.geometry.dispose()
    ;(this.mesh.material as THREE.Material).dispose()
  }
}
