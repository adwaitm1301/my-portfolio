import * as THREE from 'three'
import { Blocks } from '../shared/kit'
import { place } from '../shared/models'
import { rng } from '../shared/rand'

const n = new THREE.Vector3()
/** Light on a tree comes from where a leaf sits, not from which way it faces. */
function round(g: THREE.BufferGeometry, mid: THREE.Vector3, up = 0.3) {
  const [p, q] = [g.getAttribute('position'), g.getAttribute('normal')]
  for (let k = 0; k < p.count; k++) {
    n.fromBufferAttribute(p, k).sub(mid).normalize()
    q.setXYZ(k, n.x, n.y * 0.8 + up, n.z)
  }
  return g
}
const grey = (shade: number) => `hsl(0, 0%, ${Math.round(shade)}%)`

const at = new THREE.Vector3()
/**
 * One clump of leaves. All four corners sit on the same spot: `leaves` pulls them apart into a picture that
 * always faces you, so a tree never shows the edge of a card. How far apart is kept in the length of the normal.
 */
function clump(b: Blocks, p: THREE.Vector3, size: number, mid: THREE.Vector3, shade: number, r: () => number) {
  const cell = Math.floor(r() * 4)
  const [u, v] = [(cell % 2) / 2, (cell >> 1) / 2]
  n.copy(p).sub(mid).normalize()
  n.y = n.y * 0.85 + 0.25
  n.normalize().multiplyScalar(size)
  const g = new THREE.BufferGeometry()
  const four = (q: number[]) => new THREE.Float32BufferAttribute([...q, ...q, ...q, ...q], 3)
  g.setAttribute('position', four(p.toArray()))
  g.setAttribute('normal', four(n.toArray()))
  const [near, far] = [0.004, 0.496]
  g.setAttribute('uv', new THREE.Float32BufferAttribute([u + near, v + near, u + far, v + near, u + far, v + far, u + near, v + far], 2))
  g.setIndex([0, 3, 2, 0, 2, 1])
  b.add(g, grey(shade))
}

/** A broad tree, six metres tall before it is scaled. */
export function tree(seed: number, clumps = 18) {
  const r = rng(seed)
  const b = new Blocks('plaster')
  const [bark, lean] = ['#6f5d4c', (r() - 0.5) * 0.3]
  b.add(new THREE.CylinderGeometry(0.12, 0.25, 2.7, 6, 1, true), bark, place(lean * 0.5, 1.35, 0, 0, 0, -lean * 0.3))
  for (let k = 0; k < 4; k++) {
    const a = k * 1.75 + r()
    b.add(new THREE.CylinderGeometry(0.04, 0.11, 2, 4, 1, true), bark, place(lean + Math.cos(a) * 0.55, 3, Math.sin(a) * 0.55, Math.sin(a) * 0.62, 0, -Math.cos(a) * 0.62))
  }
  b.on('leaf')
  const [wide, high] = [1.7 + r() * 0.35, 1.35 + r() * 0.35]
  const mid = new THREE.Vector3(lean, 3.9, 0)
  // a dark heart, then a skin of lighter clumps from the top down
  for (let k = 0; k < 3; k++) clump(b, at.set(lean + Math.cos(k * 2.1) * 0.7, 3.5 + k * 0.45, Math.sin(k * 2.1) * 0.7), 1.35, mid, 40, r)
  for (let i = 0; i < clumps; i++) {
    const t = Math.acos(1 - 1.58 * ((i + 0.5) / clumps))
    const a = i * 2.4 + r() * 0.6
    const d = 0.82 + r() * 0.38
    at.set(lean + Math.sin(t) * Math.cos(a) * wide * d, mid.y + Math.cos(t) * high * d, Math.sin(t) * Math.sin(a) * wide * d)
    clump(b, at, 0.92 + r() * 0.42, mid, 70 + Math.cos(t) * 14 + r() * 12, r)
  }
  return b
}

