import { LevelDemo } from '@/components/cards/demos'
import { Study, StudyLinks, studyMeta } from '@/components/shared/Study'

export const metadata = studyMeta(
  '1NE Level Up',
  '/one-level-up',
  'A website I built for a coaching practice, with a self-assessment that turns 81 answers into a printable report.',
)

export default function OneLevelUp() {
  return (
    <Study
      title="1NE Level Up"
      intro="A website for a coaching practice, with a self-assessment that becomes a printable report."
      color="#ffb040"
      demo={<LevelDemo />}
    >
      <section>
        <h2>The idea</h2>
        <div>
          <p>
            A coaching practice for students needed a website that does more than describe its services. So its main feature is a
            self-assessment: students answer questions about how they study, and get a report they can keep.
          </p>
          <p>The code is private because it belongs to a client project, so this page explains how it works.</p>
        </div>
      </section>

      <section>
        <h2>How it works</h2>
        <ol>
          <li>
            <b>Answer.</b> The student reads 81 short situations, three for each of 27 study patterns, and picks from Never to Almost
            Always.
          </li>
          <li>
            <b>Score.</b> Each answer becomes a number from 0 to 4. The average for a pattern is its score, shown as a percentage.
          </li>
          <li>
            <b>Rank.</b> The patterns are sorted, and the five strongest get a page each.
          </li>
          <li>
            <b>Report.</b> The report has an overview, those five pages, and a list of next steps. It prints or
            saves as a PDF straight from the browser.
          </li>
        </ol>
      </section>

      <section>
        <h2>Choices I made</h2>
        <div>
          <p>
            <b>Answers stay with the student.</b> The answers and the report are kept in their own browser and are not sent to a
            server.
          </p>
          <p>
            <b>No PDF library.</b> The report is a normal page with its own print styles, so there is less code to load and maintain.
          </p>
          <p>
            <b>Messages have a backup.</b> The contact form sends an email and also saves a copy to a small database. If the copy
            fails, the email still goes through.
          </p>
          <p>It is built with Next.js, TypeScript, Tailwind CSS and Prisma.</p>
        </div>
      </section>

      <section>
        <h2>Limits</h2>
        <div>
          <p>
            <b>It is not a clinical test.</b> The score is a plain average, and nobody has checked it against other measures. It is a
            starting point for a conversation with a coach.
          </p>
          <p>
            <b>It lives in one browser.</b> If the student clears their browser data or changes device, the answers are gone.
          </p>
          <StudyLinks links={[{ label: 'Back to my work', href: '/#work' }]} />
        </div>
      </section>
    </Study>
  )
}
