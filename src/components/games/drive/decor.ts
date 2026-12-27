import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import type { House } from '../shared/house'
import type { Blocks } from '../shared/kit'
import { rng } from '../shared/rand'

/* What makes one Mumbai street unlike the next: chawl galleries with the washing out, awnings,
   painted film posters, neon and tin roofs. Every film and shop here is made up. */

const CLOTH = ['#c43b2f', '#e0932f', '#2f7a68', '#2c5c8f', '#efe7d6', '#8a3a72', '#d8b03a', '#57606e']
const POSTERS: [string, string, string, string][] = [
  ['प्यार का मीटर', 'NOW SHOWING', '#b8271f', '#ffe9a8'],
  ['MONSOON MAIL', 'एक भीगी कहानी', '#14455e', '#f6f1e4'],
  ['दादर का शेरा', 'DOUBLE ACTION', '#e0a11e', '#3a120c'],
  ['आख़िरी लोकल', 'THIS FRIDAY', '#2a1c3d', '#ffd9c2'],
]
const NEON: [string, string][] = [
  ['होटल सागर', '#ff5aa0'],
  ['IRANI CAFÉ', '#4fe3d6'],
  ['कोल्ड ड्रिंक', '#ffd23f'],
  ['LODGING', '#ff6b4a'],
  ['पान भंडार', '#7dff8a'],
  ['STD · PCO', '#8fb4ff'],
]

function sheet(w: number, h: number, paint: (c: CanvasRenderingContext2D) => void) {
  const cv = document.createElement('canvas')
  cv.width = w
  cv.height = h
  paint(cv.getContext('2d')!)
  const t = new THREE.CanvasTexture(cv)
  t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 8
  return t
}

/** A flat card showing one cell of a sheet. */
function card(x: number, y: number, z: number, yaw: number, w: number, h: number, i: number, cols: number, rows: number) {
  const g = new THREE.PlaneGeometry(w, h)
  const uv = g.getAttribute('uv')
  for (let k = 0; k < uv.count; k++) uv.setXY(k, ((i % cols) + uv.getX(k)) / cols, 1 - (Math.floor(i / cols) + 1 - uv.getY(k)) / rows)
  return g.rotateY(yaw).translate(x, y, z)
}

