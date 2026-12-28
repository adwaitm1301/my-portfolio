import * as THREE from 'three'
import type { Look } from '../shared/look'
import { ease } from './land'
import type { Track } from './track'

const CELLS = 320

/** Light from the masts of a night race: bright over the road, gone a street further on. Kept as a map seen from above. */
export class Flood {
  private data = new Uint16Array(CELLS * CELLS * 2)
  private map = new THREE.DataTexture(this.data, CELLS, CELLS, THREE.RGFormat, THREE.HalfFloatType)
  private uniforms = { floodMap: { value: this.map }, floodBox: { value: new THREE.Vector3() }, floodTone: { value: new THREE.Color(0) } }

  constructor() {
    this.map.minFilter = this.map.magFilter = THREE.LinearFilter
  }

  /** Everything built from this look can now be lit by the masts, and shines its windows in its own colour. */
  wire(look: Look) {
    for (const [k, m] of Object.entries(look.m)) this.add(m, k.startsWith('face'))
  }

  add(m: THREE.MeshStandardMaterial, windows = false) {
    const [before, key] = [m.onBeforeCompile, m.customProgramCacheKey()]
    m.onBeforeCompile = (s, r) => {
      before.call(m, s, r)
      Object.assign(s.uniforms, this.uniforms)
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vLit;').replace(
        '#include <project_vertex>',
        `#include <project_vertex>
        vec4 litAt = vec4(transformed, 1.);
        #ifdef USE_INSTANCING
          litAt = instanceMatrix * litAt;
        #endif
        vLit = (modelMatrix * litAt).xyz;`,
      )
      s.fragmentShader = s.fragmentShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vLit; uniform sampler2D floodMap; uniform vec3 floodBox, floodTone;')
        .replace(
          '#include <lights_fragment_begin>',
          `#include <lights_fragment_begin>
          if (floodTone.g > 0.) {
            vec2 lit = textureLod(floodMap, (vLit.xz - floodBox.xy) * floodBox.z, 0.).rg;
            lit.r *= 1. - smoothstep(9., 27., vLit.y - lit.g);
            irradiance += floodTone * lit.r * (.64 + .36 * dot(normal, viewMatrix[1].xyz));
            // two rows of lamps overhead, mirrored in anything glossy. Leaves and grass are not, and have no such light to add to
            #if defined( RE_IndirectSpecular )
            float high = dot(reflect(-geometryViewDir, normal), viewMatrix[1].xyz);
            radiance += floodTone * lit.r * .3 * smoothstep(.3, .5, high) * (1. - smoothstep(.7, .92, high));
            #endif
          }`,
        )
      if (windows) s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance *= vColor.rgb;')
    }
    m.customProgramCacheKey = () => `flood${windows}${key}`
  }

  /** Work out how much light reaches each spot of this circuit. No `tone` switches the lamps off. */
  aim(t: Track, tone?: string, power = 1) {
    const u = this.uniforms
    u.floodTone.value.set(tone ?? '#000000').multiplyScalar(tone ? power * Math.PI : 0)
    if (!tone) return
    const half = t.size + 60
    u.floodBox.value.set(-half, -half, 1 / (half * 2))
    const half16 = THREE.DataUtils.toHalfFloat
    for (let r = 0; r < CELLS; r++)
      for (let c = 0; c < CELLS; c++) {
        const [x, z] = [((c + 0.5) / CELLS) * half * 2 - half, ((r + 0.5) / CELLS) * half * 2 - half]
        const i = t.at(x, z)
        const d = Math.hypot(x - t.xs[i], z - t.zs[i])
        // brighter under each mast than between two of them
        const pool = 0.86 + 0.14 * Math.cos(((i - 6) / 11) * Math.PI * 2)
        const k = (r * CELLS + c) * 2
        this.data[k] = half16(d > 60 ? 0 : (1 - ease(13, 52, d)) * pool)
        this.data[k + 1] = half16(t.ys[i])
      }
    this.map.needsUpdate = true
  }

  dispose() {
    this.map.dispose()
  }
}
