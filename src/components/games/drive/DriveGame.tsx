'use client'

import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react'
import { stops } from '../shared/stops'
import { Bar, Card, Pedals } from '../shared/Shell'
import { Atlas } from './Atlas'
import { FARES } from './city'
import type * as Paper from './map'
import type { DriveScene, View } from './scene'
import { Tunes, type Music } from './Tunes'

const Departures = lazy(() => import('./Departures').then((m) => ({ default: m.Departures })))
const FINISH = 7
const ALL = FARES.length
const color = (id: number) => FARES.find((f) => f.id === id)?.color ?? '#ff6f4a'

export default function DriveGame() {
  const canvas = useRef<HTMLCanvasElement>(null)
  const map = useRef<HTMLCanvasElement>(null)
  /** Draws the big map while it is open. */
  const atlas = useRef<((me: Paper.Me) => void) | null>(null)
  const [town, setTown] = useState<{ paper: typeof Paper; plan: Paper.Plan; font: string } | null>(null)
  const [seen, setSeen] = useState<ReadonlySet<string>>(new Set())
  const [open, setOpen] = useState(false)
  const arrow = useRef<HTMLElement>(null)
  const label = useRef<HTMLElement>(null)
  const turn = useRef<HTMLElement>(null)
  const far = useRef<HTMLElement>(null)
  const speed = useRef<HTMLElement>(null)
  const clock = useRef<HTMLElement>(null)
  const hop = useRef<HTMLButtonElement>(null)
  const rail = useRef<HTMLButtonElement>(null)
  const shade = useRef<HTMLDivElement>(null)
  const [from, setFrom] = useState('')
  const game = useRef<DriveScene | null>(null)
  const viewRef = useRef<View | null>(null)
  const [view, setView] = useState<View>({ phase: 'intro', done: [], fare: null, card: null, task: '' })
  const [line, setLine] = useState({ text: '', n: 0 })
  const [end, setEnd] = useState(false)
  const [muted, setMuted] = useState(false)
  const [tunes, setTunes] = useState(false)
  const music = useRef<Music>(null)
  const playing = useRef(false)
  const say = (text: string) => setLine((l) => ({ text, n: l.n + 1 }))
  const sing = (on: boolean) => {
    playing.current = on
    setTunes(on)
    if (on) music.current?.play()
    else music.current?.pause()
  }
  const [state, setState] = useState<'loading' | 'ready' | 'broken'>('loading')
  /** The player has asked to start, and how much of the city is up. */
  const [keen, setKeen] = useState(false)
  const up = useRef<HTMLSpanElement>(null)

  useEffect(() => {
    let dead = false
    let base: HTMLCanvasElement | null = null
    let found = 0
    const put = (el: HTMLElement | null, text: string) => {
      if (el && el.textContent !== text) el.textContent = text
    }
    Promise.all([import('./scene'), import('./map'), import('../shared/look').then((m) => m.Look.load(true))])
      .then(async ([{ DriveScene }, paper, look]) => {
        // let the page show itself before the heavy part
        await new Promise((r) => setTimeout(r, 60))
        if (dead || !canvas.current) return look.dispose()
        const font = getComputedStyle(document.body).getPropertyValue('--font-funnel') || 'sans-serif'
        game.current = new DriveScene(
          canvas.current,
          look,
          font,
          {
            view: (v) => {
              viewRef.current = v
              setView(v)
            },
            say: (text) => setLine((l) => ({ text, n: l.n + 1 })),
            music: (what) => {
              if (what === 'next') return music.current?.next()
              sing(!playing.current)
            },
            map: () => {
              setFrom('')
              setOpen((o) => !o)
            },
            dark: (on) => shade.current?.toggleAttribute('data-on', on),
            trains: (at) => {
              setOpen(false)
              setFrom((f) => (f ? '' : at))
            },
            growing: (share) => put(up.current, `Building the city ${Math.round(share * 100)}%`),
            built: (plan) => {
              base = paper.paint(paper.SCALE, plan)
              setTown({ paper, plan, font })
            },
            frame: (f) => {
              if (arrow.current) {
                arrow.current.toggleAttribute('data-off', f.angle === null)
                arrow.current.style.transform = `rotate(${f.angle ?? 0}rad)`
              }
              put(label.current, f.target)
              put(turn.current, f.turn)
              put(far.current, f.angle === null ? '' : `${f.far} m`)
              put(speed.current, String(f.speed))
              put(clock.current, f.clock)
              if (hop.current) {
                put(hop.current, f.step)
                hop.current.hidden = !f.step
              }
              if (rail.current) {
                rail.current.hidden = !f.station
                put(rail.current, f.station === 'mumbai' ? 'Fly to Navi Mumbai' : f.station === 'navi' ? 'Fly to Mumbai' : 'Take a train')
              }
              if (map.current && base) paper.corner(map.current, base, f, f.seen, viewRef.current)
              atlas.current?.(f)
              if (f.seen.size !== found) {
                found = f.seen.size
                setSeen(new Set(f.seen))
              }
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

  useEffect(() => {
    if (!line.text) return
    const t = setTimeout(() => setLine((l) => ({ ...l, text: '' })), 3500 + line.text.length * 45)
    return () => clearTimeout(t)
  }, [line])

  const shut = useCallback(() => setOpen(false), [])
  const stay = useCallback(() => setFrom(''), [])
  const { phase, done } = view
  const left = FARES.filter((f) => !done.includes(f.id))
  const card = phase === 'card' ? stops[end ? FINISH : view.card!] : null
  const go = () => {
    if (!end && !left.length) return setEnd(true)
    setEnd(false)
    game.current?.resume()
  }

  return (
    <div className="play">
      <canvas ref={canvas} aria-label="Mumbai from Colaba to Bhayandar and Thane, seen from behind a black and yellow taxi" />
      <div ref={shade} className="c-shade" aria-hidden />

      {phase === 'intro' && (
        <div className="p-intro">
          <Bar here="/journey/drive" />
          <div>
            <h1>Eight fares before dark</h1>
            <p>
              Drive a black and yellow taxi around Mumbai. Seven passengers are my projects and code, and each wants a different
              kind of ride. The eighth has a train to catch.
            </p>
            {state === 'broken' ? (
              <p>This browser can’t run 3D graphics. Fool the AI works without it.</p>
            ) : (
              <button type="button" className="p-btn" disabled={state === 'loading' || keen} onClick={() => {
                  setKeen(true)
                  game.current?.start()
                  sing(true)
                }}
              >
                {state === 'loading' ? 'Opening the roads' : keen ? <span ref={up}>Building the city</span> : 'Start the meter'}
              </button>
            )}
            <p>Follow the yellow arrows on the road. They always lead to the next stop.</p>
            <small className="c-touch">Drive with the buttons at the bottom. Tap the small map to see all of Mumbai.</small>
            <small className="c-keys">WASD or arrows to drive, Space to drift, F to get out and walk, T for a train or a flight, H to honk, P for the map, M for music, N for the next song, R if you get stuck.</small>
          </div>
        </div>
      )}

      {phase === 'drive' && (
        <>
          <Bar here="/journey/drive" quiet />
          <div className="c-goal">
            <i ref={arrow} aria-hidden>
              <svg viewBox="0 0 24 24" width="30" height="30">
                <path d="M3 4l19 8-19 8 5-8z" fill="currentColor" />
              </svg>
            </i>
            <p>
              <b>{view.task || (left.length ? `Pick up passenger ${done.length + 1} of ${ALL}` : 'All eight done')}</b>
              <span>
                <span ref={label} /> <span ref={far} /> <strong ref={turn} />
                <em ref={clock} />
              </span>
            </p>
          </div>
          <div className="c-side">
            <button
              type="button"
              aria-pressed={tunes}
              aria-label="Music"
              onClick={() => sing(!tunes)}
            >
              ♪<span className="c-station"> {tunes ? 'Music on' : 'Music off'}</span>
            </button>
            {tunes && (
              <button type="button" className="c-station" aria-label="Next song" onClick={() => music.current?.next()}>
                ››
              </button>
            )}
            {view.fare ? (
              <button type="button" onClick={() => game.current?.read(view.fare!)}>
                Skip the ride
              </button>
            ) : (
              left.length > 0 && (
                <button
                  type="button"
                  onClick={() => game.current?.goTo()}
                >
                  Take me there
                </button>
              )
            )}
            <button
              type="button"
              aria-pressed={muted}
              onClick={() => {
                game.current?.mute(!muted)
                setMuted(!muted)
              }}
            >
              {muted ? 'Sound off' : 'Sound on'}
            </button>
          </div>
          <canvas ref={map} className="c-map" width={360} height={360} aria-hidden onClick={() => setOpen(true)} />
          {open && town && (
            <Atlas
              {...town}
              view={view}
              seen={seen}
              draw={atlas}
              close={shut}
              visit={(name) => {
                shut()
                game.current?.visit(name)
              }}
              ride={(id) => {
                shut()
                game.current?.goTo(id)
              }}
            />
          )}
          {from && (
            <Suspense>
              <Departures
                from={from}
                close={stay}
                go={(to) => {
                  stay()
                  game.current?.catchTrain(to)
                }}
              />
            </Suspense>
          )}
          <button ref={rail} type="button" className="c-foot c-rail" hidden onClick={() => game.current?.askTrains()}>
            Take a train
          </button>
          <button ref={hop} type="button" className="c-foot" hidden onClick={() => game.current?.getOutOrIn()} />
          <p className="c-speed">
            <b ref={speed}>0</b> km/h
          </p>
          <Pedals wheel={() => game.current?.wheel} />
        </>
      )}

      <Tunes
        ref={music}
        muted={muted}
        onSong={(title) => say(`♪ ${title}`)}
        onFail={() => {
          sing(false)
          say('The music couldn’t start. Your browser may be blocking YouTube.')
        }}
      />

      {phase !== 'intro' && (
        <div className="c-fares" role="group" aria-label={`${done.length} of ${ALL} fares done`}>
          <span>{done.length} of {ALL}</span>
          {FARES.map((f) => (
            <button
              key={f.id}
              type="button"
              title={stops[f.id].name}
              aria-label={done.includes(f.id) ? `Read about ${stops[f.id].name} again` : `Drive to ${stops[f.id].name}`}
              style={done.includes(f.id) ? { background: f.color } : undefined}
              onClick={() => {
                setEnd(false)
                if (done.includes(f.id)) game.current?.read(f.id)
                else {
                  if (phase === 'card') game.current?.resume()
                  game.current?.goTo(f.id)
                }
              }}
            />
          ))}
        </div>
      )}

      <p className="c-says" role="status" key={line.n} data-on={(phase === 'drive' && line.text) || undefined}>
        {line.text}
      </p>

      {card && (
        <Card key={card.name} color={end ? '#ff6f4a' : color(view.card!)} over={end ? 'Eight out of eight' : 'Fare paid'} title={end ? 'Last stop' : card.title}>
          <p>
            {end
              ? 'That’s what I’ve built, and what I’m working on now. I graduate in 2029, and I’m looking for research-focused ML internships.'
              : card.body}
          </p>
          <div className="p-links">
            {card.links?.map((l) => (
              <a key={l.href} href={l.href} className="p-btn-link" target="_blank" rel="noopener noreferrer">
                {l.label}
              </a>
            ))}
          </div>
          <div className="p-links">
            <button type="button" className="p-btn" autoFocus onClick={go}>
              {end ? 'Keep driving' : left.length ? `Next fare, ${left.length} left` : 'Finish the shift'}
            </button>
          </div>
        </Card>
      )}
    </div>
  )
}
