import * as THREE from 'three'
import type { Look } from '../shared/look'
import { rng } from '../shared/rand'

/** Every sign, barrier and garage shares one picture, 16 rows high. */
const ROWS = 16
const SIZE = 2048
const H = SIZE / ROWS

const ADS: [string, string, string][] = [
  ['ADWAIT.SITE', '#f4efe4', '#15131b'],
  ['EARLY STOPPING BRAKES', '#b3201a', '#fff4e4'],
  ['LOOPHOLE FINDER', '#1c4f8f', '#f4efe4'],
  ['OVERFIT TYRES', '#15131b', '#f2c51d'],
  ['ARGUE BACK', '#1f6b4a', '#f4efe4'],
  ['LEARNING RATE FUEL', '#f4efe4', '#0c6b52'],
  ['COOPERATION ARENA', '#e8b51c', '#15131b'],
  ['GROKKING EFFICIENCY', '#274b8c', '#f2c51d'],
  ['1NE LEVEL UP', '#e2632a', '#15131b'],
  ['RANDOM SEED COFFEE', '#3a2219', '#f6dfb8'],
  ['SELF-HEALING NCA', '#f4efe4', '#b3201a'],
  ['SOFTMAX SUSPENSION', '#0f5b63', '#f4efe4'],
  ['TRAIN  CRASH  REPEAT', '#15131b', '#f4efe4'],
  ['90 NUMBERS, ONE DRIVER', '#d8dde4', '#1c3f78'],
  ['FOOL THE AI', '#e58aa4', '#15131b'],
  ['MUMBAI CAB', '#15131b', '#f2c51d'],
]
export const ADVERTS = ADS.length

type Cell = [number, number, number, number]
const row = (r: number, u0 = 0, u1 = 1): Cell => [u0, u1, 1 - (r + 0.985) / ROWS, 1 - (r + 0.015) / ROWS]
/** Where each thing is on the sheet: left, right, bottom, top. */
export const PIC = {
  /** One advert, or a slice of it from `a` to `b`. */
  ad: (k: number, a = 0, b = 1) => {
    k = ((k % ADVERTS) + ADVERTS) % ADVERTS
    const u = (k % 2) / 2
    return row(k >> 1, u + 0.002 + a * 0.496, u + 0.002 + b * 0.496)
  },
  /** 0 to 7: 150, 100, 50, DRS, P, left, right, chequers. */
  mark: (k: number) => row(8, k / 8 + 0.002, (k + 1) / 8 - 0.002),
  /** Corner numbers from 1. */
  corner: (k: number) => row(9, (((k - 1) % 16) + 0.03) / 16, (((k - 1) % 16) + 0.97) / 16),
  rail: (a: number, b: number) => row(10, a, b),
  tyres: (a: number, b: number) => row(11, a, b),
  concrete: (a: number, b: number) => row(12, a, b),
  blocks: (a: number, b: number) => row(13, a, b),
  garage: (k: number) => row(14, (k % 8) / 8 + 0.001, ((k % 8) + 1) / 8 - 0.001),
  glass: (a: number, b: number) => row(15, a, b),
}

function sheet(w: number, h: number) {
  const cv = document.createElement('canvas')
  cv.width = w
  cv.height = h
  return [cv, cv.getContext('2d')!] as const
}

