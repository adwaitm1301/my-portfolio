'use client'

import { useEffect } from 'react'
import { LINES, route, STOPS } from './network'

interface Props {
  /** The station the player is standing at. */
  from: string
  close(): void
  go(to: string): void
}

const PLAIN = ['Thane local', 'Bhayandar local', 'Metro by Colaba and Bandra', 'Metro by Ghatkopar and Thane', 'Harbour metro']

/** Where the next train can take you. */
export function Departures({ from, close, go }: Props) {
  useEffect(() => {
    const key = (e: KeyboardEvent) => e.key === 'Escape' && close()
    addEventListener('keydown', key)
    return () => removeEventListener('keydown', key)
  }, [close])
  const here = STOPS.find((h) => h.id === from)!
  // each place once, under the line that gets there without changing if there is one
  const ways = STOPS.filter((h) => h.id !== from).map((h) => ({ h, legs: route(from, h.id)! }))
  const direct = LINES.map((line, i) => ({
    line,
    name: PLAIN[i],
    to: ways.filter((w) => w.legs.length === 1 && w.legs[0].line === line).sort((a, b) => line.far(a.legs[0].from, a.legs[0].to) - line.far(b.legs[0].from, b.legs[0].to)),
  })).filter((l) => l.to.length)
  const change = ways.filter((w) => w.legs.length > 1)
  const button = (id: string, name: string, note?: string) => (
    <button key={id} type="button" onClick={() => go(id)}>
      {name}
      {note && <small>{note}</small>}
    </button>
  )
  return (
    <div className="c-atlas c-trains" onClick={(e) => e.target === e.currentTarget && close()}>
      <div role="dialog" aria-label={`Trains from ${here.name}`}>
        <div className="c-list">
          <header>
            <div>
              <h2>{here.name}</h2>
              <p>{from === 'CSMT' ? 'Every line starts here. Pick a stop and the train takes you straight there.' : 'Pick a stop. You can get off earlier if you like.'}</p>
            </div>
            <button type="button" aria-label="Close the train list" autoFocus onClick={close}>
              ✕
            </button>
          </header>
          <div>
            {direct.map(({ line, name, to }) => (
              <section key={line.name}>
                <h3>
                  <i style={{ background: line.tone }} aria-hidden /> {name}
                </h3>
                {to.map(({ h }) => button(h.id, h.name))}
              </section>
            ))}
            {change.length > 0 && (
              <section>
                <h3>With one change</h3>
                {change.map(({ h, legs }) => button(h.id, h.name, `at ${legs[0].line.halts[legs[0].to].name}`))}
              </section>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
