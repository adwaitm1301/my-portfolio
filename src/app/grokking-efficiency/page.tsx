import { GrokDemo } from '@/components/cards/demos'
import { Study, StudyLinks, StudyTable, studyMeta } from '@/components/shared/Study'

const CODE = 'https://github.com/adwaitm1301/grokking-efficiency'

export const metadata = studyMeta(
  'Grokking Efficiency',
  '/grokking-efficiency',
  'My small re-implementation of a 2026 study on grokking and training efficiency, what I measured, and why its main claim is still open here.',
)

/* From the repo's results/summary.csv and results/aggregate.csv: final accuracy on unseen sums, float32, three seeds each. */
const ROWS = [
  { name: 'Standard training', note: '500 epochs', cells: ['1.8%', '1.5 to 2.3%'] },
  { name: 'Big number added to the loss', note: '500 epochs', cells: ['1.8%', '1.5 to 2.3%'] },
  { name: 'Orthograd from epoch 50', note: '500 epochs', cells: ['42%', '37 to 51%'] },
  { name: 'Standard training', note: '20,000 epochs', cells: ['19%', '18 to 20%'] },
  { name: 'Orthograd switched on late', note: '20,000 epochs', cells: ['27%', '25 to 29%'] },
]

export default function GrokkingEfficiency() {
  return (
    <Study
      title="Grokking Efficiency"
      intro="Some networks memorise first and understand much later. I tried to measure what that costs."
      color="#ff9a7d"
      links={[{ label: 'See the code', href: CODE }]}
      demo={<GrokDemo />}
    >
      <section>
        <h2>The idea</h2>
        <div>
          <p>
            A network can get every training example right and still fail on new ones. Sometimes, long after that, it suddenly
            starts getting the new ones right too. This is called <b>grokking</b>.
          </p>
          <p>
            A{' '}
            <a href="https://arxiv.org/abs/2611.18396" target="_blank" rel="noopener noreferrer">
              2026 paper
            </a>{' '}
            asks whether grokking changes how efficiently a network trains, meaning how much accuracy it gets for the energy it
            uses. The authors released no code, so I built a smaller version myself.
          </p>
        </div>
      </section>

      <section>
        <h2>How it works</h2>
        <ol>
          <li>
            <b>Pick a puzzle.</b> The network learns clock arithmetic: add two numbers, then keep the remainder after dividing by
            113.
          </li>
          <li>
            <b>Hide some answers.</b> It trains on 60% of the 12,769 possible sums and is tested on the other 40%.
          </li>
          <li>
            <b>Switch on Orthograd.</b> At a chosen point, this method removes the part of each update that only makes the weights
            bigger or smaller. It comes from an earlier paper on grokking.
          </li>
          <li>
            <b>Measure energy.</b> The laptop’s own power counter records the energy used by every training step.
          </li>
        </ol>
      </section>

      <section>
        <h2>What I found</h2>
        <div>
          <StudyTable head={['Accuracy on unseen sums', 'Average', 'Range over three runs']} rows={ROWS} />
          <p>
            <b>Orthograd helped, but grokking never came.</b> In the long runs it was switched on after about 12,000 to 14,000
            epochs. Accuracy rose from there, but slowly, with no sudden jump.
          </p>
          <p>
            <b>Starting early looked better, with a catch.</b> Those short runs reached 42% on unseen sums, but had learned only
            about 46% of their training sums. They had not memorised first, so that is not grokking either.
          </p>
          <p>
            <b>One step does nothing as written.</b> The paper describes adding a big number to the loss. That cannot change how a
            network learns, because it does not change any gradient. My runs with and without it ended the same.
          </p>
        </div>
      </section>

      <section>
        <h2>What did not work</h2>
        <div>
          <p>
            <b>The main question is still open.</b> The paper’s claim is about efficiency during grokking. Without grokking, I could
            not test it. The paper leaves out settings such as the optimiser and layer sizes, and any of them could be the reason. I
            have not tested which.
          </p>
          <p>
            <b>The energy numbers are noisy.</b> The counter includes everything else running on the laptop. Identical work differed
            by several times, so I do not compare energy between runs.
          </p>
          <p>
            <b>My stopping signal was not useful.</b> I tried tracking accuracy gained per unit of recent energy, to show when to
            stop training. Short spikes in training drowned it out.
          </p>
          <p>
            <b>It is a small test.</b> One small network, one task, one laptop, three runs each.
          </p>
        </div>
      </section>

      <section>
        <h2>What comes next</h2>
        <div>
          <p>
            A second task, recognising handwritten digits, and the same runs with lower and higher number precision. The code for
            both is written, and the results are not in yet.
          </p>
          <StudyLinks links={[{ label: 'Full results on GitHub', href: CODE }, { label: 'Back to my work', href: '/#work' }]} />
        </div>
      </section>
    </Study>
  )
}
