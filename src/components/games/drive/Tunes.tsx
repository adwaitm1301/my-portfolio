'use client'

import { useEffect, useImperativeHandle, useRef, type Ref } from 'react'

/* The cab's music: a public YouTube playlist of truck-road songs, played by YouTube's own player,
   which sits out of sight behind the game. Nothing is downloaded or copied here. */

const LIST = 'PLgObA3pAqvOh87Z03QG8Z4xE-uqlAWSBy'
const API = 'https://www.youtube.com/iframe_api'
/** How long to wait for a song before saying something is wrong. */
const PATIENCE = 9000

interface Player {
  playVideo(): void
  pauseVideo(): void
  nextVideo(): void
  playVideoAt(i: number): void
  setLoop(on: boolean): void
  getPlaylist(): string[] | null
  getPlayerState(): number
  getVideoData(): { title?: string }
  setVolume(v: number): void
  mute(): void
  unMute(): void
  destroy(): void
}
type Api = { Player: new (el: HTMLElement, o: object) => Player }
type Win = Window & { YT?: Api; onYouTubeIframeAPIReady?: () => void }

function api() {
  const w = window as Win
  return new Promise<Api>((done, fail) => {
    if (w.YT?.Player) return done(w.YT)
    const before = w.onYouTubeIframeAPIReady
    w.onYouTubeIframeAPIReady = () => {
      before?.()
      done(w.YT!)
    }
    let tag = document.querySelector<HTMLScriptElement>(`script[src="${API}"]`)
    if (!tag) document.head.append((tag = Object.assign(document.createElement('script'), { src: API })))
    tag.addEventListener('error', () => {
      // so that the next try asks again
      tag.remove()
      fail(new Error('blocked'))
    })
  })
}

export interface Music {
  /** From a click, or the browser will not let it sound. */
  play(): void
  pause(): void
  next(): void
}

export function Tunes({ ref, muted, onSong, onFail }: { ref: Ref<Music>; muted: boolean; onSong: (title: string) => void; onFail: () => void }) {
  const box = useRef<HTMLDivElement>(null)
  const player = useRef<Player | null>(null)
  const ready = useRef(false)
  const wanted = useRef(false)
  const begun = useRef(false)
  const song = useRef('')
  const patience = useRef<ReturnType<typeof setTimeout>>(undefined)
  const tell = useRef({ onSong, onFail })
  useEffect(() => {
    tell.current = { onSong, onFail }
  })

  const play = () => {
    wanted.current = true
    clearTimeout(patience.current)
    patience.current = setTimeout(() => {
      // 1 is playing and 3 is still loading
      const state = ready.current ? player.current?.getPlayerState() : undefined
      if (wanted.current && state !== 1 && state !== 3) tell.current.onFail()
    }, PATIENCE)
    const p = player.current
    if (!p || !ready.current) return
    if (begun.current) return p.playVideo()
    begun.current = true
    p.setLoop(true)
    // somewhere new in the tape every time
    const n = p.getPlaylist()?.length ?? 0
    if (n > 1) p.playVideoAt(Math.floor(Math.random() * n))
    else p.playVideo()
  }

  useImperativeHandle(ref, () => ({
    play,
    pause: () => {
      wanted.current = false
      clearTimeout(patience.current)
      if (ready.current) player.current?.pauseVideo()
    },
    next: () => ready.current && player.current?.nextVideo(),
  }))

  useEffect(() => {
    let dead = false
    const spot = document.createElement('div')
    box.current?.append(spot)
    void api().then(
      (YT) => {
        if (dead) return
        player.current = new YT.Player(spot, {
          width: 200,
          height: 200,
          playerVars: { listType: 'playlist', list: LIST, controls: 0, playsinline: 1, rel: 0 },
          events: {
            onReady: () => {
              ready.current = true
              player.current?.setVolume(60)
              if (wanted.current) play()
            },
            onStateChange: (e: { data: number }) => {
              const name = player.current?.getVideoData().title
              if (e.data !== 1 || !name || name === song.current) return
              song.current = name
              tell.current.onSong(name)
            },
            // some videos may not be shown elsewhere, so skip past them
            onError: () => player.current?.nextVideo(),
          },
        })
      },
      // the timer in `play` reports it
      () => {},
    )
    return () => {
      dead = true
      ready.current = false
      begun.current = false
      clearTimeout(patience.current)
      player.current?.destroy()
      player.current = null
      box.current?.replaceChildren()
    }
  }, [])

  useEffect(() => {
    if (!ready.current) return
    if (muted) player.current?.mute()
    else player.current?.unMute()
  }, [muted])

  return <div ref={box} className="c-tunes" aria-hidden inert />
}