/** A stand of trees seen from a distance: bigger clumps, no branches, bushes round its foot. About 14 metres across. */
export function copse(seed: number, crowns = 5) {
  const r = rng(seed)
  const b = new Blocks('leaf')
  const mid = new THREE.Vector3()
  for (let c = 0; c < crowns; c++) {
    const a = (c / crowns) * 6.28 + r()
    const d = c ? 3 + r() * 3.6 : 0
    const h = 5.4 + r() * 3.4
    const tone = r() * 12
    mid.set(Math.cos(a) * d, h - 2.5, Math.sin(a) * d)
    clump(b, at.set(mid.x, 1.3 + r() * 0.5, mid.z), 1.9, mid, 46 + tone, r)
    for (let k = 0; k < 6; k++) {
      const t = Math.acos(1 - 1.4 * ((k + 0.5) / 6))
      const q = k * 2.4 + r()
      at.set(mid.x + Math.sin(t) * Math.cos(q) * 1.75, mid.y + Math.cos(t) * 1.6, mid.z + Math.sin(t) * Math.sin(q) * 1.75)
      clump(b, at, 1.75 + r() * 0.5, mid, 62 + Math.cos(t) * 13 + tone, r)
    }
  }
  return b
}

/** Seven metres of hedge, running along x. */
export function hedge(seed: number) {
  const r = rng(seed)
  const b = new Blocks('leaf')
  const mid = new THREE.Vector3()
  for (let k = 0; k < 8; k++) {
    const x = (k - 3.5) * 0.95
    mid.set(x, -0.1, 0)
    clump(b, at.set(x, 0.72 + r() * 0.2, (r() - 0.5) * 0.3), 0.92 + r() * 0.16, mid, 56 + r() * 20, r)
  }
  return b
}

const LEAF = 512
/** Broad leaves: four pictures of a clump about two metres across. */
export function foliage() {
  const S = LEAF
  const cv = document.createElement('canvas')
  cv.width = cv.height = S
  const g = cv.getContext('2d', { willReadFrequently: true })!
  const r = rng(11)
  const leaf = (x: number, y: number, l: number, a: number) => {
    const [c, s] = [Math.cos(a) * l, Math.sin(a) * l]
    g.beginPath()
    g.moveTo(x - c, y - s)
    g.quadraticCurveTo(x - s * 0.72, y + c * 0.72, x + c, y + s)
    g.quadraticCurveTo(x + s * 0.72, y - c * 0.72, x - c, y - s)
    g.fill()
  }
  for (let q = 0; q < 4; q++) {
    const [cx, cy] = [128 + (q % 2) * 256, 128 + (q >> 1) * 256]
    g.save()
    g.beginPath()
    g.rect(cx - 126, cy - 126, 252, 252)
    g.clip()
    const twigs = Array.from({ length: 13 }, (_, k) => {
      const [a, d] = [k * 2.4 + r() * 0.7, Math.sqrt((k + 0.4) / 13) * 82]
      return [cx + Math.cos(a) * d, cy + 4 + Math.sin(a) * d * 0.94, 24 + r() * 15]
    })
    // from the dark inside out to the leaves that catch the light, which sit a little higher on every twig
    for (const [light, many, long] of [[13, 420, 10], [24, 460, 9], [36, 400, 8.4], [48, 170, 7.6]])
      for (let k = 0; k < many; k++) {
        const [x, y, wide] = twigs[Math.floor(r() * 13)]
        const [a, d] = [r() * 6.28, Math.sqrt(r()) * wide * (light < 20 ? 1.02 : 1.14)]
        const up = -Math.sin(a) * (d / wide)
        const l = light * (1 + 0.26 * up - (y - cy) / 420) * (0.86 + r() * 0.28)
        g.fillStyle = `hsl(${104 - l * 0.6 + r() * 12}, ${36 + r() * 12}%, ${l}%)`
        leaf(x + Math.cos(a) * d, y + Math.sin(a) * d - (light - 20) * 0.25, long * (0.75 + r() * 0.5), r() * 6.28)
      }
    g.restore()
  }
  // clear corners keep a green of their own, or trees would turn grey round the edges further away
  const img = g.getImageData(0, 0, S, S).data
  for (let i = 0; i < img.length; i += 4) if (img[i + 3] < 24) img.set([58, 78, 34, img[i + 3]], i)
  const map = new THREE.DataTexture(new Uint8Array(img.buffer), S, S)
  map.colorSpace = THREE.SRGBColorSpace
  map.magFilter = THREE.LinearFilter
  map.minFilter = THREE.LinearMipmapLinearFilter
  map.generateMipmaps = true
  map.needsUpdate = true
  return map
}

