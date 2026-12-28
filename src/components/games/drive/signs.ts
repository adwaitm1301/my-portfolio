import * as THREE from 'three'
import type { Blocks } from '../shared/kit'
import type { Look } from '../shared/look'
import { PHONE } from '../shared/phone'

/* Lettering and painted walls for the suburbs. Every shop, film and slogan here is made up. */

/** Where a picture is on the sheet: left, bottom, right and top, from 0 to 1. */
export type Cell = [number, number, number, number]
type Brush = CanvasRenderingContext2D
const [SIDE, TALL] = [3072, 4096]
/** Phones get the sheet at half the size, which is a quarter of the memory. */
const SHARE = PHONE ? 0.5 : 1

/** All the boards on one big sheet, so a whole street of them is drawn in one go. */
export class Signs {
  readonly map: THREE.CanvasTexture
  private c: Brush
  private kept = new Map<string, Cell>()
  /** Rows of pictures by height, each filled from the left. */
  private rows = new Map<number, { x: number; y: number }>()
  private down = 0

  constructor(look: Look, private font: string) {
    const cv = document.createElement('canvas')
    cv.width = SIDE * SHARE
    cv.height = TALL * SHARE
    this.c = cv.getContext('2d')!
    this.c.scale(SHARE, SHARE)
    this.map = new THREE.CanvasTexture(cv)
    this.map.colorSpace = THREE.SRGBColorSpace
    this.map.anisotropy = PHONE ? 2 : 8
    look.hang('signs', this.map, new THREE.MeshStandardMaterial({ map: this.map, emissive: '#ffffff', emissiveMap: this.map, emissiveIntensity: 0.55, vertexColors: true, roughness: 0.7 }))
  }

  /** How much of the sheet is used, from 0 to 1. */
  get full() {
    return this.down / TALL
  }

  /** A picture `w` by `h` dots. Asking for the same one again gives the same one back. */
  cell(key: string, w: number, h: number, paint: (c: Brush, w: number, h: number) => void): Cell {
    const old = this.kept.get(key)
    if (old) return old
    const tall = Math.ceil(h / 16) * 16
    let row = this.rows.get(tall)
    if (!row || row.x + w > SIDE) {
      if (this.down + tall > TALL) return [0, 0.999, 0.001, 1]
      this.rows.set(tall, (row = { x: 0, y: this.down }))
      this.down += tall
    }
    const { c } = this
    c.save()
    c.translate(row.x, row.y)
    c.beginPath()
    c.rect(0, 0, w, h)
    c.clip()
    paint(c, w, h)
    c.restore()
    // half a dot in from the edge, so that neighbours never show
    const at: Cell = [(row.x + 0.5) / SIDE, 1 - (row.y + h - 0.5) / TALL, (row.x + w - 0.5) / SIDE, 1 - (row.y + 0.5) / TALL]
    row.x += w
    this.kept.set(key, at)
    return at
  }

  write(c: Brush, text: string, x: number, y: number, size: number, wide: number, weight = 700) {
    c.font = `${weight} ${size}px ${this.font}, "Nirmala UI", sans-serif`
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.fillText(text, x, y, wide)
  }

  /** A painted board: the first line large, the rest smaller. */
  board(lines: string[], wide: number, high: number, paper: string, ink: string) {
    const h = Math.round(Math.min(96, Math.max(32, high * 34)))
    const w = Math.round(Math.min(420, (h * wide) / high))
    return this.cell(`${lines.join('|')}${paper}${ink}${w}`, w, h, (c) => {
      c.fillStyle = paper
      c.fillRect(0, 0, w, h)
      c.strokeStyle = c.fillStyle = ink
      c.globalAlpha = 0.6
      c.lineWidth = Math.max(1, h * 0.03)
      c.strokeRect(h * 0.06, h * 0.06, w - h * 0.12, h * 0.88)
      c.globalAlpha = 1
      const many = lines.length
      const first = many === 1 ? 0.56 : many === 2 ? 0.42 : 0.32
      const rest = many === 2 ? 0.27 : 0.2
      let y = h * (many === 1 ? 0.54 : many === 2 ? 0.36 : 0.27)
      lines.forEach((t, i) => {
        this.write(c, t, w / 2, y, h * (i ? rest : first), w * 0.9, i ? 600 : 800)
        y += h * (i ? rest + 0.05 : (first + rest) / 2 + 0.08)
      })
    })
  }

