'use client'

import { useEffect, useRef } from 'react'

/** The photo, and the light behind it. The light covers the whole section around the photo. */
export default function Portrait() {
  const frame = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const me = frame.current!
    const photo = me.querySelector('img')!
    let gone = false
    let off: (() => void) | undefined
    const plain = () => {
      me.dataset.light = 'plain'
    }

    const start = async () => {
      if (!photo.complete) await new Promise((loaded) => photo.addEventListener('load', loaded, { once: true }))
      const { light } = await import('./light')
      if (gone) return
      const still = matchMedia('(prefers-reduced-motion: reduce)').matches
      off = await light(me.closest('section')!, photo, still, plain)
      if (gone) off()
    }
    start().catch(() => {
      if (!gone) plain()
    })

    return () => {
      gone = true
      off?.()
    }
  }, [])

  return (
    <div ref={frame} className="h-me">
      <img
        src="/images/adwait.webp"
        alt="Adwait M. in a dark suit and glasses, looking at the camera"
        width={1150}
        height={907}
        fetchPriority="high"
      />
    </div>
  )
}