/** The surface that turns every clump of leaves to face you, and how it looks from the sun. */
export function leaves(map: THREE.Texture) {
  const clock = { value: 0 }
  /** Corners pulled apart. `more` runs with `k`, the way each corner went, and `grow`, how far. */
  const face = (s: THREE.WebGLProgramParametersWithUniforms, near: number, more = '') => {
    s.vertexShader = s.vertexShader.replace(
      '#include <project_vertex>',
      `#include <project_vertex>
      float grow = length(normal), seat = position.x * 3.1 + position.z * 5.3 + position.y;
      #ifdef USE_INSTANCING
        grow *= length(instanceMatrix[0].xyz);
        seat += instanceMatrix[3].x * .37;
      #endif
      vec2 k = sign(fract(uv * 2.) - .5) * vec2(1., -1.);
      float roll = sin(seat * 7.) * .55;
      k = mat2(cos(roll), sin(roll), -sin(roll), cos(roll)) * k;
      mvPosition.xyz += vec3(k * grow, grow * ${near.toFixed(2)});
      ${more}
      gl_Position = projectionMatrix * mvPosition;`,
    )
  }
  const m = new THREE.MeshStandardMaterial({ map, vertexColors: true, alphaTest: 0.4, alphaToCoverage: true, roughness: 0.9, shadowSide: THREE.DoubleSide })
  m.onBeforeCompile = (s) => {
    s.uniforms.clock = clock
    // every clump is round as well as the whole tree, and moves a little in the wind
    face(s, 0.35, 'mvPosition.xy += sin(clock * vec2(1.3, 1.9) + seat) * .035 * grow;\nvNormal = normalize(vNormal + vec3(k * .62, .3));')
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float clock;')
    s.fragmentShader = soft(s.fragmentShader, LEAF)
  }
  m.customProgramCacheKey = () => 'leaves'
  const shade = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking })
  shade.onBeforeCompile = (s) => face(s, -0.6)
  return { m, shade, clock }
}

/** What all foliage has in common, whatever is on the picture. */
const soft = (shader: string, size: number) =>
  shader
    // alpha fades in the smaller copies of a picture: bring it back, so woods stay thick in the distance
    .replace('#include <alphatest_fragment>', `diffuseColor.a *= 1. + max(0., log2(max(length(dFdx(vMapUv)), length(dFdy(vMapUv))) * ${size}.)) * .22;\n#include <alphatest_fragment>`)
    // leaves that face away from you would mirror the whole sky, and look covered in frost
    .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\nmaterial.specularF90 = 0.;\nmaterial.specularColorBlended *= .25;')
    // with the sun behind them they glow instead
    .replace(
      '#include <lights_fragment_begin>',
      `#include <lights_fragment_begin>
      #if NUM_DIR_LIGHTS > 0
        reflectedLight.directDiffuse += directLight.color * diffuseColor.rgb * vec3(1.2, 1.1, .45) * (.03 + .3 * pow(saturate(dot(geometryViewDir, -directLight.direction)), 3.));
      #endif`,
    )