  /** Put a picture up, facing `a`, with its middle at this height. */
  hang(b: Blocks, [u1, v1, u2, v2]: Cell, x: number, y: number, z: number, a: number, w: number, h: number) {
    const [dx, dz] = [(Math.sin(a) * w) / 2, (-Math.cos(a) * w) / 2]
    b.on('signs').quad(
      [[x - dx, y - h / 2, z - dz], [x + dx, y - h / 2, z + dz], [x + dx, y + h / 2, z + dz], [x - dx, y + h / 2, z - dz]],
      '#ffffff',
      [[u1, v1], [u2, v1], [u2, v2], [u1, v2]],
    )
  }

  /* ---------- painted walls ---------- */

  /** White figures on red earth, the way Warli villages north of the city paint their homes. */
  warli() {
    return this.cell('warli', 640, 112, (c, w, h) => {
      c.fillStyle = '#7d3a22'
      c.fillRect(0, 0, w, h)
      c.strokeStyle = c.fillStyle = '#f5ead8'
      c.lineWidth = 2
      const tri = (p: number[]) => {
        c.beginPath()
        c.moveTo(p[0], p[1])
        c.lineTo(p[2], p[3])
        c.lineTo(p[4], p[5])
        c.fill()
      }
      const line = (...p: number[]) => {
        c.beginPath()
        c.moveTo(p[0], p[1])
        for (let i = 2; i < p.length; i += 2) c.lineTo(p[i], p[i + 1])
        c.stroke()
      }
      const person = (x: number, y: number, s: number, arm = 1) => {
        tri([x - 6 * s, y - 24 * s, x + 6 * s, y - 24 * s, x, y - 15 * s])
        tri([x, y - 15 * s, x - 5 * s, y - 7 * s, x + 5 * s, y - 7 * s])
        c.beginPath()
        c.arc(x, y - 28 * s, 3 * s, 0, 7)
        c.fill()
        line(x - 2 * s, y - 7 * s, x - 4 * s, y, x - 6 * s, y)
        line(x + 2 * s, y - 7 * s, x + 3 * s, y, x + 6 * s, y)
        line(x - 6 * s, y - 24 * s, x - 11 * s, y - (arm > 0 ? 17 : 31) * s)
        line(x + 6 * s, y - 24 * s, x + 11 * s, y - (arm > 0 ? 17 : 31) * s)
      }
      line(0, 6, w, 6)
      line(0, h - 6, w, h - 6)
      for (let x = 4; x < w; x += 10) {
        line(x, 6, x + 5, 12, x + 10, 6)
        line(x, h - 6, x + 5, h - 12, x + 10, h - 6)
      }
      // the dance goes round in a ring
      for (let k = 0; k < 16; k++) {
        const a = (k / 16) * Math.PI * 2
        person(120 + Math.cos(a) * 62, 66 + Math.sin(a) * 22, 0.8, k % 2)
      }
      // huts, a palm, a cart with bullocks, and the sun
      for (const x of [230, 268]) {
        tri([x - 22, 62, x + 22, 62, x, 38])
        c.strokeRect(x - 16, 62, 32, 32)
        for (let k = -12; k < 14; k += 6) line(x + k, 62, x + k, 94)
      }
      const palm = (x: number) => {
        line(x, 94, x + 3, 40)
        for (let k = 0; k < 7; k++) line(x + 3, 40, x + 3 + Math.cos(k * 0.52 + 0.02) * 22, 40 - Math.sin(k * 0.52) * 14 + 8)
      }
      palm(316)
      palm(604)
      for (const x of [370, 398]) {
        tri([x - 14, 66, x + 2, 66, x - 4, 78])
        tri([x - 4, 78, x + 14, 66, x + 12, 82])
        for (const k of [-10, -6, 8, 11]) line(x + k, 76, x + k, 94)
        line(x + 14, 66, x + 20, 58)
        line(x + 16, 64, x + 24, 64)
      }
      line(410, 80, 470, 80)
      for (const x of [440, 462]) {
        c.beginPath()
        c.arc(x, 84, 10, 0, 7)
        c.stroke()
        for (let k = 0; k < 6; k++) line(x, 84, x + Math.cos(k * 1.05) * 10, 84 + Math.sin(k * 1.05) * 10)
      }
      person(452, 78, 0.9)
      for (const x of [500, 524, 548, 572]) person(x, 94, 1, 0)
      c.beginPath()
      c.arc(530, 34, 11, 0, 7)
      c.stroke()
      for (let k = 0; k < 14; k++) line(530 + Math.cos(k * 0.45) * 13, 34 + Math.sin(k * 0.45) * 13, 530 + Math.cos(k * 0.45) * 19, 34 + Math.sin(k * 0.45) * 19)
    })
  }

