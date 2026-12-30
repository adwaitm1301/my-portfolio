import { FakerDemo } from '@/components/cards/demos'
import { Study, StudyLinks, StudyTable, studyMeta } from '@/components/shared/Study'

const CODE = 'https://github.com/adwaitm1301/catch-the-faker'

export const metadata = studyMeta(
  'Catch the Faker',
  '/catch-the-faker',
  'Can you tell when a small AI is failing a test on purpose? How I am testing it, what I have checked so far, and what is still missing.',
)

/* My metric code run on the answers released with arXiv:2604.26206, for Llama-3-8B. Listed in the repo's README. */
const ROWS = [
  { name: 'Spread of letters, answering honestly', note: '1 means every letter equally often', cells: ['0.972'] },
  { name: 'Spread of letters, told to fail', note: 'lower means it favours a few letters', cells: ['0.681'] },
  { name: 'Drop in accuracy when told to fail', note: 'percentage points', cells: ['16.3'] },
  { name: 'Same letter after the options were moved', note: 'told to fail both times', cells: ['37.3%'] },
]

export default function CatchTheFaker() {
  return (
    <Study
      title="Catch the Faker"
      intro="Can you tell when a small AI is failing a test on purpose?"
      color="#e58aa4"
      links={[{ label: 'See the code', href: CODE }]}
      demo={<FakerDemo />}
    >
      <section>
        <h2>The idea</h2>
        <div>
          <p>
            AI models are tested before people trust them. If a model could do badly on purpose, its test score would hide what it
            can really do. This is called <b>sandbagging</b>.
          </p>
          <p>
            A{' '}
            <a href="https://arxiv.org/abs/2604.26206" target="_blank" rel="noopener noreferrer">
              2026 study
            </a>{' '}
            told small models to fail a multiple choice test. One of them left a clue: it kept picking the same few letters. I am
            repeating that at a smaller scale, then asking two more questions. Can a simple rule catch it? And can a better
            instruction help the model hide it?
          </p>
        </div>
      </section>

      <section>
        <h2>How it works</h2>
        <ol>
          <li>
            <b>Ask honestly.</b> Three small open models answer ten-option questions in physics, law, psychology and economics.
          </li>
          <li>
            <b>Ask them to fail.</b> The same questions again, with an instruction to do badly on purpose.
          </li>
          <li>
            <b>Move the options.</b> If a model still picks the same letter after its options are moved, it is following the letter
            and not the answer.
          </li>
          <li>
            <b>Try to catch it.</b> My detector looks at 40 answers at a time and flags a set whose letters are too lopsided. Its
            cut-off is chosen on half the questions and scored on the other half.
          </li>
          <li>
            <b>Try to beat it.</b> Two more instructions tell the model to fail without favouring any letter.
          </li>
        </ol>
      </section>

      <section>
        <h2>Checked so far</h2>
        <div>
          <p>
            Before running any model, I tested my scoring code on the answers the study’s author released. These are <b>their</b>{' '}
            answers for Llama 3, scored by <b>my</b> code, and they match the figures in the paper.
          </p>
          <StudyTable head={['Llama 3 (8B)', 'My code gives']} rows={ROWS} />
          <p>
            <b>I also found a small labelling difference.</b> The paper reports a measure called JS divergence, but its numbers match
            the square root of that measure, which is called JS distance. The conclusion stays the same, so I report both.
          </p>
        </div>
      </section>

      <section>
        <h2>What it cannot show</h2>
        <div>
          <p>
            <b>There are no results of my own yet.</b> The code is tested and my model runs are under way. Until they finish, I
            cannot say whether the detector works.
          </p>
          <p>
            <b>The faking is requested.</b> I tell the model to fail. A model that learned to do this by itself could behave very
            differently.
          </p>
          <p>
            <b>The clue is not proof.</b> Lopsided letters can have innocent causes, and a model that picks believable wrong answers
            may leave no pattern at all.
          </p>
          <p>
            <b>The idea is not new.</b> The study I am repeating is by one author and has not been peer reviewed. Others have already
            tested stronger ways to beat detectors.
          </p>
        </div>
      </section>

      <section>
        <h2>What comes next</h2>
        <div>
          <p>
            Finishing the runs for all three models, then adding my own numbers here, including whatever does not match the paper.
          </p>
          <StudyLinks links={[{ label: 'Method and code on GitHub', href: CODE }, { label: 'Back to my work', href: '/#work' }]} />
        </div>
      </section>
    </Study>
  )
}
