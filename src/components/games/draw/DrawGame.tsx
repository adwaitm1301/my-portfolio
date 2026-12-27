'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { Bar, Card } from '../shared/Shell'
import { DoodleNet, frameOf, inkOf, shrink, SIDE, type Frame, type Stroke } from './net'

const ROUNDS = 5
/** Drawing units: the sheet is always 600 across, whatever the screen. */
const SHEET = 600
const EASY = ['house', 'fish', 'umbrella', 'sun', 'ice cream', 'sailboat', 'cup', 'star', 'cat', 'clock', 'tree', 'butterfly', 'eyeglasses', 'car']
const a = (w: string) => (w === 'eyeglasses' || w === 'lightning' ? w : `${/^[aeiou]/.test(w) ? 'an' : 'a'} ${w}`)

type Step = 'draw' | 'fool' | 'won' | 'end'
interface Win {
  word: string
  became: string
  extra: number
}

export default function DrawGame() {
  const sheet = useRef<HTMLCanvasElement>(null)
  const eye = useRef<HTMLCanvasElement>(null)
  const parts = useRef<HTMLCanvasElement>(null)
  const net = useRef<DoodleNet | null>(null)
  const strokes = useRef<Stroke[]>([])
  /** How many strokes belong to the honest drawing; the rest are there to fool it. */
  const base = useRef(0)
  const frame = useRef<Frame | null>(null)
  const heat = useRef<Float32Array | null>(null)
  const drawing = useRef(false)
  const queued = useRef(0)
  const [words, setWords] = useState<string[]>([])
  const [round, setRound] = useState(0)
  const [step, setStep] = useState<Step>('draw')
  const [guess, setGuess] = useState<{ name: string; p: number }[]>([])
  const [extra, setExtra] = useState(0)
  const [wins, setWins] = useState<Win[]>([])
  const [state, setState] = useState<'loading' | 'ready' | 'broken'>('loading')
  const [some, setSome] = useState(false)
  const word = words[round] ?? ''
  const live = useRef({ step, word })
  live.current = { step, word }

  const deal = useCallback(() => {
    const w = [...EASY]
    for (let i = w.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1))
      ;[w[i], w[j]] = [w[j], w[i]]
    }
    setWords(w.slice(0, ROUNDS))
  }, [])

  const paint = useCallback(() => {
    const cv = sheet.current
    const g = cv?.getContext('2d')
    if (!cv || !g) return
    const k = cv.width / SHEET
    g.setTransform(1, 0, 0, 1, 0, 0)
    g.clearRect(0, 0, cv.width, cv.height)
    g.setTransform(k, 0, 0, k, 0, 0)
    const f = frame.current
    if (heat.current && f) {
      // the 28 by 28 picture, laid back over the page
      const cell = 304 / 7 / f.s
      const max = Math.max(0.12, ...heat.current)
      heat.current.forEach((v, i) => {
        if (v < max * 0.12) return
        g.globalAlpha = 0.25 + 0.75 * (v / max)
        g.fillStyle = '#ffb27a'
        g.fillRect(f.x - 152 / f.s + (i % 7) * cell, f.y - 152 / f.s + Math.floor(i / 7) * cell, cell + 0.5, cell + 0.5)
      })
      g.globalAlpha = 1
    }
    g.lineWidth = 11
    g.lineCap = g.lineJoin = 'round'
    strokes.current.forEach((s, i) => {
      ink(g, s, base.current && i >= base.current ? '#b3221a' : '#1d1a22')
    })
  }, [])

  /** Show the drawing to the network. `lifted` means the pen has left the paper. */
  const ask = useCallback(
    (lifted: boolean) => {
      const n = net.current
      if (!n) return
      const { step, word } = live.current
      if (!strokes.current.length) {
        setGuess([])
        wipe(eye.current)
        wipe(parts.current)
        return
      }
      const f = step === 'draw' ? frameOf(strokes.current) : frame.current!
      const x = shrink(strokes.current, f)
      const { p, maps } = n.see(x)
      const list = n.names.map((name, i) => ({ name, p: p[i] })).sort((u, v) => v.p - u.p)
      setGuess(list.slice(0, 5))
      show(eye.current, x)
      showMaps(parts.current, maps)
      const mine = p[n.names.indexOf(word)]
      if (step === 'draw' && lifted && list[0].name === word && mine > 0.6) {
        frame.current = f
        base.current = strokes.current.length
        void n.leans(x, n.names.indexOf(word)).then((h) => {
          if (frame.current !== f) return
          heat.current = h
          paint()
        })
        setExtra(0)
        setStep('fool')
      }
      if (step === 'fool') {
        const more = inkOf(strokes.current.slice(base.current)) / inkOf(strokes.current.slice(0, base.current))
        setExtra(more)
        if (lifted && strokes.current.length > base.current && list[0].name !== word) {
          setWins((w) => [...w, { word, became: list[0].name, extra: more }])
          setStep('won')
        }
      }
    },
    [paint],
  )

  useEffect(() => {
    let dead = false
    deal()
    DoodleNet.load()
      .then((n) => {
        if (dead) return
        net.current = n
        setState('ready')
        if (strokes.current.length) ask(true)
      })
      .catch(() => !dead && setState('broken'))
    return () => void (dead = true)
  }, [deal, ask])

  useEffect(() => {
    const cv = sheet.current
    if (!cv) return
    const fit = () => {
      cv.width = cv.height = Math.round(cv.clientWidth * Math.min(2, devicePixelRatio || 1)) || 600
      paint()
    }
    const watch = new ResizeObserver(fit)
    watch.observe(cv)
    return () => watch.disconnect()
  }, [paint])

  useEffect(paint, [step, paint])

  const clear = useCallback(() => {
    if (live.current.step === 'fool') strokes.current.length = base.current
    else {
      strokes.current = []
      base.current = 0
      frame.current = null
      heat.current = null
    }
    setSome(strokes.current.length > 0)
    paint()
    ask(false)
  }, [paint, ask])

  const undo = useCallback(() => {
    if (live.current.step === 'won' || strokes.current.length <= base.current) return
    strokes.current.pop()
    setSome(strokes.current.length > 0)
    paint()
    ask(false)
  }, [paint, ask])

  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'z') {
        e.preventDefault()
        undo()
      }
    }
    addEventListener('keydown', key)
    return () => removeEventListener('keydown', key)
  }, [undo])

  const next = () => {
    strokes.current = []
    base.current = 0
    frame.current = heat.current = null
    setGuess([])
    setExtra(0)
    setSome(false)
    wipe(eye.current)
    wipe(parts.current)
    if (round + 1 >= ROUNDS) setStep('end')
    else {
      setRound(round + 1)
      setStep('draw')
    }
    paint()
  }
  const again = () => {
    deal()
    setRound(0)
    setWins([])
    setStep('draw')
  }

  const point = (e: React.PointerEvent | PointerEvent): [number, number] => {
    const r = sheet.current!.getBoundingClientRect()
    return [((e.clientX - r.left) / r.width) * SHEET, ((e.clientY - r.top) / r.height) * SHEET]
  }
  const down = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (e.button || state !== 'ready' || step === 'won' || step === 'end') return
    e.currentTarget.setPointerCapture(e.pointerId)
    drawing.current = true
    strokes.current.push([point(e)])
    setSome(true)
    paint()
  }
  const move = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawing.current) return
    const s = strokes.current[strokes.current.length - 1]
    const list = e.nativeEvent.getCoalescedEvents?.() ?? []
    for (const k of list.length ? list : [e.nativeEvent]) {
      const p = point(k)
      const q = s[s.length - 1]
      if (Math.hypot(p[0] - q[0], p[1] - q[1]) > 2.5) s.push(p)
    }
    if (!queued.current)
      queued.current = requestAnimationFrame(() => {
        queued.current = 0
        paint()
        if (drawing.current) ask(false)
      })
  }
  const up = () => {
    if (!drawing.current) return
    drawing.current = false
    ask(true)
    paint()
  }

  const won = step === 'won' ? wins[wins.length - 1] : null
  const best = wins.length ? wins.reduce((m, w) => (w.extra < m.extra ? w : m)) : null
  const top = guess[0]

  return (
    <div className="play w-page" data-step={step}>
      <Bar here="/journey/draw" />
      <main className="w-main">
        <header className="w-head">
          <span className="w-round">
            Drawing {round + 1} of {ROUNDS}
          </span>
          <h1>{won ? 'Fooled it' : step === 'fool' ? 'Now fool it' : word ? `Draw ${a(word)}` : 'Draw something'}</h1>
          <p aria-live="polite">
            {state === 'broken'
              ? 'The network didn’t load. Refresh the page to try again.'
              : won
                ? `You still see ${a(won.word)}. It sees ${a(won.became)}. That took ${pct(won.extra)} extra ink.`
                : step === 'fool'
                  ? `It’s sure this is ${a(word)}. Add as little ink as you can until it says something else. The orange parts are what it relies on.`
                  : 'A small neural network guesses as you draw. Keep going until it gets it.'}
          </p>
        </header>

        <div className="w-board">
          <div className="w-sheet">
            <canvas ref={sheet} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} aria-label={`Drawing sheet. ${word ? `Draw ${a(word)}` : ''}`} />
          </div>
          <div className="w-tools">
            {won ? (
              <button type="button" className="w-btn w-go" autoFocus onClick={next}>
                {round + 1 >= ROUNDS ? 'See how you did' : 'Next drawing'}
              </button>
            ) : (
              <>
                <button type="button" className="w-btn" disabled={!some || (step === 'fool' && !extra)} onClick={undo}>
                  Undo
                </button>
                <button type="button" className="w-btn" disabled={!some || (step === 'fool' && !extra)} onClick={clear}>
                  {step === 'fool' ? 'Remove my changes' : 'Clear'}
                </button>
                <button type="button" className="w-btn" onClick={next}>
                  Skip
                </button>
              </>
            )}
            {step === 'fool' && extra > 0 && <span>{pct(extra)} extra ink</span>}
          </div>
        </div>

        <aside className="w-right" aria-label="What the network sees">
          <h2>{state === 'loading' ? 'Loading the network' : top ? (top.p > 0.45 ? `It sees ${a(top.name)}` : 'Not sure yet') : 'Waiting for your first line'}</h2>
          <ol>
            {Array.from({ length: 5 }, (_, i) => guess[i]).map((g, i) => (
              <li key={i} data-want={g?.name === word || undefined}>
                <span>{g ? g.name : ''}</span>
                <b>{g ? (g.p < 0.01 ? '<1%' : pct(g.p)) : ''}</b>
                <i style={{ transform: `scaleX(${g ? Math.max(0.005, g.p) : 0})` }} />
              </li>
            ))}
          </ol>
          <div className="w-eyes">
            <figure>
              <canvas ref={eye} width={SIDE} height={SIDE} />
              <figcaption>Its input, 28 × 28 pixels</figcaption>
            </figure>
            <figure>
              <canvas ref={parts} width={SIDE * 4 + 3} height={SIDE * 4 + 3} />
              <figcaption>First layer, 16 filters</figcaption>
            </figure>
          </div>
          <p>
            I trained it on 70,000 doodles from Google’s{' '}
            <a href="https://github.com/googlecreativelab/quickdraw-dataset" target="_blank" rel="noopener noreferrer" className="w-btn-source">
              Quick, Draw! dataset
            </a>{' '}
            (CC BY 4.0). It gets 92% right on doodles it has never seen. It runs in your browser and your drawings stay there.
          </p>
        </aside>
      </main>

      {step === 'end' && (
        <Card
          color="#8fd0a8"
          over={`Fooled ${wins.length} of ${ROUNDS}`}
          title={best ? `${pct(best.extra)} was enough` : 'It held its ground'}
        >
          <p>
            {best
              ? `With ${pct(best.extra)} more ink, ${a(best.word)} became ${a(best.became)}. People don’t fall for that. Networks do, which is why I care about finding what they get wrong as much as what they get right.`
              : 'You didn’t fool it this time. Look for the orange parts and draw across them.'}
          </p>
          <div className="p-links">
            <button type="button" className="p-btn" autoFocus onClick={again}>
              Play again
            </button>
            <a href="https://github.com/adwaitm1301/loophole-finder" target="_blank" rel="noopener noreferrer" className="p-btn-link">
              See my current research
            </a>
          </div>
          <p className="p-note">
            I’m Adwait, and I’m looking for research-focused ML internships. <a href="mailto:adwait.m.1301@gmail.com">Email me</a> or{' '}
            <a href="/#work">see my work</a>.
          </p>
        </Card>
      )}
    </div>
  )
}

