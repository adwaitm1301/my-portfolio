'use client'

import { useEffect, useRef, useState } from 'react'
import { Bar, Card } from '../shared/Shell'
import type { Score } from './brain'
import { PLACES } from './circuits'
import { Chart, sketch } from './Classroom'
import { clock, Hud, type HudHandle } from './Hud'
import type { Mood, Phase, RaceScene, Result, Where } from './scene'
import './race.css'

const PACE = [1, 8, 32]
const LAPS = [1, 3, 5]
const STORE = 'grand-prix'
const KEYS = [
  ['WASD or arrows', 'Drive'],
  ['R', 'Back on the road'],
  ['C', 'Change camera'],
  ['B', 'Look back'],
  ['L', 'Racing line'],
  ['P', 'Pause'],
]
const nth = (n: number) => `${n}${['th', 'st', 'nd', 'rd'][n % 10 < 4 && Math.floor(n / 10) !== 1 ? n % 10 : 0]}`

/** What you have managed so far on each circuit, kept in this browser. */
type Book = Partial<Record<Where, { lap: number; beaten: number }>>
const read = (): Book => {
  try {
    return JSON.parse(localStorage.getItem(STORE) ?? '{}') as Book
  } catch {
    return {}
  }
}

function Keys() {
  return (
    <dl className="r-keys">
      {KEYS.map(([key, what]) => (
        <div key={key}>
          <dt>{key}</dt>
          <dd>{what}</dd>
        </div>
      ))}
    </dl>
  )
}

