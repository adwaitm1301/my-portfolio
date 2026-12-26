'use client'

import { useEffect, useRef, useState } from 'react'
import { Bar, Card, Pedals } from '../shared/Shell'
import { Brain, HID, IN, type Score } from './brain'
import { PLACES, type Place } from './circuits'
import type { Finish, Phase, TrainScene } from './scene'

const PACE = [1, 8, 32]
const sec = (n: number) => `${n.toFixed(1)}s`

export default function TrainGame() {
  const canvas = useRef<HTMLCanvasElement>(null)
  const net = useRef<HTMLCanvasElement>(null)
  const time = useRef<HTMLElement>(null)
  const gap = useRef<HTMLElement>(null)
  const alive = useRef<HTMLElement>(null)
  const game = useRef<TrainScene | null>(null)
  const [phase, setPhase] = useState<Phase>('intro')
  const [log, setLog] = useState<Score[]>([])
  const [pace, setPace] = useState(1)
  const [count, setCount] = useState(3)
  const [end, setEnd] = useState<Finish | null>(null)
  const [where, setWhere] = useState<Place | 'made'>('monaco')
  const [quiet, setQuiet] = useState(false)
  const [state, setState] = useState<'loading' | 'ready' | 'broken'>('loading')

  useEffect(() => {
    let dead = false
    let tick = 0
    Promise.all([import('./scene'), import('../shared/look').then((m) => m.Look.load(true))])
      .then(([{ TrainScene }, look]) => {
        if (dead || !canvas.current) return look.dispose()
        game.current = new TrainScene(
          canvas.current,
          look,
          'monaco',
          {
            phase: setPhase,
            score: setLog,
            count: setCount,
            finish: setEnd,
            frame: (f) => {
              if (time.current) time.current.textContent = f.clock.toFixed(1)
              if (gap.current) gap.current.textContent = `${Math.abs(Math.round(f.gap))} m ${f.gap >= 0 ? 'ahead' : 'behind'}`
              if (alive.current) alive.current.textContent = `${f.running} of 40`
              if (f.brain && net.current && tick++ % 3 === 0) sketch(net.current, f.brain)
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

  const last = log[log.length - 1]
  const best = log.reduce((m, s) => (s.lap && (!m || s.lap < m) ? s.lap : m), 0)
  const setSpeed = (n: number) => {
    setPace(n)
    if (game.current) game.current.speed = n
  }
  const move = (to: Place | 'made') => {
    setEnd(null)
    setWhere(to)
    game.current?.newRoad(to === 'made' ? 1 + Math.floor(Math.random() * 9999) : to)
  }
  const next = PLACES[(PLACES.findIndex((p) => p.id === where) + 1) % PLACES.length]
  const picker = (
    <select aria-label="Circuit" value={where} onChange={(e) => move(e.target.value as Place | 'made')}>
      {PLACES.map((p) => (
        <option key={p.id} value={p.id}>
          {p.name}
        </option>
      ))}
      <option value="made">Made-up road</option>
    </select>
  )

  return (
    <div className="play">
      <canvas ref={canvas} aria-label="Forty small cars learning to drive around a circuit" />

      {phase === 'intro' && (
        <div className="p-intro">
          <Bar here="/journey/train" />
          <div>
            <h1>Train it, then race it</h1>
            <p>
              40 cars, each with its own tiny neural network and no idea what a road is. The best drivers get copied with small
              mistakes. Pick a Grand Prix circuit, let them practise, then see if you can still beat one.
            </p>
            {state === 'broken' ? (
              <p>This browser can’t run 3D graphics. Fool the AI works without it.</p>
            ) : (
              <>
                <div className="t-places" role="group" aria-label="Circuit">
                  {PLACES.map((p) => (
                    <button key={p.id} type="button" aria-pressed={where === p.id} disabled={state === 'loading'} onClick={() => move(p.id)}>
                      {p.name}
                    </button>
                  ))}
                </div>
                <button type="button" className="p-btn" disabled={state === 'loading'} onClick={() => game.current?.start()}>
                  {state === 'loading' ? 'Laying the road' : 'Start training'}
                </button>
              </>
            )}
            <small>Real layouts, scaled down. Track maps by Tomislav Bacinger.</small>
          </div>
        </div>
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
                <dd>{best ? sec(best) : last ? `${Math.round(Math.max(...log.map((s) => s.best)) * 100)}% of a lap` : 'No runs yet'}</dd>
              </div>
            </dl>
            <Chart log={log} />
          </section>
          <section className="p-panel t-net" aria-label="The leader's neural network">
            <canvas ref={net} width={520} height={380} />
          </section>
          <div className="p-dock">
            <div role="group" aria-label="Training speed">
              {PACE.map((n) => (
                <button key={n} type="button" aria-pressed={pace === n} onClick={() => setSpeed(n)}>
                  {n}x
                </button>
              ))}
            </div>
            {picker}
            <button type="button" className="p-hot" disabled={!last} onClick={() => game.current?.race()}>
              {last ? 'Race the best one' : 'First run underway'}
            </button>
          </div>
        </>
      )}

      {(phase === 'race' || phase === 'count') && (
        <>
          <div className="p-panel t-clock" role="group" aria-label="Race">
            <b ref={time}>0.0</b>
            <span ref={gap} />
          </div>
          <div className="c-side t-side">
            <button
              type="button"
              aria-pressed={quiet}
              onClick={() => {
                if (game.current) game.current.sound.muted = !quiet
                setQuiet(!quiet)
              }}
            >
              {quiet ? 'Sound off' : 'Sound on'}
            </button>
            <button type="button" onClick={() => game.current?.back()}>
              Leave race
            </button>
          </div>
          {phase === 'count' && (
            <p className="t-count" key={count} aria-live="assertive">
              {count > 0 ? count : 'Go'}
            </p>
          )}
          <p className="p-hint">You’re blue, it’s red. WASD or arrows to drive, R to get back on the road. One lap.</p>
          <Pedals wheel={() => game.current?.wheel} />
        </>
      )}

      {phase === 'done' && end && (
        <Card
          color={end.bot ? '#ff6f4a' : '#8fd0a8'}
          over={`You against ${end.gen} ${end.gen === 1 ? 'generation' : 'generations'} of practice`}
          title={end.bot ? 'It beat you' : 'You beat it'}
        >
          <dl className="p-facts">
            <div>
              <dt>You</dt>
              <dd>{sec(end.you)}</dd>
            </div>
            <div>
              <dt>The bot</dt>
              <dd>{end.bot ? sec(end.bot) : 'Still driving'}</dd>
            </div>
          </dl>
          <p>
            {end.bot
              ? 'Nobody told it how to drive. It has 90 numbers, seven distances to look at, and a lot of crashes behind it.'
              : 'For now. Give it a few more generations and try again. It gets better and you get tired.'}
          </p>
          <div className="p-links">
            <button type="button" className="p-btn" autoFocus onClick={() => game.current?.back()}>
              Keep training it
            </button>
            <button type="button" className="p-btn p-line" onClick={() => game.current?.race()}>
              Rematch
            </button>
            <button type="button" className="p-btn p-line" onClick={() => move(next.id)}>
              Take it to {next.name}
            </button>
          </div>
          <p className="p-note">
            I’m Adwait, and I build AI systems that learn. <a href="mailto:adwait.m.1301@gmail.com">Email me</a> or{' '}
            <a href="/#work">see my work</a>.
          </p>
        </Card>
      )}
    </div>
  )
}

/** One bar per generation: how far round the best car got. Full bars finished a lap. */
function Chart({ log }: { log: Score[] }) {
  const shown = log.slice(-30)
  return (
    <figure>
      <svg viewBox="0 0 240 60" role="img" aria-label="Best distance in each generation">
        {shown.map((s, i) => (
          <rect key={s.gen} x={i * 8} y={60 - Math.max(2, s.best * 60)} width="6" height={Math.max(2, s.best * 60)} rx="1.5" fill={s.lap ? '#8fd0a8' : '#ff8d49'} />
        ))}
      </svg>
      <figcaption>
        {log.some((s) => s.lap) ? 'Green generations finished the lap' : 'How far the best car got, each generation'}
      </figcaption>
    </figure>
  )
}

const LEFT = ['Far left', 'Left', 'Ahead left', 'Ahead', 'Ahead right', 'Right', 'Far right', 'Speed']

/** The leader's network, live. Orange pushes up, blue pushes down. */
function sketch(cv: HTMLCanvasElement, b: Brain) {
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
    text(LEFT[i], X[0] - 20, y(i, IN), 'right')
  }
  for (let h = 0; h < HID; h++) dot(X[1], y(h, HID), b.mid[h])
  dot(X[2], outY[0], b.act[0])
  dot(X[2], outY[1], b.act[1])
  text(b.act[0] > 0.15 ? 'Right' : b.act[0] < -0.15 ? 'Left' : 'Straight', X[2] + 20, outY[0], 'left')
  text(b.act[1] > 0 ? 'Gas' : 'Brake', X[2] + 20, outY[1], 'left')
}
