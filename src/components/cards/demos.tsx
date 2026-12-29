'use client'

import { useEffect, useRef, useState } from 'react'
import { useInView, useReducedMotion } from 'framer-motion'
import { Cells, SIZE } from './cells'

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

/* ---------- Catch the Faker: letters picked by Llama-3-8B when told to do badly, percent of 1999 answers.
   Counted from the data released with arXiv:2604.26206 (Cacioli, CC-BY 4.0), not from my own runs ---------- */

const PICKED = [0.9, 3.9, 6.1, 2.7, 51.2, 17.2, 12.1, 1.5, 2.6, 1.9]

export function FakerDemo() {
  const ref = useRef<HTMLDivElement>(null)
  const seen = useInView(ref, { once: true, amount: 0.5 })
  const said = PICKED.map((n, i) => `${'ABCDEFGHIJ'[i]} ${Math.round(n)}%`).join(', ')
  return (
    <div ref={ref} className="d-fake" data-on={seen || undefined}>
      <p>Told to fail the test, this AI answered E half the time.</p>
      <div className="d-bars" role="img" aria-label={`How often it chose each answer: ${said}. An even spread would be 10% each.`}>
        {PICKED.map((n, i) => (
          <span key={i} data-top={n > 20 || undefined}>
            <b>{Math.round(n)}%</b>
            <i style={{ height: `${n * 2.6}px`, transitionDelay: `${i * 0.04}s` }} />
            {'ABCDEFGHIJ'[i]}
          </span>
        ))}
      </div>
      <small>Llama 3 (8B) on 1,999 ten-option questions. An even spread would be 10% each. Data released with the paper (Cacioli, 2026), not from my own runs.</small>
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

/* ---------- Self-Healing NCA: the trained model itself, growing and repairing its flower live ---------- */

/** The part of the grid that is shown, and how long the cells keep going after the last touch. */
const [FROM, SHOWN] = [10, 52]
const AWAKE = 420

export function HealDemo() {
  const canvas = useRef<HTMLCanvasElement>(null)
  const seen = useInView(canvas, { amount: 0.4 })
  const still = useReducedMotion()
  const cells = useRef<Cells | null>(null)
  const left = useRef(AWAKE)
  const [state, setState] = useState<'wait' | 'ready' | 'broken'>('wait')

  useEffect(() => {
    if (!seen || cells.current) return
    let gone = false
    fetch('/models/flower-heal.bin')
      .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(r.status)))
      .then((b) => {
        if (gone) return
        cells.current = new Cells(new Float32Array(b))
        setState('ready')
      })
      .catch(() => !gone && setState('broken'))
    return () => {
      gone = true
    }
  }, [seen])

  useEffect(() => {
    if (!seen || state !== 'ready') return
    const ctx = canvas.current?.getContext('2d')
    const c = cells.current!
    if (!ctx) return
    const img = ctx.createImageData(SIZE, SIZE)
    const t = setInterval(() => {
      if (left.current <= 0) return
      // without motion, a burst of steps at a time instead of growth to watch
      for (let k = still ? 20 : 1; k > 0; k--) c.step()
      left.current -= still ? 20 : 1
      c.paint(img.data)
      ctx.putImageData(img, -FROM, -FROM)
    }, still ? 1200 : 45)
    return () => clearInterval(t)
  }, [seen, still, state])

  const erase = (x: number, y: number, r: number) => {
    cells.current?.erase(x, y, r)
    left.current = AWAKE
  }
  const rub = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const b = e.currentTarget.getBoundingClientRect()
    erase(FROM + ((e.clientX - b.left) / b.width) * SHOWN, FROM + ((e.clientY - b.top) / b.height) * SHOWN, 4)
  }

  return (
    <div className="d-heal">
      <canvas ref={canvas} width={SHOWN} height={SHOWN} role="img" aria-label="A pixel flower, grown from one pixel by a small AI model. Erase part of it and the model tries to repair it." onPointerDown={rub} onPointerMove={(e) => e.buttons && rub(e)} />
      <div className="d-foot">
        <button type="button" className="h-btn h-btn-ink" disabled={state !== 'ready'} onClick={() => erase(SIZE * (0.34 + Math.random() * 0.32), SIZE * (0.26 + Math.random() * 0.42), 8)}>
          Damage it
        </button>
        <button type="button" className="d-again" disabled={state !== 'ready'} onClick={() => {
            cells.current?.seed()
            left.current = AWAKE
          }}
        >
          Regrow from one pixel
        </button>
      </div>
      <small>
        {state === 'broken'
          ? 'The model could not be loaded. Reload the page to try again.'
          : 'This is my trained model, running in your browser. It practised on damage, so it repairs holes well. Erase half the flower and it may not fully recover.'}
      </small>
    </div>
  )
}

/* ---------- Grokking Efficiency: accuracy on unseen sums, from the repo's results/runs/long_*_f32_*.csv.
   The mean of three seeds, at the start and then every 500 epochs, each over the 200 epochs around it ---------- */

const PLAIN = [0.9, 1.7, 3.8, 6.1, 8.8, 11.1, 12, 12.1, 12.2, 13, 13.7, 13.9, 13.7, 14.2, 14.7, 14.8, 14.6, 15.1, 15.6, 15.8, 15.9, 16, 16.5, 16.8, 17, 16.7, 17, 17.9, 18.2, 17.9, 17.4, 18.1, 18.7, 18.8, 18.5, 18.3, 19.1, 19.4, 19.5, 19.6, 17.7]
const ORTHO = [0.9, 1.7, 3.8, 6.1, 8.8, 11.1, 12, 12.1, 12.2, 13, 13.7, 13.9, 13.7, 14.2, 14.7, 14.8, 14.6, 15.1, 15.6, 15.8, 15.9, 16, 16.5, 16.8, 16.9, 17, 17.3, 18, 18.3, 18.8, 18.2, 19.4, 19.9, 20, 20.4, 22, 22.6, 22.6, 23.4, 23.4, 26.8]
const curve = (l: number[]) => l.map((v, i) => `${i ? 'L' : 'M'}${i * 7.5} ${(104 - (v * 100) / 30).toFixed(1)}`).join('')

export function GrokDemo() {
  const ref = useRef<HTMLDivElement>(null)
  const seen = useInView(ref, { once: true, amount: 0.5 })
  return (
    <div ref={ref} className="d-grok" data-on={seen || undefined}>
      <dl>
        <div>
          <dt>Standard training</dt>
          <dd>19%</dd>
        </div>
        <div>
          <dt>With Orthograd</dt>
          <dd>27%</dd>
        </div>
      </dl>
      <svg viewBox="0 0 300 108" role="img" aria-label="Accuracy on unseen sums over 20,000 epochs. Both runs climb slowly to about 17 percent. After Orthograd is switched on, that run ends at 27 percent and the standard one at 19 percent.">
        <path d="M0 4H300M0 54H300M0 104H300" stroke="#16131c33" />
        <path d={curve(PLAIN)} className="d-line" pathLength={1} stroke="#16131c" />
        <path d={curve(ORTHO)} className="d-line" pathLength={1} stroke="#b3201a" />
      </svg>
      <small>Accuracy on sums it never saw, over 20,000 epochs, averaged over three runs. Orthograd was switched on after about 12,000 to 14,000. The chart stops at 30%.</small>
    </div>
  )
}