/** Draws the sheets and hangs them on the look. `night` lights the boards from behind. */
export function print(look: Look, font: string) {
  const [cv, g] = sheet(SIZE, SIZE)
  const r = rng(4)
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  const dirt = (y: number, x = 0, w = SIZE, k = 0.4) => {
    const d = g.createLinearGradient(0, y, 0, y + H)
    d.addColorStop(0.5, 'rgba(30,24,18,0)')
    d.addColorStop(1, `rgba(30,24,18,${k})`)
    g.fillStyle = d
    g.fillRect(x, y, w, H)
  }
  ADS.forEach(([text, back, ink], i) => {
    const [x, y] = [(i % 2) * 1024, (i >> 1) * H]
    g.fillStyle = back
    g.fillRect(x, y, 1024, H)
    g.fillStyle = ink
    g.font = `800 ${text.length > 18 ? 74 : 88}px ${font}`
    g.fillText(text, x + 512, y + H * 0.53, 960)
    dirt(y, x, 1024)
  })
  ;['150', '100', '50', 'DRS', 'P'].forEach((s, i) => {
    g.fillStyle = i === 3 ? '#1f7a48' : i === 4 ? '#1c4f8f' : '#f4efe4'
    g.fillRect(i * 256, 8 * H, 256, H)
    g.fillStyle = i > 2 ? '#f4efe4' : '#15131b'
    g.font = `800 104px ${font}`
    g.fillText(s, i * 256 + 128, 8.54 * H)
  })
  for (const k of [5, 6]) {
    g.fillStyle = '#15131b'
    g.fillRect(k * 256, 8 * H, 256, H)
    g.fillStyle = '#f2c51d'
    for (let q = 0; q < 3; q++) {
      const [x, s] = [k * 256 + 128 + (q - 1) * 74, k === 5 ? -1 : 1]
      g.beginPath()
      for (const [a, b] of [[-26, 10], [0, 10], [26, 64], [0, 118], [-26, 118], [0, 64]]) g.lineTo(x + a * s, 8 * H + b)
      g.fill()
    }
  }
  for (let y = 0; y < 4; y++)
    for (let x = 0; x < 8; x++) {
      g.fillStyle = (x + y) % 2 ? '#f4efe4' : '#15131b'
      g.fillRect(7 * 256 + x * 32, 8 * H + y * 32, 32, 32)
    }
  for (let k = 0; k < 16; k++) {
    g.fillStyle = '#f2c51d'
    g.fillRect(k * 128, 9 * H, 128, H)
    g.fillStyle = '#15131b'
    g.font = `800 92px ${font}`
    g.fillText(String(k + 1), k * 128 + 64, 9.54 * H)
  }
  // three beams of steel, bolted to posts
  {
    const y = 10 * H
    g.fillStyle = '#3c3f45'
    g.fillRect(0, y, SIZE, H)
    for (let k = 0; k < 3; k++) {
      const [a, h] = [y + 3 + k * 42, 38]
      const d = g.createLinearGradient(0, a, 0, a + h)
      for (const [s, c] of [[0, '#8c9097'], [0.18, '#e0e3e8'], [0.42, '#8f939b'], [0.5, '#6d7179'], [0.6, '#a9adb5'], [0.8, '#d9dce1'], [1, '#6f737b']] as const) d.addColorStop(s, c)
      g.fillStyle = d
      g.fillRect(0, a, SIZE, h)
    }
    for (let x = 0; x < SIZE; x += 128) {
      g.fillStyle = 'rgba(20,22,26,0.45)'
      g.fillRect(x, y, 5, H)
      g.fillStyle = 'rgba(40,42,48,0.9)'
      for (let k = 0; k < 3; k++) for (const o of [14, 26]) g.fillRect(x + o, y + 18 + k * 42, 6, 6)
    }
    for (let k = 0; k < 60; k++) {
      g.fillStyle = `rgba(16,16,18,${0.08 + r() * 0.22})`
      g.fillRect(r() * SIZE, y + r() * H, 30 + r() * 160, 1.5 + r() * 3)
    }
    dirt(y, 0, SIZE, 0.35)
  }
  // stacks of tyres behind a painted belt
  {
    const y = 11 * H
    g.fillStyle = '#0a0a0b'
    g.fillRect(0, y, SIZE, H)
    for (let x = 0; x < SIZE; x += 64)
      for (let k = 0; k < 4; k++) {
        const a = y + 2 + k * 32
        const d = g.createLinearGradient(x, 0, x + 64, 0)
        for (const [s, c] of [[0, '#0b0b0c'], [0.3, '#34343a'], [0.5, '#47474e'], [0.75, '#26262a'], [1, '#0a0a0b']] as const) d.addColorStop(s, c)
        g.fillStyle = d
        g.beginPath()
        g.roundRect(x + 2, a, 60, 28, 11)
        g.fill()
        g.fillStyle = 'rgba(0,0,0,0.5)'
        g.fillRect(x + 6, a + 13, 52, 3)
      }
    for (let x = 0; x < SIZE; x += 256) {
      g.fillStyle = (x / 256) % 2 ? '#e6e1d6' : '#b8241b'
      g.fillRect(x, y + 36, 256, 52)
      g.fillStyle = 'rgba(0,0,0,0.22)'
      g.fillRect(x, y + 78, 256, 10)
      for (let q = 16; q < 256; q += 48) g.fillRect(x + q, y + 40, 4, 44)
    }
    dirt(y, 0, SIZE, 0.4)
  }
  {
    const y = 12 * H
    g.fillStyle = '#b9b5ad'
    g.fillRect(0, y, SIZE, H)
    for (let k = 0; k < 500; k++) {
      g.fillStyle = r() < 0.5 ? `rgba(90,86,80,${r() * 0.14})` : `rgba(240,236,228,${r() * 0.16})`
      g.fillRect(r() * SIZE, y + r() * H, 4 + r() * 60, 2 + r() * 14)
    }
    for (let k = 0; k < 26; k++) {
      g.fillStyle = `rgba(20,20,24,${0.1 + r() * 0.25})`
      g.fillRect(r() * SIZE, y + 60 + r() * 46, 40 + r() * 240, 1.5 + r() * 3)
    }
    for (let x = 0; x < SIZE; x += 512) {
      g.fillStyle = 'rgba(40,38,36,0.7)'
      g.fillRect(x, y, 5, H)
      g.fillStyle = 'rgba(255,255,255,0.35)'
      g.fillRect(x + 5, y, 3, H)
    }
    dirt(y, 0, SIZE, 0.5)
  }
  // big plastic blocks
  for (let k = 0; k < 16; k++) {
    const [x, y] = [k * 128, 13 * H]
    g.fillStyle = k % 4 === 0 ? '#c22a1f' : '#dcd9d2'
    g.fillRect(x, y, 128, H)
    g.fillStyle = 'rgba(255,255,255,0.25)'
    g.fillRect(x + 8, y + 8, 112, 10)
    g.fillStyle = 'rgba(0,0,0,0.3)'
    g.fillRect(x, y, 4, H)
    g.fillRect(x + 20, y + 40, 88, 9)
    g.fillRect(x + 20, y + 84, 88, 9)
    dirt(y, x, 128)
  }
  // garages, seen from the pit lane
  for (let k = 0; k < 8; k++) {
    const [x, y] = [k * 256, 14 * H]
    const team = ['#b3201a', '#1c4f8f', '#e8b51c', '#1f6b4a', '#e2632a', '#5a6470', '#0f5b63', '#9c3458'][k]
    g.fillStyle = '#d9d6cf'
    g.fillRect(x, y, 256, H)
    g.fillStyle = team
    g.fillRect(x, y, 256, 30)
    g.fillStyle = '#fff'
    for (let q = 0; q < 4; q++) g.fillRect(x + 18 + q * 60, y + 34, 40, 4)
    g.fillStyle = '#8f9298'
    g.fillRect(x, y + 108, 256, 20)
    for (const s of [16, 206]) {
      g.fillStyle = '#26282e'
      g.fillRect(x + s, y + 62, 36, 50)
      g.fillStyle = team
      for (let q = 0; q < 4; q++) g.fillRect(x + s + 3, y + 66 + q * 11, 30, 6)
      g.fillStyle = '#8fc0e0'
      g.fillRect(x + s + 4, y + 44, 28, 15)
    }
    // the car, nose out
    g.fillStyle = '#101114'
    g.fillRect(x + 76, y + 88, 22, 28)
    g.fillRect(x + 158, y + 88, 22, 28)
    g.fillRect(x + 84, y + 108, 88, 5)
    g.fillStyle = team
    g.beginPath()
    g.moveTo(x + 104, y + 110)
    g.quadraticCurveTo(x + 112, y + 74, x + 128, y + 70)
    g.quadraticCurveTo(x + 144, y + 74, x + 152, y + 110)
    g.fill()
    // people in team shirts
    for (const p of [62, 192, 132]) {
      const h = p === 132 ? 52 : 58
      g.fillStyle = '#23252b'
      g.fillRect(x + p - 6, y + h + 24, 12, 28)
      g.fillStyle = p === 132 ? '#eeeae2' : team
      g.fillRect(x + p - 8, y + h, 16, 26)
      g.fillStyle = '#8a5a3d'
      g.beginPath()
      g.arc(x + p, y + h - 6, 6, 0, 7)
      g.fill()
    }
    const d = g.createLinearGradient(0, y, 0, y + H)
    d.addColorStop(0, 'rgba(0,0,0,0.45)')
    d.addColorStop(0.25, 'rgba(0,0,0,0)')
    g.fillStyle = d
    g.fillRect(x, y, 256, H)
  }
  // hospitality windows, with guests behind them
  for (let x = 0; x < SIZE; x += 64) {
    const y = 15 * H
    const d = g.createLinearGradient(0, y, 0, y + H)
    d.addColorStop(0, '#9fb9cc')
    d.addColorStop(0.5, '#4d6478')
    d.addColorStop(1, '#22303c')
    g.fillStyle = d
    g.fillRect(x, y, 64, H)
    g.fillStyle = 'rgba(255,226,170,0.35)'
    g.fillRect(x, y + 18, 64, 5)
    if (r() < 0.75) {
      const h = 58 + r() * 16
      g.fillStyle = ['#f0ece2', '#b3402c', '#2d4a6a', '#d9a63a'][Math.floor(r() * 4)]
      g.fillRect(x + 16 + r() * 18, y + h, 17, 60)
      g.fillStyle = '#7c4f35'
      g.beginPath()
      g.arc(x + 32, y + h - 8, 8, 0, 7)
      g.fill()
    }
    g.fillStyle = '#d9dbde'
    g.fillRect(x, y, 4, H)
    g.fillRect(x, y, 64, 5)
    g.fillRect(x, y + H - 12, 64, 12)
  }
  const map = new THREE.CanvasTexture(cv)
  map.colorSpace = THREE.SRGBColorSpace
  map.wrapS = THREE.RepeatWrapping
  map.anisotropy = 8
  const boards = new THREE.MeshStandardMaterial({ map, vertexColors: true, roughness: 0.55, side: THREE.DoubleSide, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: 0.1 })
  // the picture is on the front only: from behind, a board is bare grey metal
  boards.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader
      .replace('#include <map_fragment>', '#include <map_fragment>\nif (!gl_FrontFacing) diffuseColor.rgb = vec3(.19, .19, .205);')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\nif (!gl_FrontFacing) totalEmissiveRadiance = vec3(0.);')
  }
  boards.customProgramCacheKey = () => 'boards'
  look.hang('boards', map, boards)

  const [mesh, m] = sheet(128, 128)
  m.strokeStyle = 'rgba(176,180,188,0.95)'
  m.lineWidth = 4
  for (const s of [-1, 1])
    for (let k = -2; k <= 4; k++) {
      m.beginPath()
      m.moveTo(k * 64 - 64 * s, -64)
      m.lineTo(k * 64 + 192 * s - 64 * s, 128)
      m.stroke()
    }
  const wire = new THREE.CanvasTexture(mesh)
  wire.colorSpace = THREE.SRGBColorSpace
  wire.wrapS = wire.wrapT = THREE.RepeatWrapping
  wire.repeat.setScalar(2.6)
  wire.anisotropy = 8
  look.hang('fence', wire, new THREE.MeshStandardMaterial({ map: wire, vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, roughness: 0.6, metalness: 0.4 }))
}

