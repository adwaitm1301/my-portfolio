'use client'

import { useEffect, useRef, type RefObject } from 'react'
import { Pedals } from '../shared/Shell'
import type { RaceScene } from './scene'

/** 62.345 becomes 1:02.345. */
export const clock = (s: number, digits = 3) => `${Math.floor(s / 60)}:${(s % 60).toFixed(digits).padStart(digits + 3, '0')}`
const TINTS = ['', 'var(--r-late)', 'var(--r-good)', 'var(--r-top)']
const ROWS = [0, 1, 2, 3, 4, 5, 6, 7]

export interface HudHandle {
  update(s: RaceScene): void
}

/** The race as a broadcaster would show it. Everything that moves is written straight to the page, 60 times a second, without React. */
export function Hud({ game, handle, quiet, onQuiet }: { game: RefObject<RaceScene | null>; handle: RefObject<HudHandle | null>; quiet: boolean; onQuiet(): void }) {
  const root = useRef<HTMLDivElement>(null)
  const map = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const el = root.current!
    const all = (k: string) => [...el.querySelectorAll<HTMLElement>(`[data-r=${k}]`)]
    const one = (k: string) => all(k)[0]
    const said = new Map<HTMLElement, string>()
    /** Only touch the page when something changed. */
    const put = (e: HTMLElement, text: string) => {
      if (said.get(e) === text) return
      said.set(e, text)
      e.textContent = text
    }
    const vars = new Map<string, string | number>()
    const set = (e: HTMLElement, k: string, v: string | number) => {
      const key = `${e.dataset.r}${e.dataset.k ?? ''}${k}`
      if (vars.get(key) === v) return
      vars.set(key, v)
      e.style.setProperty(k, String(v))
    }
    const mark = (e: HTMLElement, k: string, on: boolean) => {
      const key = `${e.dataset.r}${e.dataset.k ?? ''}?${k}`
      if (vars.get(key) === Number(on)) return
      vars.set(key, Number(on))
      e.toggleAttribute(`data-${k}`, on)
    }
    const rows = all('row').map((e) => ({ e, place: e.children[0] as HTMLElement, name: e.children[2] as HTMLElement, gap: e.children[3] as HTMLElement }))
    const [lap, now, last, best, speed, gear, revs, gas, brake, wing, lights] = ['lap', 'now', 'last', 'best', 'speed', 'gear', 'revs', 'gas', 'brake', 'wing', 'lights'].map(one)
    const [lamps, parts] = [all('lamp'), all('part')]
    let tick = 0
    let paper: HTMLCanvasElement | null = null
    let drawn: unknown = null

    handle.current = {
      update(s) {
        const race = s.race
        const you = race?.you
        if (!race || !you) return
        const c = you.car
        tick++
        set(revs, '--n', Math.max(0, Math.min(12, Math.round((c.revs - 0.52) * 25))))
        set(gas, '--v', Math.max(0, c.pedal).toFixed(2))
        set(brake, '--v', Math.max(0, -c.pedal).toFixed(2))
        put(gear, c.v < -0.3 ? 'R' : race.phase !== 'race' ? 'N' : String(c.gear))
        mark(wing, 'on', c.drs)
        mark(wing, 'ready', you.ready)
        const waiting = race.phase !== 'race'
        mark(lights, 'off', !waiting && race.time > 1.2)
        lamps.forEach((l, i) => mark(l, 'on', i < race.lamps))
        if (tick % 3 === 0) {
          put(speed, String(Math.round(Math.abs(c.v) * 3.6)))
          put(now, you.finish ? '' : clock(Math.max(0, race.time - you.lapAt), 1))
        }
        if (tick % 12 === 1) {
          put(lap, `Lap ${Math.min(race.laps, race.order[0].done + 1)}/${race.laps}`)
          put(last, you.laps.length ? clock(you.laps[you.laps.length - 1]) : '–')
          put(best, you.best ? clock(you.best) : '–')
          parts.forEach((p, i) => set(p, '--c', TINTS[you.tints[i]] || 'var(--r-dim)'))
          race.order.forEach((q, i) => {
            const r = rows[q.id]
            if (!r) return
            set(r.e, '--at', i)
            set(r.e, '--c', s.tone(q.id))
            put(r.place, String(i + 1))
            put(r.name, q.you ? 'YOU' : q.entry.name)
            const late = race.order[0].done - q.done
            put(r.gap, waiting ? '' : q.finish && !i ? 'Finished' : !i ? 'Leader' : late > 1 && !q.finish ? `+${late - 1} lap` : `+${q.gap.toFixed(1)}`)
            mark(r.e, 'you', q.you)
            mark(r.e, 'top', race.record.by === q)
            mark(r.e, 'done', !!q.finish)
          })
          rows.forEach((r, i) => mark(r.e, 'gone', i >= race.racers.length))
        }

        const cv = map.current
        if (!cv || tick % 2) return
        const t = s.track
        const g = cv.getContext('2d')!
        const { width: W } = cv
        const k = (W * 0.46) / (t.size - 50)
        const at = (x: number, z: number) => [W / 2 + x * k, W / 2 + z * k] as const
        if (drawn !== t) {
          drawn = t
          paper = document.createElement('canvas')
          paper.width = paper.height = W
          const p = paper.getContext('2d')!
          p.lineJoin = 'round'
          p.lineCap = 'round'
          for (const [w, tone] of [[13, '#16131c'], [6, '#fff5e2']] as const) {
            p.lineWidth = w
            p.strokeStyle = tone
            p.beginPath()
            for (let i = 0; i <= t.n; i += 2) p.lineTo(...at(t.xs[i % t.n], t.zs[i % t.n]))
            p.closePath()
            p.stroke()
          }
          // the start line
          p.lineWidth = 6
          p.strokeStyle = '#ff6f4a'
          p.beginPath()
          p.moveTo(...at(t.xs[0] - (t.dz[0] * 11) / k, t.zs[0] + (t.dx[0] * 11) / k))
          p.lineTo(...at(t.xs[0] + (t.dz[0] * 11) / k, t.zs[0] - (t.dx[0] * 11) / k))
          p.stroke()
        }
        g.clearRect(0, 0, W, W)
        g.drawImage(paper!, 0, 0)
        for (const q of [...race.order].reverse()) {
          if (q.you) continue
          dot(g, ...at(q.car.x, q.car.z), 9, s.tone(q.id))
        }
        dot(g, ...at(c.x, c.z), 13, s.tone(you.id))
      },
    }
    return () => void (handle.current = null)
  }, [handle])

  return (
    <div className="r-hud" ref={root}>
      <section className="r-tower" aria-label="Running order">
        <h2 data-r="lap">Lap 1</h2>
        <ol>
          {ROWS.map((i) => (
            <li key={i} data-r="row" data-k={i}>
              <b />
              <i />
              <span />
              <em />
            </li>
          ))}
        </ol>
      </section>

      <div className="r-lights" data-r="lights" aria-hidden="true">
        {ROWS.slice(0, 5).map((i) => (
          <i key={i} data-r="lamp" data-k={i} />
        ))}
      </div>

      <div className="r-right">
        <div className="r-tools">
          <button type="button" onClick={() => game.current?.nextView()}>
            Camera
          </button>
          <button type="button" aria-pressed={!quiet} onClick={onQuiet}>
            {quiet ? 'Sound off' : 'Sound on'}
          </button>
          <button type="button" onClick={() => game.current?.pause()}>
            Pause
          </button>
        </div>
        <dl className="r-times">
          <div>
            <dt>This lap</dt>
            <dd data-r="now" />
          </div>
          <div>
            <dt>Last</dt>
            <dd data-r="last" />
          </div>
          <div>
            <dt>Best</dt>
            <dd data-r="best" />
          </div>
          <div className="r-parts" aria-hidden="true">
            {[0, 1, 2].map((i) => (
              <i key={i} data-r="part" data-k={i} />
            ))}
          </div>
        </dl>
      </div>

      <canvas ref={map} className="r-map" width={380} height={380} aria-label="Map of the circuit" />

      <div className="r-dash" role="group" aria-label="Dashboard">
        <div className="r-revs" data-r="revs" />
        <b data-r="gear">N</b>
        <p>
          <strong data-r="speed">0</strong> km/h
        </p>
        <span className="r-bar" data-r="gas" />
        <span className="r-bar r-stop" data-r="brake" />
        <em data-r="wing">DRS</em>
      </div>
      <Pedals wheel={() => game.current?.wheel} />
    </div>
  )
}

function dot(g: CanvasRenderingContext2D, x: number, y: number, r: number, tone: string) {
  g.beginPath()
  g.arc(x, y, r + 3, 0, 7)
  g.fillStyle = '#16131c'
  g.fill()
  g.beginPath()
  g.arc(x, y, r, 0, 7)
  g.fillStyle = tone
  g.fill()
}
