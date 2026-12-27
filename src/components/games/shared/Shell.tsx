'use client'

import Link from 'next/link'
import { useEffect, useRef } from 'react'
import type { Wheel } from './kit'
import './play.css'

export const GAMES = [
  { href: '/journey/train', name: 'Train the bot' },
  { href: '/journey/drive', name: 'Mumbai cab' },
  { href: '/journey/draw', name: 'Fool the AI' },
]

/** The bar every game shares: the way out, and the other two games (left off while playing). */
export function Bar({ here, quiet }: { here: string; quiet?: boolean }) {
  return (
    <nav className="p-bar" aria-label="Games">
      <Link href="/" className="p-btn-exit">
        Back to the site
      </Link>
      {!quiet && GAMES.filter((g) => g.href !== here).map((g) => (
        <Link key={g.href} href={g.href} className="p-btn-exit">
          {g.name}
        </Link>
      ))}
    </nav>
  )
}

const KEYS = [
  ['left', 'Left'],
  ['right', 'Right'],
  ['brake', 'Brake'],
  ['gas', 'Gas'],
] as const

/** Thumb buttons for driving: always on small screens, elsewhere from the first touch until a key is pressed. */
export function Pedals({ wheel }: { wheel(): Wheel | undefined }) {
  const set = (k: (typeof KEYS)[number][0], on: boolean) => {
    const w = wheel()
    if (w) w.touch[k] = on
  }
  const root = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const game = root.current?.closest<HTMLElement>('.play')
    if (!game) return
    const touched = (e: PointerEvent) => {
      if (e.pointerType === 'touch') game.dataset.touch = ''
    }
    const typed = () => delete game.dataset.touch
    window.addEventListener('pointerdown', touched)
    window.addEventListener('keydown', typed)
    return () => {
      window.removeEventListener('pointerdown', touched)
      window.removeEventListener('keydown', typed)
      typed()
    }
  }, [])
  return (
    <div className="p-pedals" ref={root}>
      {KEYS.map(([k, label]) => (
        <button
          key={k}
          type="button"
          data-k={k}
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId)
            set(k, true)
          }}
          onLostPointerCapture={() => set(k, false)}
          onContextMenu={(e) => e.preventDefault()}
        >
          {label}
        </button>
      ))}
    </div>
  )
}

export function Card({ color, title, over, children }: { color: string; title: string; over?: string; children: React.ReactNode }) {
  return (
    <div className="p-card" role="dialog" aria-modal="true" aria-label={title}>
      <div style={{ background: color }}>
        {over && <span>{over}</span>}
        <h2>{title}</h2>
      </div>
      <div>{children}</div>
    </div>
  )
}
