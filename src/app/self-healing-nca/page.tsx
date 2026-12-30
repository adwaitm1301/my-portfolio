import type { Metadata } from 'next'
import { HealDemo } from '@/components/cards/demos'
import '@/styles/home.css'
import '@/styles/study.css'

const CODE = 'https://github.com/adwaitm1301/self-healing-nca'
const ABOUT = 'A small PyTorch model that grows a picture from one cell and repairs it, and my experiment on what training with damage changes.'

export const metadata: Metadata = {
  title: 'Self-Healing NCA',
  description: ABOUT,
  alternates: { canonical: '/self-healing-nca' },
  openGraph: { title: 'Self-Healing NCA', description: ABOUT, url: '/self-healing-nca', images: '/opengraph-image.jpg' },
}

/* Error 400 steps after the cut, times 1,000, over 20 trials each. From the repo's results/growth/damage_eval.json
   (never practised on damage) and results/damage/damage_eval.json (practised on damage). */
const ROWS = [
  { cut: 'Hole in the flower head', gone: '19% erased', typical: ['0.004', '0.018'], worst: ['3.4', '0.018'] },
  { cut: 'Random circle', gone: '0 to 78% erased', typical: ['0.002', '0.018'], worst: ['39.1', '4.1'] },
  { cut: 'Bottom half', gone: '41% erased', typical: ['5.2', '0.046'], worst: ['26.0', '4.8'] },
  { cut: 'Left half', gone: '45% erased', typical: ['0.002', '1.3'], worst: ['1.5', '3.5'] },
]

export default function SelfHealing() {
  return (
    <article className="s-page" style={{ background: '#c3b1e8' }}>
      <header className="s-split">
        <div>
          <h1 className="h-title font-display">Self-Healing NCA</h1>
          <p>One small network grows a flower from a single cell, then repairs it when you damage it.</p>
          <div className="h-row">
            <a className="h-btn h-btn-ink" href={CODE} target="_blank" rel="noopener noreferrer">
              See the code
            </a>
          </div>
        </div>
        <HealDemo />
      </header>

      <section>
        <h2>The idea</h2>
        <div>
          <p>
            Nothing here stores a picture of the flower. Every cell runs the same network, sees only itself and its eight
            neighbours, and decides how to change. The flower appears because thousands of cells follow that one rule.
          </p>
          <p>
            This is called a neural cellular automaton. I reproduced the main result of a 2020 paper, <i>Growing Neural Cellular
            Automata</i>, in PyTorch, then ran a small experiment of my own.
          </p>
        </div>
      </section>

      <section>
        <h2>How it works</h2>
        <ol>
          <li>
            <b>Look.</b> Each cell reads its own 16 numbers and how they change across its neighbours.
          </li>
          <li>
            <b>Decide.</b> A network with 8,336 parameters turns that into a small update. Every cell shares it.
          </li>
          <li>
            <b>Take turns at random.</b> Each cell updates only half the time, so nothing depends on a central clock.
          </li>
          <li>
            <b>Learn.</b> After 64 to 95 steps, the result is compared with the target and the network is corrected. I did this
            8,000 times, about half an hour on a free GPU.
          </li>
        </ol>
      </section>

      <section>
        <h2>My experiment</h2>
        <div>
          <p>
            Does practising on damage make the model better at repairing itself? I trained it twice with the same code, seed and
            settings. The only difference was that one version had holes cut into it during training. Then I damaged both in four
            ways, 20 times each.
          </p>
          <div className="s-table">
            <table>
              <thead>
                <tr>
                  <th scope="col">Error after repair</th>
                  <th scope="col">Typical, no practice</th>
                  <th scope="col">Typical, with practice</th>
                  <th scope="col">Worst, no practice</th>
                  <th scope="col">Worst, with practice</th>
                </tr>
              </thead>
              <tbody>
                {ROWS.map((r) => (
                  <tr key={r.cut}>
                    <th scope="row">
                      {r.cut} <small>{r.gone}</small>
                    </th>
                    <td>{r.typical[0]}</td>
                    <td>{r.typical[1]}</td>
                    <td>{r.worst[0]}</td>
                    <td>
                      <b>{r.worst[1]}</b>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p>
            This is mean squared error times 1,000, measured 400 steps after the cut. Zero is a perfect flower. About 39 means the
            flower is gone.
          </p>
          <p>
            <b>Practice mostly bought reliability.</b> In three of the four tests the worst case got much better. Without practice,
            at least one flower disappeared completely. But when things went well, the version without practice often ended slightly closer
            to the target.
          </p>
        </div>
      </section>

      <section>
        <h2>What did not work</h2>
        <div>
          <p>
            <b>The left half got worse.</b> The version that practised was worse at regrowing the left half, in both the typical and
            the worst case. I have not tested why. The holes in training were always circles, so half a flower is a kind of damage
            it never saw.
          </p>
          <p>
            <b>Practice costs some accuracy.</b> Before any damage, its flower was already slightly further from the target.
          </p>
          <p>
            <b>It is one run each.</b> One seed, one simple flower. Another seed could change any of these differences, so this is
            a first result, not proof.
          </p>
        </div>
      </section>

      <section>
        <h2>What comes next</h2>
        <div>
          <p>I am training both versions again with two more seeds. I set the rule before starting: a difference counts as consistent only if all three seeds agree.</p>
          <p>After that, practice on straight cuts could show whether the left half recovers.</p>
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
