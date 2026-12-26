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
    <section id="open-source" className="bg-[#8fd0a8] px-[clamp(20px,3.4vw,56px)] py-24 text-[#16131c] md:py-36">
      <div className="w-full">
        <Reveal>
          <h2 className="h-title font-display">Open source</h2>
          <p className="mt-4 text-lg md:text-xl">
            Merged into projects I did not start. Every link goes to the pull request.
          </p>
        </Reveal>

        <div className="mt-10 border-t-2 border-[#16131c]">
          {contributions.map((c) => (
            <a
              key={c.pr}
              href={c.url}
              target="_blank"
              rel="noopener noreferrer"
              className="grid gap-x-10 gap-y-2 border-b-2 border-[#16131c] py-6 text-[#16131c] transition-colors hover:bg-[#16131c] hover:text-[#fff5e2] md:grid-cols-[2fr_3fr] md:px-4"
            >
              <div>
                <h3 className="font-display text-2xl font-medium tracking-[-0.03em] md:text-3xl">{c.repo}</h3>
                <p className="mt-1 text-base">
                  {c.stars} stars, merged {c.merged}
                </p>
              </div>
              <p className="max-w-2xl text-lg leading-relaxed">
                {c.summary}
                {c.coAuthored && ' Co-authored, and landed by a maintainer.'}
              </p>
            </a>
          ))}
        </div>
      </div>
    </section>
  )
}
