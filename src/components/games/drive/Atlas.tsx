'use client'

import { useEffect, useRef, useState, type RefObject } from 'react'
import { stops } from '../shared/stops'
import { FARES, LANDMARKS } from './city'
import type * as Paper from './map'
import type { View } from './scene'

const PARTS = [...new Set(LANDMARKS.map((l) => l.part))]
const PLACES = [...LANDMARKS.map((l) => ({ name: l.name, x: l.x, z: l.z, id: 0 })), ...FARES.map((f) => ({ name: stops[f.id].name, x: f.at.x, z: f.at.z, id: f.id }))]

interface Props {
  paper: typeof Paper
  plan: Paper.Plan
  font: string
  view: View
  seen: ReadonlySet<string>
  /** Filled in here and called with every frame of the game. */
  draw: RefObject<((me: Paper.Me) => void) | null>
  visit(name: string): void
  ride(id: number): void
  close(): void
}

/** All of Mumbai at once, and a list of what there is to see. */
export function Atlas({ paper, plan, font, view, seen, draw, visit, ride, close }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null)
  /** The town without anything that moves, at the size it is shown. */
  const base = useRef<HTMLCanvasElement | null>(null)
  const [spot, setSpot] = useState('')
  const riding = view.fare !== null
  const open = PLACES.filter((p) => !p.id || (!riding && !view.done.includes(p.id)))

  useEffect(() => {
    const at = PLACES.find((p) => p.name === spot) ?? null
    draw.current = (me) => {
      const cv = canvas.current
      const wide = Math.round((cv?.clientWidth ?? 0) * Math.min(2, devicePixelRatio))
      if (!cv || !wide) return
      if (base.current?.width !== wide) {
        base.current = paper.paint(wide / paper.VIEW.size, plan, font)
        cv.width = cv.height = base.current.width
      }
      paper.sheet(cv, base.current, me, seen, view, at, font)
    }
    return () => {
      draw.current = null
    }
  }, [paper, plan, font, view, seen, spot, draw])

  useEffect(() => {
    const key = (e: KeyboardEvent) => e.key === 'Escape' && close()
    addEventListener('keydown', key)
    return () => removeEventListener('keydown', key)
  }, [close])

  /** The closest place to the pointer. */
  const under = (e: React.PointerEvent | React.MouseEvent) => {
    const box = e.currentTarget.getBoundingClientRect()
    const k = paper.VIEW.size / box.width
    const [x, z] = [paper.VIEW.x + (e.clientX - box.left) * k, paper.VIEW.z + (e.clientY - box.top) * k]
    const [best] = open.map((p) => ({ p, d: Math.hypot(p.x - x, p.z - z) / k })).sort((a, b) => a.d - b.d)
    return best.d < 18 ? best.p : null
  }

  return (
    <div className="c-atlas" onClick={(e) => e.target === e.currentTarget && close()}>
      <div role="dialog" aria-label="Map of Mumbai">
        <canvas
          ref={canvas}
          aria-hidden
          data-spot={spot || undefined}
          onPointerMove={(e) => setSpot(under(e)?.name ?? '')}
          onPointerLeave={() => setSpot('')}
          onClick={(e) => {
            const p = under(e)
            if (!p || riding) return
            if (p.id) ride(p.id)
            else visit(p.name)
          }}
        />
        <div className="c-list">
          <header>
            <div>
              <h2>Mumbai</h2>
              <p>{riding ? 'Drop your passenger off first, then pick a sight to visit.' : `${seen.size} of ${LANDMARKS.length} sights seen. Pick one to go there.`}</p>
            </div>
            <button type="button" aria-label="Close the map" autoFocus onClick={close}>
              ✕
            </button>
          </header>
          <div>
            {PARTS.map((part) => (
              <section key={part}>
                <h3>{part}</h3>
                {LANDMARKS.filter((l) => l.part === part).map((l) => (
                  <button
                    key={l.name}
                    type="button"
                    disabled={riding}
                    data-seen={seen.has(l.name) || undefined}
                    data-on={spot === l.name || undefined}
                    onPointerEnter={() => setSpot(l.name)}
                    onPointerLeave={() => setSpot('')}
                    onFocus={() => setSpot(l.name)}
                    onClick={() => visit(l.name)}
                  >
                    {l.name}
                    {seen.has(l.name) && <span className="sr-only">, seen</span>}
                  </button>
                ))}
              </section>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
