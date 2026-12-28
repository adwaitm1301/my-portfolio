import { Fragment, type CSSProperties } from 'react'
import Portrait from '@/components/hero/Portrait'

// The same merged pull requests as in OpenSource.tsx.
const merged = [
  { name: 'Apache Superset', url: 'https://github.com/apache/superset/pull/46848' },
  { name: 'OpenAI Whisper', url: 'https://github.com/openai/whisper/pull/2815' },
  { name: 'ffn', url: 'https://github.com/pmorissette/ffn/pull/472' },
  { name: 'book-to-skill', url: 'https://github.com/virgiliojr94/book-to-skill/pull/88' },
]

/** Splits a line into letters, so they can come into focus one after another. */
function Letters({ text, from = 0 }: { text: string; from?: number }) {
  let i = from
  return text.split(' ').map((word, w) => (
    <Fragment key={w}>
      {w > 0 && ' '}
      <span className="h-word">
        {[...word].map((letter, n) => (
          <span key={n} style={{ '--i': i++ } as CSSProperties}>
            {letter}
          </span>
        ))}
      </span>
    </Fragment>
  ))
}

export default function Hero() {
  return (
    <section className="h-hero">
      <div className="h-intro">
        <h1
          className="font-display"
          aria-label="Adwait M. CS student focused on machine learning. Second year at BITS Pilani."
        >
          <span aria-hidden="true">
            <Letters text="Adwait M." />
          </span>
          <span aria-hidden="true" className="h-build">
            <Letters text="CS student focused on machine learning" from={9} />
          </span>
          <span aria-hidden="true" className="h-uni font-serif">
            <Letters text="Second year @ BITS Pilani." from={44} />
          </span>
        </h1>
        <div className="h-row">
          <a className="h-btn h-btn-paper" href="#work">
            See the work
          </a>
          <a className="h-btn h-btn-line" href="#play">
            Interactive projects
          </a>
        </div>
      </div>

      <Portrait />

      <div className="h-merged">
        <p>My code is now part of</p>
        <ul className="font-display">
          {merged.map(({ name, url }) => (
            <li key={name}>
              <a href={url} target="_blank" rel="noopener noreferrer">
                {name}
              </a>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
