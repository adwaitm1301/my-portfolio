'use client'

import { HID, IN, type Brain, type Score } from './brain'

/** One bar per generation: how far round the best car got. Full bars finished a lap. */
export function Chart({ log }: { log: Score[] }) {
  const shown = log.slice(-30)
  return (
    <figure>
      <svg viewBox="0 0 240 60" role="img" aria-label="Best distance in each generation">
        {shown.map((s, i) => (
          <rect key={s.gen} x={i * 8} y={60 - Math.max(2, s.best * 60)} width="6" height={Math.max(2, s.best * 60)} rx="1.5" fill={s.lap ? '#8fd0a8' : '#ff8d49'} />
        ))}
      </svg>
      <figcaption>{log.some((s) => s.lap) ? 'Green generations finished the lap' : 'How far the best car got, each generation'}</figcaption>
    </figure>
  )
}

const SENSES = ['Far left', 'Left', 'Ahead left', 'Ahead', 'Ahead right', 'Right', 'Far right', 'Speed']

/** The leader's network, live. Orange pushes up, blue pushes down. */
export function sketch(cv: HTMLCanvasElement, b: Brain) {
  const g = cv.getContext('2d')
  if (!g) return
  const { width: W, height: H } = cv
  g.clearRect(0, 0, W, H)
  const y = (i: number, n: number) => 28 + ((H - 56) * i) / (n - 1)
  const X = [168, 300, 420]
  const outY = [H * 0.36, H * 0.64]
  const wire = (x1: number, y1: number, x2: number, y2: number, w: number, on: number) => {
    const s = w * on
    g.strokeStyle = s > 0 ? '#ff8d49' : '#78c5cf'
    g.globalAlpha = Math.min(0.9, Math.abs(s) * 0.5 + 0.04)
    g.lineWidth = Math.min(5, 0.6 + Math.abs(s) * 2)
    g.beginPath()
    g.moveTo(x1, y1)
    g.lineTo(x2, y2)
    g.stroke()
  }
  let p = 0
  for (let h = 0; h < HID; h++) {
    p++
    for (let i = 0; i < IN; i++) wire(X[0], y(i, IN), X[1], y(h, HID), b.w[p++], b.seen[i])
  }
  for (const oy of outY) {
    p++
    for (let h = 0; h < HID; h++) wire(X[1], y(h, HID), X[2], oy, b.w[p++], b.mid[h])
  }
  g.globalAlpha = 1
  const dot = (x: number, yy: number, v: number) => {
    g.beginPath()
    g.arc(x, yy, 10, 0, 7)
    g.fillStyle = '#4a4259'
    g.fill()
    g.beginPath()
    g.arc(x, yy, Math.min(10, 2 + Math.abs(v) * 8), 0, 7)
    g.fillStyle = v >= 0 ? '#ff8d49' : '#78c5cf'
    g.fill()
  }
  g.font = `600 21px ${getComputedStyle(cv).fontFamily}`
  g.textBaseline = 'middle'
  const text = (s: string, x: number, yy: number, align: CanvasTextAlign) => {
    g.textAlign = align
    g.fillStyle = '#fff5e2'
    g.fillText(s, x, yy)
  }
  for (let i = 0; i < IN; i++) {
    dot(X[0], y(i, IN), b.seen[i])
    text(SENSES[i], X[0] - 20, y(i, IN), 'right')
  }
  for (let h = 0; h < HID; h++) dot(X[1], y(h, HID), b.mid[h])
  dot(X[2], outY[0], b.act[0])
  dot(X[2], outY[1], b.act[1])
  text(b.act[0] > 0.15 ? 'Right' : b.act[0] < -0.15 ? 'Left' : 'Straight', X[2] + 20, outY[0], 'left')
  text(b.act[1] > 0 ? 'Gas' : 'Brake', X[2] + 20, outY[1], 'left')
}
