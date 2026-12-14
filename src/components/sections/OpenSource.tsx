import Reveal from '@/components/shared/Reveal'

interface Contribution {
  repo: string
  stars: string
  pr: number
  url: string
  summary: string
  merged: string
  coAuthored?: boolean
}

// Every entry here is a merged pull request. Keep it that way: unmerged work
// does not belong in this list.
const contributions: Contribution[] = [
  {
    repo: 'apache/superset',
    stars: '75k+',
    pr: 46848,
    url: 'https://github.com/apache/superset/pull/46848',
    summary:
      'Postgres time filters silently failed on text columns holding dates. Now they are parsed with the column\u2019s own date format, with tests.',
    merged: 'Dec 2026',
    coAuthored: true,
  },
  {
    repo: 'openai/whisper',
    stars: '114k+',
    pr: 2815,
    url: 'https://github.com/openai/whisper/pull/2815',
    summary:
      'Added a JSONL output format that writes one JSON object per transcript segment, so transcripts can be streamed and processed line by line.',
    merged: 'Jul 2026',
  },
  {
    repo: 'pmorissette/ffn',
    stars: '2.7k',
    pr: 472,
    url: 'https://github.com/pmorissette/ffn/pull/472',
    summary:
      'Win-rate statistics counted months and years with no data as losses, understating performance. Those periods are now skipped, with tests.',
    merged: 'Dec 2026',
  },
  {
    repo: 'virgiliojr94/book-to-skill',
    stars: '40k+',
    pr: 88,
    url: 'https://github.com/virgiliojr94/book-to-skill/pull/88',
    summary:
      'Chapter detection fired on any lowercase Roman numeral. Gated it behind heading context and added false-positive coverage.',
    merged: 'Jul 2026',
  },
]

export default function OpenSource() {
  return (
    <section id="open-source" className="px-5 py-24 md:px-10 md:py-36">
      <div className="mx-auto max-w-5xl">
        <Reveal>
          <h2 className="mb-4 font-display text-5xl font-normal tracking-[-0.04em] md:text-7xl">
            Open Source
          </h2>
          <p className="mb-16 font-serif italic text-lg text-neutral-400">
            Merged into projects I did not start. Every link goes to the pull request.
          </p>
        </Reveal>

        <div className="space-y-4">
          {contributions.map((c, idx) => (
            <Reveal key={c.pr} delay={idx * 0.06}>
              <a
                href={c.url}
                target="_blank"
                rel="noopener noreferrer"
                className="group block rounded-xl border border-neutral-800 bg-black/40 p-6 transition-colors hover:border-accent/50 hover:bg-black/60"
              >
                <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                  <h3 className="font-display text-lg font-medium text-white transition-colors group-hover:text-accent md:text-xl">
                    {c.repo}
                  </h3>
                  {c.stars && (
                    <span className="text-xs text-neutral-500">{c.stars} stars</span>
                  )}
                  <span className="ml-auto font-mono text-xs text-neutral-500">
                    #{c.pr} &middot; merged {c.merged}
                  </span>
                </div>
                <p className="mt-3 max-w-3xl text-sm leading-relaxed text-neutral-400">
                  {c.summary}
                </p>
                {c.coAuthored && (
                  <p className="mt-2 text-xs text-neutral-600">
                    Co-authored; landed by a maintainer.
                  </p>
                )}
              </a>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  )
}