/** A palm for the distance: the same tree with a tenth of the leaves. */
export function farPalm(seed: number) {
  const r = rng(seed)
  const b = new Blocks('plaster')
  const [lean, side] = [0.7 + r() * 0.8, (r() - 0.5) * 0.9]
  b.add(new THREE.CylinderGeometry(0.13, 0.2, 8.4, 4, 2, true), '#8a7762', undefined, (v) => {
    const k = (v.y + 4.2) / 8.4
    v.set(v.x + lean * k * k, v.y + 4.2, v.z + side * k * k)
  })
  b.on('frond')
  for (let i = 0; i < 9; i++) {
    const a = i * 2.4 + r() * 0.3
    const lift = 0.8 - (i / 9) * 1.2
    const L = 3.8 + r() * 0.8
    const [dx, dz] = [Math.cos(a), Math.sin(a)]
    const p = [0, 0.5, 1].map((t) => [lean + dx * L * t * 0.94, 8.4 + lift * L * t * (1 - t * 0.35) - 2.5 * t * t, side + dz * L * t * 0.94])
    for (let k = 0; k < 2; k++)
      for (const e of [-1, 1]) {
        const o = (q: number[]) => [q[0] - dz * e * 0.95, q[1] - 0.42, q[2] + dx * e * 0.95]
        const u = 0.5 + e * 0.5
        b.quad([p[k], p[k + 1], o(p[k + 1]), o(p[k])], '#ffffff', [[0.5, k / 2], [0.5, (k + 1) / 2], [u, (k + 1) / 2], [u, k / 2]])
      }
  }
  return b
}

/**
 * Spruce, drawn twig by twig: a whole tree from the side on the left half of the picture, and on the right
 * two rings of hanging boughs, laid out flat, from the trunk at the top to their tips at the bottom.
 */