export default function TrainGame() {
  const canvas = useRef<HTMLCanvasElement>(null)
  const net = useRef<HTMLCanvasElement>(null)
  const alive = useRef<HTMLElement>(null)
  const hud = useRef<HudHandle | null>(null)
  const game = useRef<RaceScene | null>(null)
  const [state, setState] = useState<'loading' | 'ready' | 'broken'>('loading')
  const [phase, setPhase] = useState<Phase>('intro')
  const [where, setWhere] = useState<Where>('monaco')
  const [laps, setLaps] = useState(3)
  const [pace, setPace] = useState(8)
  const [log, setLog] = useState<Score[]>([])
  const [word, setWord] = useState<{ text: string; mood: Mood; id: number } | null>(null)
  const [end, setEnd] = useState<Result | null>(null)
  const [quiet, setQuiet] = useState(false)
  const [held, setHeld] = useState(false)
  const [book, setBook] = useState<Book>({})

  useEffect(() => {
    let dead = false
    let tick = 0
    let id = 0
    setBook(read())
    Promise.all([import('./scene'), import('../shared/look').then((m) => m.Look.load(true))])
      .then(([{ RaceScene }, look]) => {
        if (dead || !canvas.current) return look.dispose()
        game.current = new RaceScene(
          canvas.current,
          look,
          'monaco',
          {
            phase: (p) => {
              setPhase(p)
              setWord(null)
              if (p !== 'done') setEnd(null)
            },
            score: setLog,
            result: setEnd,
            hold: setHeld,
            say: (text, mood) => setWord({ text, mood, id: ++id }),
            frame: (s) => {
              hud.current?.update(s)
              if (s.phase !== 'learn') return
              const { running, brain } = s.pupils
              if (alive.current) alive.current.textContent = `${running} of 40`
              if (brain && net.current && tick++ % 3 === 0) sketch(net.current, brain)
            },
          },
          matchMedia('(prefers-reduced-motion: reduce)').matches,
        )
        setState('ready')
      })
      .catch(() => !dead && setState('broken'))
    return () => {
      dead = true
      game.current?.dispose()
      game.current = null
    }
  }, [])

  // messages clear themselves
  useEffect(() => {
    if (!word) return
    const t = setTimeout(() => setWord(null), 2600)
    return () => clearTimeout(t)
  }, [word])

  // keep the best lap and the best scalp for each circuit
  const mine = end?.rows.find((q) => q.you)
  useEffect(() => {
    if (!end || !mine?.best || where === 'made') return
    const was = read()
    const old = was[where]
    const next = { ...was, [where]: { lap: old ? Math.min(old.lap, mine.best) : mine.best, beaten: Math.max(old?.beaten ?? 0, end.own ? 0 : end.beaten) } }
    setBook(next)
    try {
      localStorage.setItem(STORE, JSON.stringify(next))
    } catch {}
  }, [end, mine?.best, where])

  const last = log[log.length - 1]
  const best = log.reduce((m, s) => (s.lap && (!m || s.lap < m) ? s.lap : m), 0)
  const ready = state === 'ready'
  const name = PLACES.find((p) => p.id === where)?.name ?? 'the made-up road'
  const next = PLACES[(PLACES.findIndex((p) => p.id === where) + 1) % PLACES.length]
  const done = book[where]
  const move = (to: Where) => {
    setWhere(to)
    game.current?.move(to)
  }

  return (
    <div className="play r-play">
      <canvas ref={canvas} aria-label={phase === 'learn' ? 'Forty small cars learning to drive around a circuit' : 'A Grand Prix'} />

      {phase === 'intro' && (
        <div className="p-intro r-intro">
          <Bar here="/journey/train" />
          <div>
            <h1>Race seven ages of one driver</h1>
            <p>
              A tiny neural network learned these circuits by crashing. The seven cars on the grid are its best drivers after 25, 60,
              130 and up to 2,000 generations of practice. The young ones wobble. See how far up the family you get.
            </p>
            {state === 'broken' ? (
              <p>This browser can’t run 3D graphics. Fool the AI works without it.</p>
            ) : (
              <>
                <div className="t-places" role="group" aria-label="Circuit">
                  {[...PLACES, { id: 'made' as const, name: 'Made up' }].map((p) => (
                    <button key={p.id} type="button" aria-pressed={where === p.id} disabled={!ready} onClick={() => move(p.id)}>
                      {p.name}
                    </button>
                  ))}
                </div>
                <div className="r-go">
                  <button type="button" className="p-btn" disabled={!ready} onClick={() => game.current?.start(laps, false)}>
                    {ready ? 'Go to the grid' : 'Building the circuit'}
                  </button>
                  <div className="r-laps" role="group" aria-label="Laps">
                    {LAPS.map((n) => (
                      <button key={n} type="button" aria-pressed={laps === n} onClick={() => setLaps(n)}>
                        {n} {n === 1 ? 'lap' : 'laps'}
                      </button>
                    ))}
                  </div>
                  <button type="button" className="p-btn p-line" disabled={!ready} onClick={() => game.current?.learn()}>
                    Train your own
                  </button>
                </div>
              </>
            )}
            <small>
              {done
                ? `Your best at ${name}: ${clock(done.lap)}${done.beaten ? `, ahead of generation ${done.beaten}` : ''}.`
                : 'Real layouts and hills, scaled down. Track maps by Tomislav Bacinger.'}
            </small>
          </div>
        </div>
      )}

      {(phase === 'race' || (phase === 'done' && !end)) && (
        <Hud
          game={game}
          handle={hud}
          quiet={quiet}
          onQuiet={() => {
            if (game.current) game.current.sound.muted = !quiet
            setQuiet(!quiet)
          }}
        />
      )}
      {phase === 'race' && (
        <>
          <p className="r-say" role="status" key={word?.id} data-mood={word?.mood} hidden={!word}>
            {word?.text}
          </p>
          <Keys />
        </>
      )}
      {phase === 'race' && held && (
        <Card color="#ffd08e" title="Paused" over={`${name}, ${laps} ${laps === 1 ? 'lap' : 'laps'}`}>
          <p>The strip on the road is the quickest line: green is flat out, red means brake. Stay inside the white lines, or you collect warnings.</p>
          <Keys />
          <div className="p-links">
            <button type="button" className="p-btn" autoFocus onClick={() => game.current?.pause(false)}>
              Keep racing
            </button>
            <button type="button" className="p-btn p-line" onClick={() => game.current?.start()}>
              Start again
            </button>
            <button type="button" className="p-btn p-line" onClick={() => game.current?.leave()}>
              Leave the race
            </button>
          </div>
        </Card>
      )}

      {phase === 'learn' && (
        <>
          <Bar here="/journey/train" />
          <section className="p-panel t-stats" aria-label="Training progress">
            <h2>Generation {(last?.gen ?? 0) + 1}</h2>
            <dl>
              <div>
                <dt>Still driving</dt>
                <dd ref={alive} />
              </div>
              <div>
                <dt>{best ? 'Best lap' : 'Best so far'}</dt>
                <dd>{best ? clock(best, 1) : last ? `${Math.round(Math.max(...log.map((s) => s.best)) * 100)}% of a lap` : 'No runs yet'}</dd>
              </div>
            </dl>
            <Chart log={log} />
          </section>
          <section className="p-panel t-net" aria-label="The leader's neural network">
            <canvas ref={net} width={520} height={380} />
          </section>
          <div className="p-dock">
            <button type="button" onClick={() => game.current?.leave()}>
              Race the family
            </button>
            <div role="group" aria-label="Training speed">
              {PACE.map((n) => (
                <button
                  key={n}
                  type="button"
                  aria-pressed={pace === n}
                  onClick={() => {
                    setPace(n)
                    if (game.current) game.current.speed = n
                  }}
                >
                  {n}x
                </button>
              ))}
            </div>
            <select aria-label="Circuit" value={where} onChange={(e) => move(e.target.value as Where)}>
              {PLACES.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
              <option value="made">Made-up road</option>
            </select>
            <button type="button" className="p-hot" disabled={!last} onClick={() => game.current?.start(laps, true)}>
              {last ? 'Race your best seven' : 'First run underway'}
            </button>
          </div>
        </>
      )}

      {phase === 'done' && end && mine && (
        <Card
          color={mine.place === 1 ? '#8fd0a8' : '#ff6f4a'}
          over={`${where === 'made' ? 'Made-up road' : name}, ${end.laps} ${end.laps === 1 ? 'lap' : 'laps'}`}
          title={mine.place === 1 ? 'You won' : `You finished ${nth(mine.place)}`}
        >
          <ol className="r-table">
            {end.rows.map((q) => (
              <li key={q.id} data-you={q.you || undefined}>
                <b>{q.place}</b>
                <i style={{ background: q.tone }} />
                <span>{q.you ? 'You' : q.name}</span>
                <em>{q.penalty ? `${q.penalty}s penalty` : ''}</em>
                <em>{q.best ? clock(q.best) : ''}</em>
                <strong>{!q.time ? 'Out there' : q.place === 1 ? clock(q.time) : q.laps < end.laps ? `${end.laps - q.laps} lap${end.laps - q.laps > 1 ? 's' : ''} down` : `+${q.behind.toFixed(3)}`}</strong>
              </li>
            ))}
          </ol>
          <p>
            {end.own
              ? mine.place === 1
                ? 'Your class still has a lot to learn. Give them more generations and come back.'
                : 'You trained them, and now they are in front of you.'
              : mine.place === 1
                ? 'You beat 2,000 generations of practice. It has no answer to that on this circuit.'
                : end.beaten
                  ? `You beat everything up to generation ${end.beaten}. The next one has crashed a lot more than you have.`
                  : 'Even generation 25 got away. Follow the line on the road, brake where it turns red, and try again.'}
          </p>
          <div className="p-links">
            <button type="button" className="p-btn" autoFocus onClick={() => game.current?.start()}>
              Race again
            </button>
            {end.own ? (
              <button type="button" className="p-btn p-line" onClick={() => game.current?.learn()}>
                Keep training them
              </button>
            ) : (
              <button type="button" className="p-btn p-line" onClick={() => move(next.id)}>
                Next: {next.name}
              </button>
            )}
            <button type="button" className="p-btn p-line" onClick={() => game.current?.leave()}>
              All circuits
            </button>
          </div>
          <p className="p-note">
            I’m Adwait, and I build AI systems that learn. <a href="mailto:adwait.m.1301@gmail.com">Email me</a> or <a href="/#work">see my work</a>.
          </p>
        </Card>
      )}
    </div>
  )
}