  /** Whitewash, a band of colour, and a word from the council. */
  slogan(text: string, hue: string) {
    return this.cell(`wall${text}`, 384, 48, (c, w, h) => {
      c.fillStyle = '#efe8da'
      c.fillRect(0, 0, w, h)
      c.fillStyle = hue
      c.fillRect(0, h - 8, w, 8)
      c.fillRect(0, 0, w, 4)
      this.write(c, text, w / 2, h * 0.5, 25, w * 0.94, 800)
    })
  }

  /** A hand-painted film poster. */
  film(name: string, line: string, paper: string, ink: string) {
    return this.cell(name, 160, 208, (c, w, h) => {
      c.fillStyle = paper
      c.fillRect(0, 0, w, h)
      c.fillStyle = 'rgba(255,255,255,0.14)'
      for (let k = 0; k < 12; k++) {
        c.beginPath()
        c.moveTo(w / 2, 84)
        c.arc(w / 2, 84, 120, (k * Math.PI) / 6, (k * Math.PI) / 6 + 0.25)
        c.fill()
      }
      c.fillStyle = ink
      for (const [dx, dy, s] of [[54, 72, 1], [106, 86, 0.82]]) {
        c.beginPath()
        c.arc(dx, dy, 22 * s, 0, 7)
        c.ellipse(dx, dy + 58 * s, 34 * s, 36 * s, 0, Math.PI, 0)
        c.fill()
      }
      this.write(c, name, w / 2, 164, 26, w * 0.9, 800)
      this.write(c, line, w / 2, 190, 14, w * 0.9, 600)
      c.strokeStyle = ink
      c.lineWidth = 5
      c.strokeRect(4, 4, w - 8, h - 8)
    })
  }

  /** A big printed advertisement: a picture on one side, words on the other. */
  advert(big: string, small: string, paper: string, ink: string, draw: (c: Brush, x: number, y: number, s: number) => void) {
    return this.cell(big + small, 320, 160, (c, w, h) => {
      const g = c.createLinearGradient(0, 0, w, h)
      g.addColorStop(0, paper)
      g.addColorStop(1, ink)
      c.fillStyle = g
      c.fillRect(0, 0, w, h)
      c.fillStyle = paper
      c.globalAlpha = 0.72
      c.fillRect(0, 0, w, h)
      c.globalAlpha = 1
      draw(c, w * 0.22, h * 0.52, h * 0.36)
      c.fillStyle = ink
      this.write(c, big, w * 0.68, h * 0.42, 40, w * 0.56, 800)
      this.write(c, small, w * 0.68, h * 0.7, 19, w * 0.56, 600)
    })
  }
}