export function needles() {
  const S = 1024
  const cv = document.createElement('canvas')
  cv.width = cv.height = S
  const g = cv.getContext('2d', { willReadFrequently: true })!
  const r = rng(6)
  g.lineCap = 'round'
  const green = (light: number) => `hsl(${128 - light * 0.9 + r() * 14}, ${24 + r() * 10}%, ${light + r() * 4}%)`
  /** A bough from the trunk to its tip, with twigs that hang from it. `sun` is how much light reaches it. */
  const bough = (x0: number, y0: number, x1: number, y1: number, size: number, sun: number) => {
    const long = Math.hypot(x1 - x0, y1 - y0)
    const steps = Math.max(4, Math.round(long / 6.5))
    const sag = Math.abs(x1 - x0) * 0.16
    const at = (u: number) => [x0 + (x1 - x0) * u, y0 + (y1 - y0) * u + Math.sin(u * Math.PI) * sag]
    const [dx, dy] = [(x1 - x0) / long, (y1 - y0) / long]
    // the shade under it first, then the twigs, then the ones on top that catch the sun
    for (const [wide, light, drop] of [[6, 5, 5], [3.4, 13, 1], [1.9, 25, -2]])
      for (let k = 1; k <= steps; k++) {
        const u = (k - r() * 0.9) / steps
        const [x, y] = at(u)
        const l = size * (0.45 + 0.75 * Math.sin(Math.PI * Math.min(1, 0.16 + u * 0.8))) * (0.7 + r() * 0.6)
        g.strokeStyle = green(light * (0.5 + u * 0.62) * sun)
        g.lineWidth = wide * (0.8 + r() * 0.5)
        g.beginPath()
        for (const e of [-1, 1]) {
          const [tx, ty] = [dx * 0.6 - dy * e * 0.85 + (r() - 0.5) * 0.7, dy * 0.6 + dx * e * 0.85 + 0.55 + r() * 0.6]
          const n = l / Math.hypot(tx, ty)
          g.moveTo(x, y + drop)
          g.lineTo(x + tx * n, y + drop + ty * n)
        }
        g.stroke()
      }
  }

  // the inside of the tree, too dark to see into, then tiers from the ground up, each hanging over the one below
  const half = (u: number) => 204 * (1 - u) ** 0.86 + 7
  g.fillStyle = '#0c140c'
  g.beginPath()
  g.moveTo(256, 90)
  for (let k = 0; k <= 16; k++) g.lineTo(256 + half(1 - k / 16) * (k % 2 ? 0.34 : 0.6), 70 + k * 53)
  for (let k = 16; k >= 0; k--) g.lineTo(256 - half(1 - k / 16) * (k % 2 ? 0.6 : 0.34), 70 + k * 53)
  g.fill()
  g.fillStyle = '#33271d'
  g.fillRect(244, 900, 24, 124)
  for (let k = 0; k < 17; k++) {
    const u = k / 16
    const y = 900 - u * 850
    const w = half(u)
    // round the tree from its sides to the front, where boughs point at you and look short
    for (const f of [-1, 1, -0.86, 0.86, -0.6, 0.6, -0.26, 0.3, 0]) {
      const reach = w * f * (0.8 + r() * 0.32)
      const fall = (34 + 40 * (1 - Math.abs(f))) * (1.1 - u * 0.75) - (u > 0.8 ? 14 : 0)
      bough(256 + f * 8, y - 8 + r() * 12, 256 + reach, y + fall + r() * 14, 27 - u * 13, 0.86 + u * 0.22 + (f > 0 ? 0.08 : -0.06))
    }
  }
  bough(256, 62, 256, 12, 9, 1.15)

  // two rings of boughs
  for (const top of [0, 512]) {
    g.save()
    g.beginPath()
    g.rect(514, top, 510, 510)
    g.clip()
    const grey = g.createLinearGradient(0, top, 0, top + 400)
    grey.addColorStop(0, '#060a06')
    grey.addColorStop(1, '#131d11')
    g.fillStyle = grey
    g.beginPath()
    g.moveTo(500, top)
    for (let k = 0; k <= 26; k++) g.lineTo(500 + k * 21, top + (k % 2 ? 330 : 390) + r() * 40)
    g.lineTo(1040, top)
    g.fill()
    for (const [many, from, to, sun] of [[15, 330, 440, 0.7], [13, 380, 484, 1], [9, 250, 380, 1.12]])
      for (let k = 0; k <= many; k++) {
        const x = 512 + ((k + r() * 0.7) / many) * 512
        bough(x, top - 20 - r() * 24, x + (r() - 0.5) * 60, top + from + r() * (to - from), 40 + r() * 12, sun * (0.86 + r() * 0.3))
      }
    g.restore()
  }

  // clear corners keep a green of their own, or the edges of every tree would turn grey further away
  const img = g.getImageData(0, 0, S, S).data
  for (let i = 0; i < img.length; i += 4) if (img[i + 3] < 24) img.set([40, 56, 32, img[i + 3]], i)
  const map = new THREE.DataTexture(new Uint8Array(img.buffer), S, S)
  map.colorSpace = THREE.SRGBColorSpace
  map.magFilter = THREE.LinearFilter
  map.minFilter = THREE.LinearMipmapLinearFilter
  map.generateMipmaps = true
  map.anisotropy = 4
  map.needsUpdate = true
  const m = new THREE.MeshStandardMaterial({ map, vertexColors: true, alphaTest: 0.36, alphaToCoverage: true, side: THREE.DoubleSide, roughness: 0.85 })
  m.onBeforeCompile = (s) => {
    s.fragmentShader = soft(s.fragmentShader, S)
      .replace('#include <normal_fragment_begin>', THREE.ShaderChunk.normal_fragment_begin.replace(/gl_FrontFacing \? 1\.0 : - 1\.0/, '1.0'))
      // looking up into the boughs from below
      .replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb *= (gl_FrontFacing || vMapUv.x < .5) ? 1.45 : .5;')
  }
  m.customProgramCacheKey = () => 'needles'
  return { m, map }
}