const pct = (v: number) => `${v > 0 && v < 0.01 ? 'under 1' : Math.round(v * 100)}%`

function wipe(cv: HTMLCanvasElement | null) {
  cv?.getContext('2d')?.clearRect(0, 0, cv.width, cv.height)
}

function show(cv: HTMLCanvasElement | null, x: Float32Array) {
  const g = cv?.getContext('2d')
  if (!g) return
  const im = g.createImageData(SIDE, SIDE)
  x.forEach((v, i) => im.data.set([22 + v * 233, 19 + v * 226, 28 + v * 198, 255], i * 4))
  g.putImageData(im, 0, 0)
}

function showMaps(cv: HTMLCanvasElement | null, maps: Float32Array) {
  const g = cv?.getContext('2d')
  if (!g) return
  let max = 0.01
  for (const v of maps) max = Math.max(max, v)
  for (let m = 0; m < 16; m++) {
    const im = g.createImageData(SIDE, SIDE)
    for (let i = 0; i < SIDE * SIDE; i++) {
      const v = Math.min(1, (maps[m * SIDE * SIDE + i] / max) * 1.6)
      im.data.set([22 + v * 233, 19 + v * 122, 28 + v * 45, 255], i * 4)
    }
    g.putImageData(im, (m % 4) * (SIDE + 1), Math.floor(m / 4) * (SIDE + 1))
  }
}

/** A felt-tip line: curved through the points, thinner where the hand moved fast, soaking in at the ends. */
function ink(g: CanvasRenderingContext2D, s: Stroke, color: string) {
  g.strokeStyle = g.fillStyle = color
  let w = 11
  const dot = (p: Stroke[number], r: number) => {
    g.beginPath()
    g.arc(p[0], p[1], r, 0, 7)
    g.fill()
  }
  dot(s[0], 5.5)
  for (let i = 1; i < s.length; i++) {
    const [a, b, c] = [s[Math.max(0, i - 2)], s[i - 1], s[i]]
    w += (Math.max(7.5, 12.5 - Math.hypot(c[0] - b[0], c[1] - b[1]) * 0.12) - w) * 0.3
    g.lineWidth = w
    g.beginPath()
    g.moveTo((a[0] + b[0]) / 2, (a[1] + b[1]) / 2)
    g.quadraticCurveTo(b[0], b[1], (b[0] + c[0]) / 2, (b[1] + c[1]) / 2)
    if (i === s.length - 1) g.lineTo(c[0], c[1])
    g.stroke()
  }
  if (s.length > 1) dot(s[s.length - 1], w * 0.5)
}
