import type { Metadata } from 'next'
import '@/styles/home.css'
import '@/styles/study.css'

const CODE = 'https://github.com/adwaitm1301/loophole-finder'
const ABOUT = 'How I find and close the gaps AI leaves when it turns a written rule into logic, what worked, and what did not.'

export const metadata: Metadata = {
  title: 'Loophole Finder',
  description: ABOUT,
  alternates: { canonical: '/loophole-finder' },
  openGraph: { title: 'Loophole Finder', description: ABOUT, url: '/loophole-finder', images: '/opengraph-image.jpg' },
}

/* Every number here is from the repo's results/scores.csv and results/judge_accuracy.csv, with qwen3.5 as the judge. */
const ROWS = [
  { rule: 'Cancel a booking', tries: 8, before: '20.5', trick: '18.5', after: '0', wrong: '0' },
  { rule: 'Change flights', tries: 12, before: '3.3', trick: '2.2', after: '0', wrong: '0.3' },
  { rule: 'Offer compensation', tries: 8, before: '0', trick: '0', after: '0', wrong: '48' },
]
/** Gaps in each readable translation of the cancel rule. */
const TRIES = [80, 80, 2, 2, 0, 0, 0, 0]

export default function LoopholeFinder() {
  return (
    <article className="s-page">
      <header>
        <h1 className="h-title font-display">Loophole Finder</h1>
        <p>AI is bad at turning written rules into exact logic. This finds what it got wrong, and blocks it.</p>
        <div className="h-row">
          <a className="h-btn h-btn-ink" href={CODE} target="_blank" rel="noopener noreferrer">
            See the code
          </a>
        </div>
      </header>

      <section>
        <h2>The problem</h2>
        <div>
          <blockquote>You can cancel within 24 hours of booking, or if you fly business.</blockquote>
          <p>
            Companies give AI agents rules like this one. A safe way to enforce them is to turn the rule into logic, so a
            program can check every action first. But when an AI model does the turning, it often writes only half of it: when
            cancelling <b>is</b> allowed, and never when it is <b>not</b>.
          </p>
          <p>So an economy ticket booked 30 hours ago slips through. Nothing in the logic says no.</p>
        </div>
      </section>

      <section>
        <h2>How it works</h2>
        <ol>
          <li>
            <b>Translate.</b> An AI model reads the rule and writes it as logic.
          </li>
          <li>
            <b>Search.</b> Z3, a logic checker, lists every situation that logic would allow. This step is exact.
          </li>
          <li>
            <b>Judge.</b> A second AI model reads the English rule and says whether each of those situations should be allowed.
          </li>
          <li>
            <b>Block.</b> Anything allowed by mistake is blocked, and similar cases are merged into a few short rules.
          </li>
        </ol>
      </section>

      <section>
        <h2>What I found</h2>
        <div>
          <p>
            I tested three airline rules from τ²-bench, a public test for AI agents, using two small models running on my own
            laptop. They made 36 translations. Eight could not be read, so 28 were scored.
          </p>
          <div className="s-table">
            <table>
              <thead>
                <tr>
                  <th scope="col">Average mistakes</th>
                  <th scope="col">Gaps before</th>
                  <th scope="col">With a simple fix</th>
                  <th scope="col">With my tool</th>
                  <th scope="col">Wrongly blocked</th>
                </tr>
              </thead>
              <tbody>
                {ROWS.map((r) => (
                  <tr key={r.rule}>
                    <th scope="row">
                      {r.rule} <small>{r.tries} translations</small>
                    </th>
                    <td>{r.before}</td>
                    <td>{r.trick}</td>
                    <td>
                      <b>{r.after}</b>
                    </td>
                    <td>{r.wrong}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p>
            It closed every gap in the first two rules. The table uses the better of the two judges, which caused no new wrong
            blocks. The other one also closed every gap, but wrongly blocked two cancel situations.
          </p>
          <p>
            <b>The average hides something.</b> These are the gaps in each of the eight cancel translations. Two were badly wrong
            and half were fine, so the tool matters most as a safety net for the bad ones.
          </p>
          <ul className="s-tries" aria-label="Gaps in each translation of the cancel rule">
            {TRIES.map((n, i) => (
              <li key={i}>
                <i style={{ height: `${(n / 80) * 100}%` }} aria-hidden />
                <span>{n}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section>
        <h2>What did not work</h2>
        <div>
          <p>
            <b>It cannot loosen a rule.</b> The compensation rule came out too strict every time, wrongly blocking 48 of 216
            situations. My tool only adds blocks, so it could not help.
          </p>
          <p>
            <b>The judge did just as well alone.</b> On the first two rules, asking the second AI about every situation also gave no
            mistakes. What the logic adds is speed: once it is fixed, checking an action needs no AI at all, and the answer is the
            same every time.
          </p>
          <p>
            <b>The judge can be wrong.</b> On compensation, one model approved 21 situations it should not have, and the other 60.
          </p>
          <p>
            <b>It is a small test.</b> Three rules, two small models, one airline policy. I also wrote the correct answers myself,
            from my own reading of the rules. This is a first result, not proof.
          </p>
        </div>
      </section>

      <section>
        <h2>What comes next</h2>
        <div>
          <p>
            Asking the judge fewer questions, repairing rules that are too strict, and testing the limits themselves, such as 24
            hours against 25.
          </p>
          <div className="h-row">
            <a className="h-btn h-btn-ink" href={CODE} target="_blank" rel="noopener noreferrer">
              Full results on GitHub
            </a>
            <a className="h-btn h-btn-paper" href="/#work">
              Back to my work
            </a>
          </div>
        </div>
      </section>
    </article>
  )
}