/** A ring of boughs round the trunk, which fall a little steeper towards their tips. */
function tier(b: Blocks, y: number, high: number, wide: number, around: number, half: 0 | 1, shade: number, r: () => number) {
  const g = new THREE.BufferGeometry()
  const [pos, uv, idx]: number[][] = [[], [], []]
  const rows = [[0.1, 1, 0], [0.62, 0.42, 0.52], [1, 0, 1]]
  const turn = r() * 6.28
  const wild = Array.from({ length: around }, () => [0.84 + r() * 0.32, (r() - 0.5) * high * 0.2])
  for (const [out, up, v] of rows)
    for (let k = 0; k <= around; k++) {
      const a = turn + (k / around) * Math.PI * 2
      const [reach, drop] = v ? wild[k % around] : [1, 0]
      pos.push(Math.cos(a) * wide * out * reach, y + high * up + drop * v, Math.sin(a) * wide * out * reach)
      // the picture runs there and back, so it meets itself without a seam
      uv.push(0.504 + 0.492 * (1 - Math.abs((((k / around) * 4) % 2) - 1)), half * 0.5 + 0.004 + v * 0.49)
    }
  const n = around + 1
  for (let q = 0; q < rows.length - 1; q++)
    for (let k = 0; k < around; k++) {
      const a = q * n + k
      idx.push(a + n + 1, a + n, a, a + n + 1, a, a + 1)
    }
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.setAttribute('normal', new THREE.Float32BufferAttribute(pos.length, 3))
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
  g.setIndex(idx)
  b.add(round(g, new THREE.Vector3(0, y - high * 0.2, 0), 0.3), grey(shade))
}

/** A spruce, thirteen metres tall: rings of boughs, more of them the nearer it stands. At 0 it is only three crossed pictures. */
export function fir(seed: number, detail: 0 | 1 | 2) {
  const r = rng(seed)
  const b = new Blocks('leaf')
  if (!detail) {
    const mid = new THREE.Vector3(0, 3.4, 0)
    const wide = 2.85 + r() * 0.45
    for (let k = 0; k < 3; k++) {
      const a = (k / 3) * Math.PI + r() * 0.4
      const [c, s] = [Math.cos(a) * wide, Math.sin(a) * wide]
      // kept clear of its neighbour in the picture, which would show as a hairline from far away
      const [u0, u1] = k % 2 ? [0.476, 0.024] : [0.024, 0.476]
      const g = new THREE.BufferGeometry()
      g.setAttribute('position', new THREE.Float32BufferAttribute([-c, 13, -s, c, 13, s, -c, 6.4, -s, c, 6.4, s, -c, -0.2, -s, c, -0.2, s], 3))
      g.setAttribute('normal', new THREE.Float32BufferAttribute(18, 3))
      g.setAttribute('uv', new THREE.Float32BufferAttribute([u0, 0, u1, 0, u0, 0.5, u1, 0.5, u0, 1, u1, 1], 2))
      g.setIndex([0, 2, 1, 1, 2, 3, 2, 4, 3, 3, 4, 5])
      b.add(round(g, mid, 0.35), grey(94))
    }
    return b
  }
  const [tiers, around] = detail === 2 ? [8, 8] : [5, 6]
  for (let k = 0; k < tiers; k++) {
    const u = k / (tiers - 1)
    const wide = 3.35 * (1 - u) ** 0.84 + 0.62
    const high = (detail === 2 ? 2.7 : 3.9) - u * 0.5
    tier(b, 1 + u * (12.9 - high), high, wide * (0.94 + r() * 0.12), around, k % 2 ? 1 : 0, 82 + u * 14, r)
  }
  const trunk = new THREE.CylinderGeometry(0.16, 0.24, 2.4, 5, 1, true)
  const uv = trunk.getAttribute('uv')
  for (let k = 0; k < uv.count; k++) uv.setXY(k, 0.25, 0.97)
  return b.add(trunk, grey(80), place(0, 1.2, 0))
}