/** Rows of people, 40 to a row, four rows. They shift in their seats and jump up when the cars come by. */
export function crowdLook() {
  const [cv, g] = sheet(2048, 512)
  const r = rng(12)
  const shirts = ['#b5402c', '#e9e4da', '#d9a63a', '#35628c', '#3f7a5c', '#25304a', '#a65a86', '#e8e8ec', '#c8281c', '#f0c020', '#4a4a52', '#7fa3b8']
  const skins = ['#8a5a3d', '#6d4430', '#a9744f', '#c79068', '#5a3626', '#dba883']
  for (let q = 0; q < 4; q++)
    for (let k = 0; k < 40; k++) {
      if (r() < 0.07) continue
      const x = (k + 0.5) * 51.2 + (r() - 0.5) * 10
      const y = q * 128 + 34 + r() * 14
      const shirt = shirts[Math.floor(r() * shirts.length)]
      const skin = skins[Math.floor(r() * skins.length)]
      const up = r()
      // arms, some in the air
      g.strokeStyle = up < 0.3 ? skin : shirt
      g.lineWidth = 7
      g.lineCap = 'round'
      for (const s of [-1, 1]) {
        g.beginPath()
        g.moveTo(x + s * 13, y + 26)
        if (up < 0.18 || (up < 0.3 && s > 0)) g.lineTo(x + s * 19, Math.max(q * 128 + 8, y - 16))
        else g.lineTo(x + s * 17, y + 54)
        g.stroke()
      }
      const d = g.createLinearGradient(x - 16, 0, x + 16, 0)
      d.addColorStop(0, shirt)
      d.addColorStop(1, `color-mix(in srgb, ${shirt} 72%, black)`)
      g.fillStyle = d
      g.beginPath()
      g.roundRect(x - 16, y + 17, 32, 62, 9)
      g.fill()
      g.fillStyle = ['#23262e', '#3a4358', '#6d6250'][k % 3]
      g.fillRect(x - 15, y + 66, 30, q * 128 + 128 - y - 66)
      g.fillStyle = skin
      g.beginPath()
      g.arc(x, y + 4, 11, 0, 7)
      g.fill()
      g.fillStyle = r() < 0.4 ? shirts[Math.floor(r() * shirts.length)] : '#15100d'
      g.beginPath()
      g.arc(x, y + 1, 11.6, Math.PI, 0)
      g.fill()
      if (r() < 0.07) {
        // a flag on a stick
        const f = [['#b3201a', '#f0ece2'], ['#1c4f8f', '#f0ece2'], ['#e2632a', '#1f6b4a'], ['#f2c51d', '#15131b']][Math.floor(r() * 4)]
        g.fillStyle = '#d9dbde'
        g.fillRect(x + 18, q * 128 + 4, 2.5, 60)
        g.fillStyle = f[0]
        g.fillRect(x + 20, q * 128 + 5, 32, 11)
        g.fillStyle = f[1]
        g.fillRect(x + 20, q * 128 + 16, 32, 10)
      }
    }
  const map = new THREE.CanvasTexture(cv)
  map.colorSpace = THREE.SRGBColorSpace
  map.wrapS = THREE.RepeatWrapping
  map.anisotropy = 4
  const clock = { value: 0 }
  const mat = new THREE.MeshStandardMaterial({ map, vertexColors: true, alphaTest: 0.42, side: THREE.DoubleSide, roughness: 0.95 })
  mat.onBeforeCompile = (s) => {
    s.uniforms.clock = clock
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nuniform float clock;')
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        float top = step(.5, fract(uv.y * 4.));
        float seat = position.x * 1.7 + position.z * 1.3;
        transformed.y += top * (sin(clock * 5. + seat) * .035 + max(0., sin(clock * .7 + seat * .06) - .82) * 1.9);`,
      )
  }
  return { mat, clock }
}
/** Slice of the crowd for a row `long` metres wide. Each spectator gets a little over half a metre. */
export const crowd = (long: number, k: number, r: () => number): Cell => {
  const u = Math.floor(r() * 40) / 40
  return [u, u + long / 23, ((k % 4) + 0.02) / 4, ((k % 4) + 0.98) / 4]
}
