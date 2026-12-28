'use client'

import { useEffect, useRef, useState } from 'react'
import { useInView, useReducedMotion } from 'framer-motion'

/* ---------- Loophole Finder: numbers are the "Cancel" row of the repo's results table ---------- */

const METHODS = [
  { name: 'AI on its own', n: 20.5 },
  { name: 'With the usual quick fix', n: 18.5 },
  { name: 'With Loophole Finder', n: 0 },
]

export function LoopholeDemo() {
  const ref = useRef<HTMLDivElement>(null)
  const seen = useInView(ref, { once: true, amount: 0.5 })
  return (
    <div ref={ref} className="d-loop" data-on={seen || undefined}>
      <blockquote>
        You can cancel <mark>within 24 hours</mark> of booking, or if you fly <mark>business</mark>.
      </blockquote>
      <p>Economy ticket, booked 30 hours ago. Can the agent cancel it?</p>
      <div className="d-verdicts">
        <span data-bad>Before: yes</span>
        <span>After: no</span>
      </div>
      <dl>
        {METHODS.map((m, i) => (
          <div key={m.name}>
            <dt>{m.name}</dt>
            <dd>
              <i style={{ width: `${(m.n / 20.5) * 100}%`, transitionDelay: `${i * 0.12}s` }} />
              <b>{m.n}</b>
            </dd>
          </div>
        ))}
      </dl>
      <small>Average gaps per attempt on a flight cancellation rule. An early result from two small AI models.</small>
    </div>
  )
}

/* ---------- Argue Back: the example from the product's own page ---------- */

const ANSWER = [
  { t: 'That’s a good question, and there are a few things you might want to consider before heading out.' },
  { t: 'Weather can change quickly, so it is often helpful to think about your plans for the day.' },
  { t: 'If rain is forecast, take an umbrella.', keep: true },
  { t: 'Of course, everyone’s preferences are different, and some people don’t mind getting a little wet.' },
  { t: 'If the forecast is clear, leave it at home.', keep: true },
  { t: 'Ultimately, the best choice depends on what feels right for you and your situation.' },
]
const words = (all: boolean) =>
  ANSWER.filter((a) => all || a.keep)
    .map((a) => a.t.split(' ').length)
    .reduce((a, b) => a + b)

export function ArgueDemo() {
  const ref = useRef<HTMLDivElement>(null)
  const seen = useInView(ref, { once: true, amount: 0.7 })
  const [cut, setCut] = useState(false)
  useEffect(() => {
    if (!seen) return
    const t = setTimeout(() => setCut(true), 1500)
    return () => clearTimeout(t)
  }, [seen])
  return (
    <div ref={ref} className="d-argue" data-cut={cut || undefined}>
      <p className="d-ask">Should I take an umbrella today?</p>
      <div className="d-answer">
        {ANSWER.map((a) => (
          <p key={a.t} data-keep={a.keep || undefined}>
            <span>{a.t}</span>
          </p>
        ))}
      </div>
      <div className="d-foot">
        <button type="button" className="h-btn h-btn-ink" onClick={() => setCut((c) => !c)}>
          {cut ? 'Show the full answer' : 'Argue back'}
        </button>
        <span>{words(!cut)} words</span>
      </div>
    </div>
  )
}

/* ---------- Cooperation Arena: the repo's default rules, played live in the browser ---------- */

type Move = 0 | 1 // cooperate, cheat
const KINDS: { name: string; color: string; play(mine: Move[], theirs: Move[]): Move }[] = [
  { name: 'TitForTat', color: '#16131c', play: (_, t) => t[t.length - 1] ?? 0 },
  { name: 'Grudger', color: '#5d5470', play: (_, t) => (t.includes(1) ? 1 : 0) },
  { name: 'AlwaysCooperate', color: '#fff5e2', play: () => 0 },
  { name: 'Random', color: '#8a9a3f', play: () => (Math.random() < 0.5 ? 0 : 1) },
  { name: 'AlwaysCheat', color: '#e8321a', play: () => 1 },
]
const PAY = [
  [3, 0],
  [5, 1],
]
const GENS = 30

function evolve() {
  let pop = KINDS.flatMap((_, k) => Array<number>(5).fill(k))
  const count = () => KINDS.map((_, k) => pop.filter((p) => p === k).length)
  const log = [count()]
  for (let g = 0; g < GENS; g++) {
    const score = pop.map(() => 0)
    for (let i = 0; i < pop.length; i++)
      for (let j = i + 1; j < pop.length; j++) {
        const a: Move[] = []
        const b: Move[] = []
        for (let r = 0; r < 10; r++) {
          const x = KINDS[pop[i]].play(a, b)
          const y = KINDS[pop[j]].play(b, a)
          a.push(x)
          b.push(y)
          score[i] += PAY[x][y]
          score[j] += PAY[y][x]
        }
      }
    const order = pop.map((kind, i) => ({ kind, s: score[i] + Math.random() * 0.01 })).sort((a, b) => b.s - a.s)
    pop = [...order.slice(0, 20), ...order.slice(0, 5)].map((o) => o.kind)
    log.push(count())
  }
  return log
}