export function buildDecor(b: Blocks, scene: THREE.Scene, houses: House[], font: string) {
  const r = rng(97)
  const posters: THREE.BufferGeometry[] = []
  const neon: THREE.BufferGeometry[] = []

  houses.forEach((h, n) => {
    const chawl = h.kind === 'block' && h.tone % 3 !== 1
    b.on('paint').finish(0.85)
    for (const s of [-1, 1]) {
      const face = h.x + (s * h.w) / 2
      if (chawl) {
        const rail = ['#2f6a5a', '#7a3128', '#2d4a72', '#6b5a48'][h.tone % 4]
        for (let y = 7.3; y < h.h - 1; y += 3.2) {
          b.box(face + s * 0.6, y - 0.18, h.z, 1.2, 0.18, h.d, '#cdbfae').box(face + s * 1.17, y + 0.92, h.z, 0.08, 0.1, h.d, rail)
          for (let z = -h.d / 2 + 0.1; z < h.d / 2; z += 1.9) b.box(face + s * 1.17, y, h.z + z, 0.08, 0.95, 0.08, rail)
          // the washing
          if (r() < 0.62) {
            let z = h.z - h.d / 2 + 0.4 + r() * 2
            const many = 2 + Math.floor(r() * 4)
            for (let k = 0; k < many && z < h.z + h.d / 2 - 0.8; k++) {
              const wide = 0.45 + r() * 0.6
              const drop = 0.55 + r() * 0.7
              b.box(face + s * 1.25, y + 1.0 - drop, z + wide / 2, 0.04, drop, wide, CLOTH[Math.floor(r() * CLOTH.length)])
              z += wide + 0.12
            }
          }
        }
      }
      // striped awnings over some of the shops
      if ((n + (s > 0 ? 1 : 0)) % 3 === 0) {
        const tone = CLOTH[(n * 3 + s + 8) % CLOTH.length]
        for (let k = 0; k * 0.7 < h.d - 1; k++) b.box(face + s * 0.95, 3.02 + (k % 2) * 0.004, h.z - h.d / 2 + 0.8 + k * 0.7, 1.5, 0.08, 0.7, k % 2 ? '#efe7d6' : tone)
      }
      // coolers hung off the taller walls
      if (h.kind === 'tower')
        for (let k = 0; k < 9; k++) b.box(face + s * 0.22, 5 + Math.floor(r() * (h.h / 3.2 - 2)) * 3.2, h.z + (r() - 0.5) * (h.d - 2), 0.42, 0.55, 0.85, '#d8d6d0')
      if (h.kind !== 'tower' && r() < 0.34) neon.push(card(face + s * (chawl ? 1.3 : 0.95), 5.1 + r() * 1.2, h.z + (r() - 0.5) * Math.max(0, h.d - 6), (s * Math.PI) / 2, 4.6, 1.15, Math.floor(r() * NEON.length), 2, 3))
    }
    // a painted poster high on a side wall
    if (h.kind !== 'deco' && h.h > 16 && r() < 0.3) {
      const s = r() < 0.5 ? -1 : 1
      const w = Math.min(h.w - 1.5, 7)
      posters.push(card(h.x, h.h - w * 0.75 - 1, h.z + s * (h.d / 2 + 0.06), s > 0 ? 0 : Math.PI, w, w * 1.25, Math.floor(r() * POSTERS.length), 4, 1))
    }
    // tin sheds on some roofs
    if (h.kind === 'block' && h.tone % 4 === 2) {
      const top = h.h + 2.5
      b.finish(0.45, 0.6)
      for (let k = -3; k <= 3; k++) b.box(h.x + k * (h.w / 9), top + (k % 2) * 0.06, h.z - h.d * 0.18, h.w / 9, 0.07, h.d * 0.5, k % 2 ? '#8d9aa3' : '#77848d')
      for (const i of [-1, 1]) for (const k of [-1, 1]) b.box(h.x + i * h.w * 0.34, h.h, h.z - h.d * 0.18 + k * h.d * 0.22, 0.12, 2.5, 0.12, '#4a4038')
    }
  })

  const films = sheet(1024, 320, (c) => {
    POSTERS.forEach(([name, line, paper, ink], i) => {
      const x = i * 256
      c.fillStyle = paper
      c.fillRect(x, 0, 256, 320)
      // sunburst, two silhouettes and the title, the way a hand painter would lay it out
      c.fillStyle = 'rgba(255,255,255,0.13)'
      for (let k = 0; k < 12; k++) {
        c.beginPath()
        c.moveTo(x + 128, 130)
        c.arc(x + 128, 130, 118, (k * Math.PI) / 6, (k * Math.PI) / 6 + 0.25)
        c.fill()
      }
      c.fillStyle = ink
      for (const [dx, dy, s] of [[88, 118, 1], [168, 140, 0.82]]) {
        c.beginPath()
        c.arc(x + dx, dy, 34 * s, 0, 7)
        c.ellipse(x + dx, dy + 88 * s, 52 * s, 56 * s, 0, Math.PI, 0)
        c.fill()
      }
      c.textAlign = 'center'
      c.font = `800 38px ${font}, sans-serif`
      c.fillText(name, x + 128, 252, 236)
      c.font = `600 22px ${font}, sans-serif`
      c.fillText(line, x + 128, 292, 236)
      c.strokeStyle = ink
      c.lineWidth = 8
      c.strokeRect(x + 6, 6, 244, 308)
    })
  })
  const signs = sheet(1024, 384, (c) => {
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    NEON.forEach(([name, hue], i) => {
      const [x, y] = [(i % 2) * 512, Math.floor(i / 2) * 128]
      c.fillStyle = '#14101a'
      c.fillRect(x + 4, y + 4, 504, 120)
      c.strokeStyle = c.fillStyle = hue
      c.shadowColor = hue
      c.shadowBlur = 18
      c.lineWidth = 5
      c.strokeRect(x + 18, y + 18, 476, 92)
      c.font = `700 60px ${font}, sans-serif`
      c.fillText(name, x + 256, y + 68, 440)
      c.shadowBlur = 0
    })
  })

  const paint = new THREE.MeshStandardMaterial({ map: films, roughness: 0.9 })
  const lit = new THREE.MeshBasicMaterial({ map: signs, toneMapped: false, color: '#777777' })
  for (const [list, m] of [[posters, paint], [neon, lit]] as const) {
    if (!list.length) continue
    scene.add(new THREE.Mesh(mergeGeometries(list), m))
    list.forEach((g) => g.dispose())
  }
  /** Turn the neon up as it gets dark. */
  return (night: number) => lit.color.setScalar(0.45 + night * 0.85)
}
