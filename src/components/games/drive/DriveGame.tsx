'use client'

import { useEffect, useRef, useState } from 'react'
import { stops } from '../shared/stops'
import { Bar, Card, Pedals } from '../shared/Shell'
import { AREAS } from './north'
import { AVENUES, coast, DRIVE, EAST, FARES, LINK, NORTH, SOUTH, STREETS, marine, STATION_YARD, LANDMARKS } from './city'
import type { DriveScene, View } from './scene'
import { Tunes, type Music } from './Tunes'

const FINISH = 7
const ALL = FARES.length
const color = (id: number) => FARES.find((f) => f.id === id)?.color ?? '#ff6f4a'

export default function DriveGame() {
  const canvas = useRef<HTMLCanvasElement>(null)
  const map = useRef<HTMLCanvasElement>(null)
  const atlas = useRef<HTMLCanvasElement>(null)
  const [open, setOpen] = useState(false)
  const arrow = useRef<HTMLElement>(null)
  const label = useRef<HTMLElement>(null)
  const far = useRef<HTMLElement>(null)
  const speed = useRef<HTMLElement>(null)
  const clock = useRef<HTMLElement>(null)
  const time = useRef<HTMLSpanElement>(null)
  const hop = useRef<HTMLButtonElement>(null)
  const game = useRef<DriveScene | null>(null)
  const viewRef = useRef<View | null>(null)
  const [view, setView] = useState<View>({ phase: 'intro', done: [], fare: null, card: null, task: '' })
  const [line, setLine] = useState({ text: '', n: 0 })
  const [end, setEnd] = useState(false)
  const [muted, setMuted] = useState(false)
  const [tunes, setTunes] = useState(false)
  const [raining, setRaining] = useState(false)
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

  useEffect(() => {
    let dead = false
    const base = drawMap()
    const put = (el: HTMLElement | null, text: string) => {
      if (el && el.textContent !== text) el.textContent = text
    }
    Promise.all([import('./scene'), import('../shared/look').then((m) => m.Look.load(true))])
      .then(([{ DriveScene }, look]) => {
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
            weather: setRaining,
            map: () => setOpen((o) => !o),
            frame: (f) => {
              if (arrow.current) {
                arrow.current.toggleAttribute('data-off', f.angle === null)
                arrow.current.style.transform = `rotate(${f.angle ?? 0}rad)`
              }
              put(label.current, f.target)
              put(far.current, f.angle === null ? '' : `${f.far} m`)
              put(speed.current, String(f.speed))
              put(clock.current, f.clock)
              put(time.current, f.time)
              if (hop.current) {
                put(hop.current, f.step)
                hop.current.hidden = !f.step
              }
              if (map.current) moveMap(map.current, base, f, viewRef.current)
              if (atlas.current) drawAtlas(atlas.current, base, f, viewRef.current, font)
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
      <canvas ref={canvas} aria-label="A small Mumbai, seen from behind a black and yellow taxi" />

      {phase === 'intro' && (
        <div className="p-intro">
          <Bar here="/journey/drive" />
          <div>
            <h1>Seven fares before dark</h1>
            <p>
              Drive a black and yellow taxi around Mumbai. Six passengers are things I built, and each wants a different
              kind of ride. The seventh has a train to catch.
            </p>
            {state === 'broken' ? (
              <p>This browser can’t run 3D graphics. Fool the AI works without it.</p>
            ) : (
              <button type="button" className="p-btn" disabled={state === 'loading'} onClick={() => {
                  game.current?.start()
                  sing(true)
                }}
              >
                {state === 'loading' ? 'Opening the roads' : 'Start the meter'}
              </button>
            )}
            <small>WASD or arrows to drive, Space to drift, F to get out and walk, H to honk, P for the map, M for music, N for the next song, R if you get stuck.</small>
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
              <b>{view.task || (left.length ? 'Find your next fare' : 'All seven done')}</b>
              <span>
                <span ref={label} /> <span ref={far} /> <strong ref={clock} />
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
            <button type="button" aria-pressed={raining} aria-label="Monsoon rain" onClick={() => game.current?.monsoon()}>
              ☂<span className="c-station"> Rain</span>
            </button>
            {view.fare ? (
              <button type="button" onClick={() => game.current?.read(view.fare!)}>
                Skip the ride
              </button>
            ) : (
              left.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    // the same fare the arrow is pointing at
                    const aim = left.find((f) => stops[f.id].name === label.current?.textContent) ?? left[0]
                    game.current?.goTo(aim.id)
                  }}
                >
                  Take me there
                </button>
              )
            )}
            <button type="button" title="Move the clock on" onClick={() => game.current?.skipTime()}>
              <span ref={time} /> ▸▸
            </button>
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
          {open && (
            <button type="button" className="c-atlas" aria-label="Close the map" onClick={() => setOpen(false)}>
              <canvas ref={atlas} />
            </button>
          )}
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
        <Card key={card.name} color={end ? '#ff6f4a' : color(view.card!)} over={end ? 'Seven out of seven' : 'Fare paid'} title={end ? 'Last stop' : card.title}>
          <p>
            {end
              ? 'That’s everything I’ve built so far. I graduate in 2029, and I’m looking for research-focused ML internships.'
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

const SCALE = 1.4
const PAD = 130
/** The map's far corners: the hills to the north and Navi Mumbai to the east. */
const [TOP, RIGHT] = [-930, 1460]
const at = (x: number, z: number): [number, number] => [(x + PAD) * SCALE, (z - TOP + 20) * SCALE]

/** The whole city, drawn once. */
function drawMap() {
  const cv = document.createElement('canvas')
  cv.width = (RIGHT + PAD) * SCALE
  cv.height = (SOUTH - TOP + 40) * SCALE
  const g = cv.getContext('2d')!
  g.fillStyle = '#5f6fb5'
  g.fillRect(0, 0, cv.width, cv.height)
  g.fillStyle = '#cdb6b6'
  g.beginPath()
  for (let z = NORTH; z <= SOUTH; z += 4) g.lineTo(...at(coast(z), z))
  g.lineTo(...at(EAST, SOUTH))
  g.lineTo(...at(EAST, NORTH))
  g.fill()
  for (const a of AREAS) g.fillRect(...at(a.x1, a.z1), (a.x2 - a.x1) * SCALE, (a.z2 - a.z1) * SCALE)
  // the airfield and its runway
  g.fillStyle = '#b9c49a'
  g.fillRect(...at(12, -898), 156 * SCALE, 446 * SCALE)
  g.fillStyle = '#3a3247'
  g.fillRect(...at(30, -896), 32 * SCALE, 442 * SCALE)
  g.strokeStyle = '#3a3247'
  g.lineJoin = 'round'
  const line = (p: { x: number; z: number }[], w: number) => {
    g.lineWidth = w * SCALE
    g.beginPath()
    for (const k of p) g.lineTo(...at(k.x, k.z))
    g.stroke()
  }
  for (const z of STREETS) line([{ x: marine(z), z }, { x: AVENUES[AVENUES.length - 1], z }], 12)
  for (const x of AVENUES) line([{ x, z: -241 }, { x, z: 211 }], 14)
  line(DRIVE, 14)
  line(LINK, 14)
  // the highway, and the road out to Navi Mumbai
  line([{ x: 205, z: -896 }, { x: 205, z: -235 }], 30)
  line([{ x: 205, z: -330 }, { x: 1440, z: -330 }], 20)
  // the station: two platforms and the lines between them
  const { FENCE, TRACKS } = STATION_YARD
  g.fillStyle = '#e9dcc4'
  g.fillRect(...at(FENCE, -30), (TRACKS[TRACKS.length - 1] - FENCE + 12) * SCALE, 140 * SCALE)
  g.strokeStyle = '#7a4a36'
  for (const x of TRACKS) line([{ x, z: NORTH }, { x, z: SOUTH }], 3)
  g.fillStyle = '#16131c'
  for (const l of LANDMARKS) {
    g.beginPath()
    g.arc(...at(l.x, l.z), 9, 0, 7)
    g.fill()
  }
  return cv
}

/** The whole town at once, with names on the sights. Gold ones have been visited. */
function drawAtlas(cv: HTMLCanvasElement, base: HTMLCanvasElement, f: { x: number; z: number; a: number; seen: ReadonlySet<string> }, v: View | null, font: string) {
  if (cv.width !== base.width) [cv.width, cv.height] = [base.width, base.height]
  const g = cv.getContext('2d')
  if (!g) return
  g.drawImage(base, 0, 0)
  g.strokeStyle = '#16131c'
  g.lineWidth = 4
  const dot = (x: number, z: number, r: number, color: string) => {
    g.fillStyle = color
    g.beginPath()
    g.arc(...at(x, z), r, 0, 7)
    g.fill()
    g.stroke()
  }
  if (!v?.fare) for (const k of FARES) if (!v?.done.includes(k.id)) dot(k.at.x, k.at.z, 9, k.color)
  g.font = `700 32px ${font}, sans-serif`
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  for (const l of LANDMARKS) {
    const got = f.seen.has(l.name)
    dot(l.x, l.z, 11, got ? '#ffc21f' : '#fff5e2')
    const [x, y] = at(l.x, l.z)
    const wide = g.measureText(l.name).width + 18
    // two names are moved aside where the sights crowd round the Gateway
    const aside = l.name === 'Gateway of India' ? -125 : l.name === 'Taj Mahal Palace' ? 90 : 0
    const top = l.name === 'Ganpati pandal' ? y + 16 : y - 54
    const left = Math.max(4, Math.min(cv.width - wide - 4, x + aside - wide / 2))
    g.fillStyle = got ? '#ffc21f' : '#16131c'
    g.beginPath()
    g.roundRect(left, top, wide, 39, 10)
    g.fill()
    g.fillStyle = got ? '#16131c' : '#fff5e2'
    g.fillText(l.name, left + wide / 2, top + 21)
  }
  g.save()
  g.translate(...at(f.x, f.z))
  g.rotate(f.a)
  g.fillStyle = '#ff4d2e'
  g.beginPath()
  g.moveTo(22, 0)
  g.lineTo(-15, 14)
  g.lineTo(-8, 0)
  g.lineTo(-15, -14)
  g.closePath()
  g.fill()
  g.stroke()
  g.restore()
}

function moveMap(cv: HTMLCanvasElement, base: HTMLCanvasElement, f: { x: number; z: number; a: number }, v: View | null) {
  const g = cv.getContext('2d')
  if (!g) return
  const half = cv.width / 2
  const [cx, cz] = at(f.x, f.z)
  g.fillStyle = '#5f6fb5'
  g.fillRect(0, 0, cv.width, cv.height)
  g.drawImage(base, half - cx, half - cz)
  if (!v?.fare)
    for (const k of FARES) {
      if (v?.done.includes(k.id)) continue
      const [x, z] = at(k.at.x, k.at.z)
      g.fillStyle = k.color
      g.strokeStyle = '#16131c'
      g.lineWidth = 4
      g.beginPath()
      // off the edge? show it on the rim
      g.arc(Math.max(16, Math.min(cv.width - 16, half + x - cx)), Math.max(16, Math.min(cv.width - 16, half + z - cz)), 11, 0, 7)
      g.fill()
      g.stroke()
    }
  g.save()
  g.translate(half, half)
  g.rotate(f.a)
  g.fillStyle = '#ffc21f'
  g.strokeStyle = '#16131c'
  g.lineWidth = 4
  g.beginPath()
  g.moveTo(18, 0)
  g.lineTo(-13, 12)
  g.lineTo(-7, 0)
  g.lineTo(-13, -12)
  g.closePath()
  g.fill()
  g.stroke()
  g.restore()
}