export const FILMS: [string, string, string, string][] = [
  ['प्यार का मीटर', 'NOW SHOWING', '#b8271f', '#ffe9a8'],
  ['MONSOON MAIL', 'एक भीगी कहानी', '#14455e', '#f6f1e4'],
  ['दादर का शेरा', 'DOUBLE ACTION', '#e0a11e', '#3a120c'],
  ['आख़िरी लोकल', 'THIS FRIDAY', '#2a1c3d', '#ffd9c2'],
]
export const SLOGANS: [string, string][] = [
  ['स्वच्छ मुंबई, सुंदर मुंबई', '#2c7a4b'],
  ['झाडे लावा, झाडे जगवा', '#3f7f2c'],
  ['पाणी वाचवा', '#2b6c9e'],
  ['NO PARKING · वाहने लावू नयेत', '#b3271f'],
  ['हॉर्न वाजवू नका', '#a2561c'],
]
const round = (c: Brush, x: number, y: number, r: number, color: string) => {
  c.fillStyle = color
  c.beginPath()
  c.arc(x, y, r, 0, 7)
  c.fill()
}
export const ADVERTS: Parameters<Signs['advert']>[] = [
  ['कटिंग चहा', 'TEN RUPEES. ALWAYS.', '#f2d3a0', '#5a2a12', (c, x, y, s) => {
    c.fillStyle = '#b9692c'
    c.beginPath()
    c.moveTo(x - s * 0.5, y - s * 0.7)
    c.lineTo(x + s * 0.5, y - s * 0.7)
    c.lineTo(x + s * 0.36, y + s * 0.8)
    c.lineTo(x - s * 0.36, y + s * 0.8)
    c.fill()
    c.strokeStyle = '#fff6e6'
    c.lineWidth = 5
    for (const k of [-0.2, 0.2]) {
      c.beginPath()
      c.moveTo(x + k * s, y - s * 0.85)
      c.quadraticCurveTo(x + k * s + 9, y - s * 1.05, x + k * s, y - s * 1.25)
      c.stroke()
    }
  }],
  ['MONSOON SALE', 'UMBRELLAS, HALF OFF', '#cfe6ee', '#123f5c', (c, x, y, s) => {
    for (let k = 0; k < 4; k++) {
      c.fillStyle = k % 2 ? '#e8432f' : '#ffd23f'
      c.beginPath()
      c.moveTo(x, y)
      c.arc(x, y, s, Math.PI + (k * Math.PI) / 4, Math.PI + ((k + 1) * Math.PI) / 4)
      c.fill()
    }
    c.fillStyle = '#123f5c'
    c.fillRect(x - 2, y, 4, s * 0.9)
  }],
  ['वडा पाव', 'THE CITY RUNS ON IT', '#ffe2a6', '#7a1f12', (c, x, y, s) => {
    round(c, x, y - s * 0.1, s * 0.95, '#d99a4e')
    round(c, x, y + s * 0.05, s * 0.75, '#c97a22')
    c.fillStyle = '#4b9a3a'
    c.fillRect(x - s * 0.9, y + s * 0.1, s * 1.8, s * 0.16)
    round(c, x, y + s * 0.55, s * 0.6, '#d99a4e')
  }],
  ['मोटर ड्रायव्हिंग स्कूल', 'LEARN TO DRIVE IN 21 DAYS', '#f6f1e4', '#a81f16', (c, x, y, s) => {
    c.strokeStyle = '#a81f16'
    c.lineWidth = s * 0.22
    c.beginPath()
    c.arc(x, y, s * 0.8, 0, 7)
    c.stroke()
    c.lineWidth = s * 0.14
    for (const k of [0, 2.1, 4.2]) {
      c.beginPath()
      c.moveTo(x, y)
      c.lineTo(x + Math.cos(k + 1.57) * s * 0.8, y + Math.sin(k + 1.57) * s * 0.8)
      c.stroke()
    }
  }],
  ['SEA VIEW HOMES', '2 BHK, IF YOU LEAN OUT', '#dff0e6', '#17503f', (c, x, y, s) => {
    c.fillStyle = '#17503f'
    c.fillRect(x - s * 0.7, y - s, s * 0.6, s * 1.9)
    c.fillStyle = '#2f8a6c'
    c.fillRect(x + s * 0.02, y - s * 0.5, s * 0.6, s * 1.4)
    c.fillStyle = '#ffe9a8'
    for (let i = 0; i < 5; i++) for (const k of [-0.56, -0.32, 0.16, 0.4]) if (k < 0 || i > 1) c.fillRect(x + k * s, y - s * 0.85 + i * s * 0.34, s * 0.12, s * 0.16)
  }],
  ['साड्यांचे घर', 'PAITHANI AND COTTON', '#f3c7d2', '#6d1238', (c, x, y, s) => {
    ;['#6d1238', '#d1396a', '#e8a33d', '#2f7a68'].forEach((k, i) => {
      c.fillStyle = k
      c.beginPath()
      c.moveTo(x - s + i * s * 0.5, y - s * 0.9)
      c.quadraticCurveTo(x - s * 0.7 + i * s * 0.5, y, x - s + i * s * 0.5, y + s * 0.9)
      c.lineTo(x - s * 0.55 + i * s * 0.5, y + s * 0.9)
      c.quadraticCurveTo(x - s * 0.25 + i * s * 0.5, y, x - s * 0.55 + i * s * 0.5, y - s * 0.9)
      c.fill()
    })
  }],
]
