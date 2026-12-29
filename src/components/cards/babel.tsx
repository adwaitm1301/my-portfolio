'use client'

import { useEffect, useRef, useState } from 'react'
import { useInView, useReducedMotion } from 'framer-motion'
import data from '@/data/babel.json'

/* ---------- Emergent Babel: replays recorded runs. src/data/babel.json is cut from the repo's results/*.json ---------- */

const OBJECTS = ['red', 'green', 'blue'].flatMap((c) => ['circle', 'square', 'triangle'].map((s) => ({ c, s, name: `${c} ${s}` })))
const INK: Record<string, string> = { red: '#c4240f', green: '#1b7a3d', blue: '#2456c8' }
const LAST = data.frames.length - 1
const pct = (n: number) => `${Math.round(n * 100)}%`

function Shape({ id }: { id: number }) {
  const o = OBJECTS[id]
  return (
    <svg viewBox="0 0 24 24" fill={INK[o.c]} role="img" aria-label={o.name}>
      {o.s === 'circle' ? <circle cx="12" cy="12" r="10" /> : o.s === 'square' ? <rect x="2.5" y="2.5" width="19" height="19" rx="1.5" /> : <path d="M12 2 23 21H1Z" />}
    </svg>
  )
}

export function BabelDemo() {
  const ref = useRef<HTMLDivElement>(null)
  const seen = useInView(ref, { amount: 0.4 })
  const still = useReducedMotion()
  const [t, setT] = useState(0)
  const [stranger, setStranger] = useState<number | null>(null)
  const next = useRef(0)

  useEffect(() => {
    if (!seen || t >= LAST) return
    const timer = setTimeout(() => setT(still ? LAST : t + 1), 150)
    return () => clearTimeout(timer)
  }, [seen, t, still])

  const done = t >= LAST
  const frame = data.frames[t]
  const words = (done ? data.words : frame.words).split(' ')
  const other = stranger === null ? null : data.strangers[stranger]
  const swap = () => {
    if (stranger !== null) return setStranger(null)
    setT(LAST)
    setStranger(next.current)
    next.current = (next.current + 1) % data.strangers.length
  }

  return (
    <div ref={ref} className="d-babel">
      <p>
        {other
          ? `A stranger hears the same words and understands ${pct(other.acc)}.`
          : done
            ? `Its own partner understands ${pct(data.partner)}.`
            : `Round ${frame.round.toLocaleString('en')}: the partner understands ${pct(frame.acc)}.`}
      </p>
      <ul>
        {words.map((w, i) => (
          <li key={i} data-shared={(!other && words.indexOf(w) !== words.lastIndexOf(w)) || undefined}>
            <Shape id={i} />
            <b>{t === 0 ? '??' : w}</b>
            {other && (
              <span>
                heard as <Shape id={other.guess[i]} />
              </span>
            )}
          </li>
        ))}
      </ul>
      <div className="d-foot">
        <button type="button" className="h-btn h-btn-ink" onClick={swap}>
          {other ? 'Bring the partner back' : 'Swap in a stranger'}
        </button>
        <button
          type="button"
          className="d-again"
          onClick={() => {
            setStranger(null)
            setT(0)
          }}
        >
          Learn again
        </button>
      </div>
      <small>A replay of one recorded pair. Faded words still mean more than one thing. Pure guessing scores 11%.</small>
    </div>
  )
}

/* ---------- The rule-breaking experiments, one chart at a time ---------- */

