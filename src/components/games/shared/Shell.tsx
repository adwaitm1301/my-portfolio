'use client'

import Link from 'next/link'
import type { Wheel } from './kit'
import './play.css'

export const GAMES = [
  { href: '/journey/train', name: 'Train the bot' },
  { href: '/journey/drive', name: 'Mumbai cab' },
  { href: '/journey/draw', name: 'Fool the AI' },
]

/** The bar every game shares: the way out, and the other two games. */
export function Bar({ here }: { here: string }) {
  return (
    <nav className="p-bar" aria-label="Games">
      <Link href="/" className="p-btn-exit">
        Back to the site
      </Link>
      {GAMES.filter((g) => g.href !== here).map((g) => (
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

/** Thumb buttons for driving, shown on touch screens. */
export function Pedals({ wheel }: { wheel(): Wheel | undefined }) {
  const set = (k: (typeof KEYS)[number][0], on: boolean) => {
    const w = wheel()
    if (w) w.touch[k] = on
  }
  return (
    <div className="p-pedals">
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