export function ArenaDemo() {
  const ref = useRef<HTMLDivElement>(null)
  const seen = useInView(ref, { amount: 0.4 })
  const still = useReducedMotion()
  const [log, setLog] = useState<number[][] | null>(null)
  const [gen, setGen] = useState(0)

  useEffect(() => setLog(evolve()), [])
  useEffect(() => {
    if (!seen || !log) return
    if (still) {
      setGen(GENS)
      return
    }
    if (gen >= GENS) return
    const t = setTimeout(() => setGen(gen + 1), 130)
    return () => clearTimeout(t)
  }, [seen, log, gen, still])

  const shown = log?.slice(0, gen + 1) ?? []
  const now = shown[shown.length - 1] ?? KINDS.map(() => 5)
  return (
    <div ref={ref} className="d-arena">
      <svg viewBox="0 0 300 125" preserveAspectRatio="none" role="img" aria-label="Population of each strategy over 30 generations">
        {KINDS.map((k, i) => {
          if (shown.length < 2) return null
          const below = (row: number[]) => row.slice(0, i).reduce((a, b) => a + b, 0)
          const line = shown.map((row, x) => `${x * 10},${125 - below(row) * 5}`)
          const top = shown.map((row, x) => `${x * 10},${125 - (below(row) + row[i]) * 5}`).reverse()
          return <polygon key={k.name} points={[...line, ...top].join(' ')} fill={k.color} />
        })}
      </svg>
      <ul>
        {KINDS.map((k, i) => (
          <li key={k.name} data-out={now[i] === 0 || undefined}>
            <i style={{ background: k.color }} />
            {k.name} <b>{now[i]}</b>
          </li>
        ))}
      </ul>
      <div className="d-foot">
        <button
          type="button"
          className="h-btn h-btn-ink"
          onClick={() => {
            setLog(evolve())
            setGen(0)
          }}
        >
          Run it again
        </button>
        <span>Generation {gen}</span>
      </div>
    </div>
  )
}

/* ---------- 1NE Level Up: 27 categories on a five point scale ---------- */

const SAMPLE = [4, 2, 5, 3, 1, 4, 3, 5, 2, 4, 3, 2, 5, 4, 1, 3, 4, 2, 5, 3, 4, 2, 3, 5, 1, 4, 3]

export function LevelDemo() {
  const ref = useRef<HTMLDivElement>(null)
  const seen = useInView(ref, { once: true, amount: 0.4 })
  return (
    <div ref={ref} className="d-level" data-on={seen || undefined}>
      <svg viewBox="-110 -110 220 220" role="img" aria-label="Sample report: 27 categories scored from 1 to 5">
        {SAMPLE.map((v, i) => (
          <g key={i} transform={`rotate(${(i / 27) * 360})`}>
            {[1, 2, 3, 4, 5].map((k) => (
              <rect
                key={k}
                x="-4.6"
                y={-28 - k * 15}
                width="9.2"
                height="11"
                rx="2.5"
                fill={k <= v ? (v === 5 ? '#e8321a' : '#16131c') : '#16131c22'}
                style={{ transitionDelay: `${i * 22 + k * 40}ms` }}
              />
            ))}
          </g>
        ))}
        <text textAnchor="middle" y="9" fontSize="30" fontWeight="600" fill="#16131c">
          27
        </text>
      </svg>
      <small>Sample answers, 27 categories scored 1 to 5</small>
    </div>
  )
}

/* ---------- Self-Healing NCA: the repo's target flower, with a hand-written rule standing in for the untrained model ---------- */

const N = 40
type Ink = [number, number, number]

/** The same flower as `src/utils.py` draws: a stem, a leaf, five petals and a middle. */
function flower() {
  const px: (Ink | null)[] = Array(N * N).fill(null)
  const disc = (cx: number, cy: number, rx: number, ry: number, ink: Ink, a = 0) => {
    for (let i = 0; i < N * N; i++) {
      const x = (((i % N) + 0.5) / N) * 2 - 1 - cx
      const y = ((Math.floor(i / N) + 0.5) / N) * 2 - 1 - cy
      const u = Math.cos(a) * x + Math.sin(a) * y
      const v = Math.cos(a) * y - Math.sin(a) * x
      if ((u / rx) ** 2 + (v / ry) ** 2 <= 1) px[i] = ink
    }
  }
  disc(0, 0.45, 0.07, 0.45, [36, 128, 62])
  disc(0.27, 0.55, 0.28, 0.12, [36, 128, 62], -0.6)
  for (let k = 0; k < 5; k++) {
    const a = -Math.PI / 2 + (k * 2 * Math.PI) / 5
    disc(0.32 * Math.cos(a), -0.25 + 0.32 * Math.sin(a), 0.3, 0.19, [226, 62, 132], a)
  }
  disc(0, -0.25, 0.2, 0.2, [255, 204, 38])
  return px
}
const SEED = N * 24 + N / 2

