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
      'Charts that group by date broke when a Postgres database stored those dates as text. They now read the dates correctly, with tests.',
    merged: 'Dec 2026',
    coAuthored: true,
  },
  {
    repo: 'openai/whisper',
    stars: '114k+',
    pr: 2815,
    url: 'https://github.com/openai/whisper/pull/2815',
    summary:
      'Added a new way to save transcripts (JSONL): one line for each short piece of speech, so other programs can read them as they go.',
    merged: 'Jul 2026',
  },
  {
    repo: 'pmorissette/ffn',
    stars: '2.7k',
    pr: 472,
    url: 'https://github.com/pmorissette/ffn/pull/472',
    summary:
      'A finance tool counted months and years with no data as losses, so results looked worse than they were. It now skips them, with tests.',
    merged: 'Dec 2026',
  },
  {
    repo: 'virgiliojr94/book-to-skill',
    stars: '40k+',
    pr: 88,
    url: 'https://github.com/virgiliojr94/book-to-skill/pull/88',
    summary:
      'A tool that splits books into chapters mistook words like “vi” and “cli” for Roman numerals and started new chapters there. It now checks for a heading first, with tests.',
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
            Changes I made to other people’s projects, which their owners accepted. Every link shows the exact change.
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
                  {c.stars} GitHub stars, accepted {c.merged}
                </p>
              </div>
              <p className="max-w-2xl text-lg leading-relaxed">
                {c.summary}
                {c.coAuthored && ' I started it and am credited as co-author. One of the project’s maintainers finished it.'}
              </p>
            </a>
          ))}
        </div>
        <a
          href="https://github.com/adwaitm1301"
          target="_blank"
          rel="noopener noreferrer"
          className="h-btn h-btn-ink mt-10"
        >
          All my code on GitHub
        </a>
      </div>
    </section>
  )
}
