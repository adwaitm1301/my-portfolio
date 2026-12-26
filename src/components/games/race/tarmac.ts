import * as THREE from 'three'
import type { Look } from '../shared/look'
import { rng } from '../shared/rand'

const SIZE = 512
/** Metres of road that one copy of the picture covers. */
const TILE = 4

/** Crushed stone and tar, with streaks the way the cars go. Returns the picture and its average brightness. */
function picture() {
  const r = rng(31)
  const cv = document.createElement('canvas')
  cv.width = cv.height = SIZE
  const g = cv.getContext('2d')!
  const img = g.createImageData(SIZE, SIZE)
  const speck = Float32Array.from({ length: SIZE * SIZE }, () => r() - 0.5)
  // every column has a shade of its own, close to its neighbours'
  const raw = Float32Array.from({ length: SIZE }, () => r() - 0.5)
  const lane = raw.map((_, x) => {
    let sum = 0
    for (let k = -3; k <= 3; k++) sum += raw[(x + k + SIZE) % SIZE]
    return sum / 2.6
  })
  let total = 0
  for (let y = 0; y < SIZE; y++)
    for (let x = 0; x < SIZE; x++) {
      const at = (u: number, v: number) => speck[((y + v + SIZE) % SIZE) * SIZE + ((x + u + SIZE) % SIZE)]
      const soft = (at(0, 0) * 2 + at(1, 0) + at(0, 1) + at(-1, 0) + at(0, -1)) / 3
      const stone = at(0, 0) > 0.482 ? 34 : 0
      const drift = 1 + 0.5 * Math.sin((y / SIZE) * Math.PI * 2 + x)
      const v = 94 + soft * 46 + lane[x] * 9 * drift + stone
      const i = (y * SIZE + x) * 4
      img.data[i] = v
      img.data[i + 1] = v
      img.data[i + 2] = v * 1.012
      img.data[i + 3] = 255
      total += (v / 255) ** 2.2
    }
  g.putImageData(img, 0, 0)
  const map = new THREE.CanvasTexture(cv)
  map.colorSpace = THREE.SRGBColorSpace
  map.wrapS = map.wrapT = THREE.RepeatWrapping
  map.anisotropy = 8
  map.repeat.setScalar(1 / TILE)
  return [map, total / SIZE / SIZE] as const
}

/** Race tarmac in place of the city's patched-up streets. */
export function tarmac(look: Look) {
  const [map, mean] = picture()
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, map, normalMap: look.tex('asphalt_n'), normalScale: new THREE.Vector2(0.4, 0.4), roughness: 0.86 })
  m.onBeforeCompile = (s) => {
    // The same picture again, pulled out long and blurred: strips laid side by side, worn at different speeds.
    // Then the seams between them, and here and there a stretch that was dug up and laid again.
    s.fragmentShader = s.fragmentShader.replace(
      '#include <map_fragment>',
      `float fine = texture2D(map, vec2(vMapUv.x * .19 + .13, vMapUv.y * .011), 2.).g / ${mean.toFixed(4)} - 1.;
       float broad = texture2D(map, vec2(vMapUv.x * .021 + .4, vMapUv.y * .0047), 1.).g / ${mean.toFixed(4)} - 1.;
       vec2 at = vMapUv * ${TILE.toFixed(1)};
       float across = abs(at.x), w = fwidth(across) + .004, slot = floor(at.y / 71.), pick = fract(sin(slot * 91.7) * 4375.5);
       float on = step(across, 7.2);
       float seam = (1. - smoothstep(.02, .02 + w, abs(across - 2.35))) * .02 / (.02 + w * .5) * on;
       vec4 box = vec4(pick < .5 ? -6.9 : -2.35, pick < .5 ? 2.35 : 6.9, 8., 26. + pick * 30.);
       vec2 in2 = min(at.xy - vec2(box.x, slot * 71. + box.z), vec2(box.y, slot * 71. + box.w) - at.xy);
       float in1 = min(in2.x, in2.y), fresh = step(.38, fract(pick * 7.7)) * smoothstep(-w, w, in1) * on;
       seam = max(seam, fresh * (1. - smoothstep(.05, .05 + w, in1)) * .05 / (.05 + w * .5));
       diffuseColor.rgb *= texture2D(map, vMapUv).rgb * (1. + fine * .1 + broad * .2) * (1. - fresh * .13) * (1. - seam * .42);`,
    )
  }
  m.customProgramCacheKey = () => 'tarmac'
  look.m.asphalt.dispose()
  look.hang('asphalt', map, m)
}
