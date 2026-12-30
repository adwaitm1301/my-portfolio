import { ArgueDemo } from '@/components/cards/demos'
import { Study, StudyLinks, studyMeta } from '@/components/shared/Study'

const CODE = 'https://github.com/adwaitm1301/argue-back'
const SITE = 'https://argue-back.vercel.app'

export const metadata = studyMeta(
  'Argue Back',
  '/argue-back',
  'A Chrome extension that takes an AI answer apart, so you can see which parts to check: how it works, how it stays fast, and what it cannot do.',
)

export default function ArgueBack() {
  return (
    <Study
      title="Argue Back"
      intro="AI answers all sound equally sure. This takes one apart, so you can see which parts to check."
      color="#f3cd52"
      links={[
        { label: 'Visit the site', href: SITE },
        { label: 'See the code', href: CODE },
      ]}
      demo={<ArgueDemo />}
    >
      <section>
        <h2>The idea</h2>
        <div>
          <p>
            In an AI answer, a solid fact and a lucky guess look exactly the same. Asking for a better answer only gives you another
            confident paragraph.
          </p>
          <p>
            Argue Back is a Chrome extension that does not try to give you a better answer. It adds a button under the one you
            already have, and takes that apart. It works on eight AI chat sites, including ChatGPT and Gemini, and on text you select on other pages.
          </p>
          <p>
            It was made by two people. I built the AI and backend side, and Owais Husain did the frontend and design.
          </p>
        </div>
      </section>

      <section>
        <h2>Four ways to look</h2>
        <ol>
          <li>
            <b>The Decay.</b> Filler sentences disappear one by one until only the main claim is left. The demo above shows the idea.
          </li>
          <li>
            <b>The Graveyard.</b> Shows other drafts that could have been written. They are invented, and the extension says so.
          </li>
          <li>
            <b>The Rebuild.</b> Rewrites the same facts in a different way, to show how much of an answer is only wording.
          </li>
          <li>
            <b>The Guess, Highlighted.</b> Marks each sentence as known, inferred or guessed, with a reason for each.
          </li>
        </ol>
      </section>

      <section>
        <h2>How it stays fast</h2>
        <div>
          <p>
            <b>One request, not four.</b> The first click asks an AI model for all four views at once, as structured data. The other
            three then open without another request.
          </p>
          <p>
            <b>Models race.</b> Free models are often busy. If the first has not replied in 2.5 seconds, a second one is asked as well.
            The first good reply wins and the rest are cancelled.
          </p>
          <p>
            <b>Some checks need no AI.</b> Counting words like “usually” and “always” happens in the browser. Results are saved, so
            checking the same answer again costs nothing.
          </p>
          <p>
            <b>It is tested.</b> 65 automatic checks cover the parsing, the prompts, broken replies and the race. They run on every
            change to the code.
          </p>
        </div>
      </section>

      <section>
        <h2>What it cannot do</h2>
        <div>
          <p>
            <b>It is not a fact checker.</b> The labels are an AI model’s opinion of each sentence, so “known” can still be wrong. I
            have not measured how often the labels are right.
          </p>
          <p>
            <b>It can count the wrong things.</b> On one Google AI answer, it also marked page text such as “Show all” as guesses,
            which made the guess score too high.
          </p>
          <p>
            <b>Your text leaves the browser.</b> The answer is sent to Groq or Google Gemini, using your own free key.
          </p>
          <p>
            <b>It depends on other sites.</b> If a chat site changes its layout, the button can stop working there.
          </p>
        </div>
      </section>

      <section>
        <h2>What is missing</h2>
        <div>
          <p>
            The most useful next step is a test of the labels: take answers with known mistakes, and count how often the extension
            marks the wrong sentences as guesses.
          </p>
          <p>To try it, download the code and load it into Chrome by hand. The steps are on GitHub.</p>
          <StudyLinks links={[{ label: 'Install it from GitHub', href: CODE }, { label: 'Back to my work', href: '/#work' }]} />
        </div>
      </section>
    </Study>
  )
}
