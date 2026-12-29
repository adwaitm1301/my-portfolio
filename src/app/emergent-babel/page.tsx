import type { Metadata } from 'next'
import { BabelDemo, BabelRules } from '@/components/cards/babel'
import '@/styles/home.css'
import '@/styles/study.css'

const CODE = 'https://github.com/adwaitm1301/emergent-babel'
const ABOUT = 'Two tiny bots invent a language from scratch, and my experiments on what happens to it when the rules are broken.'

export const metadata: Metadata = {
  title: 'Emergent Babel',
  description: ABOUT,
  alternates: { canonical: '/emergent-babel' },
  openGraph: { title: 'Emergent Babel', description: ABOUT, url: '/emergent-babel', images: '/opengraph-image.jpg' },
}

/* From the repo's results/summary.md. 100 runs per setting. */
const ROWS = [
  { who: 'Its own partner', note: 'after 10,000 rounds together', score: '99.3%' },
  { who: 'A new bot, 90 examples', note: 'it overhears words with their meaning', score: '87.3%' },
  { who: 'A new bot, 27 examples', note: '', score: '53.6%' },
  { who: 'A partner from another pair', note: 'average of 9,900 pairings', score: '11.0%' },
  { who: 'Pure guessing', note: 'one in nine', score: '11.1%' },
]

export default function EmergentBabel() {
  return (
    <article className="s-page" style={{ background: '#8db4f2' }}>
      <header className="s-split">
        <div>
          <h1 className="h-title font-display">Emergent Babel</h1>
          <p>Two tiny bots invent a language from scratch. Then I break the rules.</p>
          <div className="h-row">
            <a className="h-btn h-btn-ink" href={CODE} target="_blank" rel="noopener noreferrer">
              See the code
            </a>
          </div>
        </div>
        <BabelDemo />
      </header>

      <section>
        <h2>The idea</h2>
        <div>
          <p>
            One bot sees an object, such as a red square, and sends two letters. The other bot sees only the letters and guesses the
            object. Both are rewarded when the guess is right. At the start the letters mean nothing.
          </p>
          <p>
            This is a Lewis signaling game, first described by the philosopher David Lewis in 1969. My version is a small replication
            with my own experiments on top, not a new discovery.
          </p>
        </div>
      </section>

      <section>
        <h2>Who understands it</h2>
        <div>
          <p>
            Every pair follows the same rules and gets the same rewards, yet each one ends up with its own private language. I
            trained 100 pairs and tested every sender with every other pair’s receiver.
          </p>
          <div className="s-table">
            <table>
              <thead>
                <tr>
                  <th scope="col">Listener</th>
                  <th scope="col">Guesses right</th>
                </tr>
              </thead>
              <tbody>
                {ROWS.map((r) => (
                  <tr key={r.who}>
                    <th scope="row">
                      {r.who} <small>{r.note}</small>
                    </th>
                    <td>{r.score}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      <section>
        <h2>Break the rules</h2>
        <BabelRules />
      </section>

      <section>
        <h2>What did not work</h2>
        <div>
          <p>
            <b>Noise did not make the words sturdier.</b> I swapped letters at random and expected the bots to choose words that are
            harder to confuse. They did not, at any noise level I tried.
          </p>
          <p>
            <b>Copying alone ruins a language.</b> When new bots only copied their parents and never practised, accuracy fell with
            each generation.
          </p>
          <p>
            <b>Structure was partly built in.</b> Bots that memorise each object never gave similar things similar words. Only bots
            that I built to see colour and shape separately did.
          </p>
        </div>
      </section>

      <section>
        <h2>The limits</h2>
        <div>
          <p>
            These bots are small tables of numbers in a world of nine objects. They are not language models, and the results say
            nothing about systems like ChatGPT. I also tested only one learning rate and one world size.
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