type RuleId = keyof typeof data.rules
const RULES: { id: RuleId; tab: string; title: string; lines: [string, string]; axis: string; plain?: boolean; note: string }[] = [
  {
    id: 'lazy',
    tab: 'Charge per letter',
    title: 'How well the pair understands each other',
    lines: ['Charge added later', 'Charge from the start'],
    axis: 'rounds',
    note: 'Every letter costs the sender 0.8. From the start, 82 of 100 pairs shrank to a single word. Added at round 5,000, the same charge changed nothing, even though all 100 senders then earned less than silence would have paid.',
  },
  {
    id: 'liar',
    tab: 'Pay the sender to lie',
    title: 'How often the receiver is right',
    lines: ['Honest rounds', 'Lying rounds'],
    axis: 'rounds',
    note: 'On a quarter of rounds the sender is paid when the receiver is wrong, and only the sender knows which. In all 100 runs it learned to lie on those rounds and tell the truth on the rest.',
  },
  {
    id: 'eve',
    tab: 'Add an eavesdropper',
    title: 'Who understands the messages',
    lines: ['The pair', 'The eavesdropper'],
    axis: 'rounds',
    note: 'The sender loses pay when the eavesdropper is right. That only works because the pair also shares a secret key. Without one, the eavesdropper learns everything the partner does.',
  },
  {
    id: 'taboo',
    tab: 'Ban a letter',
    title: 'How well the pair understands each other',
    lines: ['5 letters, 1 banned', '4 letters, 1 banned'],
    axis: 'rounds',
    note: 'The most used letter is banned at round 5,000. With spare words left, 88 of 100 pairs healed. With exactly nine words for nine objects, only 20 did.',
  },
  {
    id: 'family',
    tab: 'Raise children',
    title: 'How regular the words are, where 1 is perfect',
    lines: ['10 lessons from the parents', 'No lessons'],
    axis: 'generations',
    plain: true,
    note: 'New bots see a few of their parents’ messages, then practise. With 10 lessons each, 89 of 100 families ended with a perfectly regular language, up from 42. This only happened for bots built to see colour and shape separately.',
  },
]
const [W, H] = [600, 260]
const INKS = ['#16131c', '#a3160f']

export function BabelRules() {
  const [at, setAt] = useState(0)
  const rule = RULES[at]
  const lines = data.rules[rule.id]
  const say = (n: number) => (rule.plain ? n.toFixed(2) : `${(n * 100).toFixed(1)}%`)
  const path = (y: number[]) => y.map((v, i) => `${i ? 'L' : 'M'}${((i / (y.length - 1)) * W).toFixed(1)} ${(H - v * H).toFixed(1)}`).join('')
  return (
    <div className="d-rules">
      <div className="d-tabs" role="group" aria-label="Choose a rule to break">
        {RULES.map((r, i) => (
          <button key={r.id} type="button" aria-pressed={i === at} onClick={() => setAt(i)}>
            {r.tab}
          </button>
        ))}
      </div>
      <div aria-live="polite">
        <h3>{rule.title}</h3>
        <dl>
          {rule.lines.map((name, i) => (
            <div key={name}>
              <dt>
                <i style={{ background: INKS[i] }} />
                {name}
              </dt>
              <dd style={{ color: INKS[i] }}>{say(lines[i].final)}</dd>
            </div>
          ))}
        </dl>
        <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${rule.lines[0]} ends at ${say(lines[0].final)}, ${rule.lines[1]} at ${say(lines[1].final)}.`}>
          <path d={`M0 0H${W}M0 ${H / 2}H${W}M0 ${H}H${W}`} stroke="#16131c33" />
          {!rule.plain && <path d={`M0 ${H - H / 9}H${W}`} stroke="#16131c" strokeDasharray="3 6" />}
          {lines.map((l, i) => (
            <path key={`${rule.id}${i}`} d={path(l.y)} className="d-line" pathLength={1} stroke={INKS[i]} />
          ))}
        </svg>
        <div className="d-foot">
          <span>0</span>
          <span>
            {lines[0].end.toLocaleString('en')} {rule.axis}
          </span>
        </div>
        <p>{rule.note}</p>
        <small>
          Average of 100 separate runs. The chart goes from 0 to {rule.plain ? '1' : '100%, and the dashed line is guessing'}.
        </small>
      </div>
    </div>
  )
}
