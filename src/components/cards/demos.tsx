'use client'

import { useEffect, useRef, useState } from 'react'
import { useInView, useReducedMotion } from 'framer-motion'

/* ---------- Loophole Finder: numbers are the "Cancel" row of the repo's results table ---------- */

const METHODS = [
  { name: 'The model’s own logic', n: 20.5 },
  { name: 'With the usual one-line fix', n: 18.5 },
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
      <small>Average loopholes per translation, flight cancellation rule. An early result on two small local models.</small>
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

/* ---------- AntarYatra: "journey" in four of the languages it supported ---------- */

const JOURNEY = [
  { t: 'यात्रा', lang: 'hi', name: 'Hindi' },
  { t: 'பயணம்', lang: 'ta', name: 'Tamil' },
  { t: 'ప్రయాణం', lang: 'te', name: 'Telugu' },
  { t: 'যাত্রা', lang: 'bn', name: 'Bengali' },
]

export function YatraDemo() {
  return (
    <ul className="d-yatra">
      {JOURNEY.map((j) => (
        <li key={j.lang}>
          <span lang={j.lang}>{j.t}</span>
          <small>{j.name}</small>
        </li>
      ))}
    </ul>
  )
}
