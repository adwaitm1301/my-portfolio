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

/** A broad tree, five metres tall before it is scaled. */
export function tree(seed: number, cards = 15) {
  const r = rng(seed)
  const b = new Blocks('plaster')
  b.add(new THREE.CylinderGeometry(0.13, 0.23, 2.4, 6, 1, true), '#6b5847', place(0, 1.2, 0))
  for (let k = 0; k < 3; k++) {
    const a = k * 2.1 + r()
    b.add(new THREE.CylinderGeometry(0.05, 0.11, 1.8, 4, 1, true), '#6b5847', place(Math.cos(a) * 0.5, 2.85, Math.sin(a) * 0.5, Math.sin(a) * 0.62, 0, -Math.cos(a) * 0.62))
  }
  b.on('leaf')
  const mid = new THREE.Vector3(0, 3.9, 0)
  for (let i = 0; i < cards; i++) {
    const t = Math.acos(1 - 1.55 * ((i + 0.5) / cards))
    const a = i * 2.4 + r() * 0.5
    const d = 0.75 + r() * 0.65
    const s = 2.5 + r() * 0.7
    const m = place(Math.sin(t) * Math.cos(a) * d * 1.25, 3.9 + Math.cos(t) * d, Math.sin(t) * Math.sin(a) * d * 1.25, r() * 3, r() * 3, r() * 3)
    // darker towards the inside
    b.add(round(new THREE.PlaneGeometry(s, s).applyMatrix4(m), mid, 0.25), grey(62 + d * 26))
  }
  return b
}

/** A stand of trees seen from a distance: a few big cards for each crown, no branches. About 14 metres across. */
export function copse(seed: number, crowns = 5) {
  const r = rng(seed)
  const b = new Blocks('leaf')
  const mid = new THREE.Vector3()
  for (let c = 0; c < crowns; c++) {
    const a = (c / crowns) * 6.28 + r()
    const d = c ? 3 + r() * 3.6 : 0
    const h = 5.2 + r() * 3.2
    mid.set(Math.cos(a) * d, h - 2, Math.sin(a) * d)
    for (let k = 0; k < 5; k++) {
      const s = 5.4 + r() * 1.6
      const [u, v] = [k * 1.26 + r() * 0.5, k === 4 ? 0 : 0.9]
      const m = place(mid.x + Math.cos(u) * v, mid.y + (k === 4 ? 1.5 : r() - 0.7), mid.z + Math.sin(u) * v, k === 4 ? -1.45 : r() * 0.5 - 0.25, -u + 1.57, r() * 6)
      b.add(round(new THREE.PlaneGeometry(s, s).applyMatrix4(m), mid), grey(58 + r() * 26))
    }
  }
  return b
}

/** Seven metres of hedge, running along x. */
export function hedge(seed: number) {
  const r = rng(seed)
  const b = new Blocks('leaf')
  const mid = new THREE.Vector3(0, 0.2, 0)
  for (let k = 0; k < 5; k++) {
    const x = (k - 2) * 1.5
    mid.x = x
    for (const a of [0.35, -0.5]) b.add(round(new THREE.PlaneGeometry(2.7, 2.3).applyMatrix4(place(x, 0.85 + r() * 0.25, 0, 0, a + r() * 0.3, r() * 0.4)), mid), grey(50 + r() * 22))
  }
  return b
}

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
  const m = new THREE.MeshStandardMaterial({ map, vertexColors: true, alphaTest: 0.36, side: THREE.DoubleSide, roughness: 0.85 })
  m.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader
      .replace('#include <normal_fragment_begin>', THREE.ShaderChunk.normal_fragment_begin.replace(/gl_FrontFacing \? 1\.0 : - 1\.0/, '1.0'))
      // alpha fades in the smaller copies of a picture: bring it back, so woods stay thick in the distance
      .replace('#include <alphatest_fragment>', 'diffuseColor.a *= 1. + max(0., log2(max(length(dFdx(vMapUv)), length(dFdy(vMapUv))) * 1024.)) * .22;\n#include <alphatest_fragment>')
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