export function HealDemo() {
  const canvas = useRef<HTMLCanvasElement>(null)
  const seen = useInView(canvas, { amount: 0.4 })
  const still = useReducedMotion()
  const grid = useRef<{ goal: (Ink | null)[]; on: boolean[] } | null>(null)
  const [hurt, setHurt] = useState(0)

  const paint = () => {
    const c = canvas.current?.getContext('2d')
    if (!c || !grid.current) return
    const { goal, on } = grid.current
    c.clearRect(0, 0, N, N)
    goal.forEach((ink, i) => {
      if (!ink || !on[i]) return
      c.fillStyle = `rgb(${ink.join(' ')})`
      c.fillRect(i % N, Math.floor(i / N), 1, 1)
    })
  }

  // a gap fills in when a neighbour is alive and its turn comes up, until nothing is missing
  useEffect(() => {
    if (!seen) return
    grid.current ??= { goal: flower(), on: Array(N * N).fill(false) }
    const { goal, on } = grid.current
    if (!on.some(Boolean)) on[SEED] = true
    const t = setInterval(() => {
      const was = on.slice()
      let missing = false
      goal.forEach((ink, i) => {
        if (!ink || was[i]) return
        missing = true
        const near = [i - 1, i + 1, i - N, i + N, i - N - 1, i - N + 1, i + N - 1, i + N + 1].some((j) => was[j])
        if (still || (near && Math.random() < 0.3)) on[i] = true
      })
      paint()
      if (!missing) clearInterval(t)
    }, still ? 700 : 70)
    paint()
    return () => clearInterval(t)
  }, [seen, still, hurt])

  const erase = (x: number, y: number, r: number) => {
    if (!grid.current) return
    const { on } = grid.current
    for (let i = 0; i < N * N; i++) if (Math.hypot((i % N) + 0.5 - x, Math.floor(i / N) + 0.5 - y) < r) on[i] = false
    paint()
    setHurt((n) => n + 1)
  }
  const rub = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const b = e.currentTarget.getBoundingClientRect()
    erase(((e.clientX - b.left) / b.width) * N, ((e.clientY - b.top) / b.height) * N, 4)
  }

  return (
    <div className="d-heal">
      <canvas ref={canvas} width={N} height={N} role="img" aria-label="A pixel flower that grows back when part of it is erased" onPointerDown={rub} onPointerMove={(e) => (e.buttons || e.pointerType === 'mouse') && rub(e)} />
      <div className="d-foot">
        <button type="button" className="h-btn h-btn-ink" onClick={() => erase(N * (0.3 + Math.random() * 0.4), N * (0.2 + Math.random() * 0.4), 10)}>
          Damage it
        </button>
        <span>Or rub it out yourself</span>
      </div>
      <small>This shows the idea with a simple hand-written rule. It is not the AI model, which has not been trained yet.</small>
    </div>
  )
}

/* ---------- Grokking Efficiency: accuracy from the repo's results/baseline_seed0.csv, at step 1 and then every 20 ---------- */

const SEEN = [0.9, 2.5, 1.7, 6.3, 8.9, 13.7, 22.4, 34.8, 48.8, 63, 76.3, 88, 96.2, 99.6, 100, 100, 100, 100, 100, 100, 100, 100, 100, 100, 100, 100]
const UNSEEN = [0.9, 0.2, 0.4, 0, 0, 0, 0, 0, 0, 0.1, 0.1, 0.2, 0.3, 0.3, 0.4, 0.4, 0.5, 0.6, 0.8, 0.9, 1, 1, 1, 1, 1.1, 1.2]
const curve = (l: number[]) => l.map((v, i) => `${i ? 'L' : 'M'}${i * 12} ${(104 - v).toFixed(1)}`).join('')

export function GrokDemo() {
  const ref = useRef<HTMLDivElement>(null)
  const seen = useInView(ref, { once: true, amount: 0.5 })
  return (
    <div ref={ref} className="d-grok" data-on={seen || undefined}>
      <dl>
        <div>
          <dt>Sums it practised</dt>
          <dd>100%</dd>
        </div>
        <div>
          <dt>Sums it never saw</dt>
          <dd>1%</dd>
        </div>
      </dl>
      <svg viewBox="0 0 300 108" role="img" aria-label="Accuracy over 500 training steps. On practised sums it climbs to 100 percent. On new sums it stays near 1 percent.">
        <path d="M0 4H300M0 54H300M0 104H300" stroke="#16131c33" />
        <path d={curve(SEEN)} className="d-line" pathLength={1} stroke="#16131c" />
        <path d={curve(UNSEEN)} className="d-line" pathLength={1} stroke="#b3201a" />
      </svg>
      <small>Correct answers over 500 training steps, from my first run. Random guessing would also score about 1%.</small>
    </div>
  )
}
