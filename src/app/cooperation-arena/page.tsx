import { ArenaDemo } from '@/components/cards/demos'
import { Study, StudyLinks, StudyTable, studyMeta } from '@/components/shared/Study'

const CODE = 'https://github.com/adwaitm1301/cooperation-arena'

export const metadata = studyMeta(
  'Cooperation Arena',
  '/cooperation-arena',
  'A simulation in plain Java of when cooperation survives, a learning agent, and my replication of an ICML 2025 experiment.',
)

/* results/noise_summary.csv: share of 500 runs in which the strategy still had a player after 100 generations. */
const NOISE = [
  { name: 'None', cells: ['37%', '80%', '0%'] },
  { name: '1%', cells: ['51%', '49%', '0%'] },
  { name: '5%', cells: ['88%', '12%', '0%'] },
  { name: '10%', cells: ['70%', '30%', '0%'] },
  { name: '20%', cells: ['0%', '25%', '75%'] },
]
/* results/replication_summary.csv, the paper's setup with alpha 0.1, 1,000 runs each: pavlov, lose-shift, cooperative moves. */
const PAPER = [
  { name: '1%', cells: ['98.8%', '0%', '100%'] },
  { name: '5%', cells: ['95.3%', '0.2%', '99.8%'] },
  { name: '10%', cells: ['87.8%', '7.3%', '95.3%'] },
  { name: '20%', cells: ['35.4%', '43.6%', '61.0%'] },
]

export default function CooperationArena() {
  return (
    <Study
      title="Cooperation Arena"
      intro="When does working together survive, and when does cheating win?"
      color="#c5d67c"
      links={[{ label: 'See the code', href: CODE }]}
      demo={<ArenaDemo />}
    >
      <section>
        <h2>The idea</h2>
        <div>
          <p>
            Two players each choose to cooperate or cheat. If both cooperate, they get 3 points each. If one cheats, the cheater gets
            5 and the other gets nothing. If both cheat, they get 1 each. This is the prisoner’s dilemma, a classic model of trust.
          </p>
          <p>
            I built it in plain Java with no libraries, to see which ways of playing survive when they compete again and again. The
            chart above plays the basic version live in your browser.
          </p>
        </div>
      </section>

      <section>
        <h2>How it works</h2>
        <ol>
          <li>
            <b>Start with 25 players.</b> Five each of five strategies. Tit for Tat copies the other player’s last move. Grudger
            cooperates until it is cheated once, then always cheats. The others always cooperate, always cheat, or play at random.
          </li>
          <li>
            <b>Everyone plays everyone.</b> Each pair plays ten rounds.
          </li>
          <li>
            <b>The best multiply.</b> The five lowest scorers are removed and the five highest are copied.
          </li>
          <li>
            <b>Add mistakes.</b> Some moves are flipped by accident, as in real life. I ran 500 games at each mistake rate.
          </li>
        </ol>
      </section>

      <section>
        <h2>What mistakes change</h2>
        <div>
          <p>How often each strategy was still alive after 100 generations, out of 500 runs, as mistakes become more common.</p>
          <StudyTable head={['Mistakes', 'Tit for Tat', 'Grudger', 'Always Cheat']} rows={NOISE} />
          <p>
            <b>A few mistakes favour the one that can recover.</b> With no mistakes, Grudger survives more often. At 5%, Tit for Tat
            does far better. At 20%, cheating takes over in most runs.
          </p>
          <p>
            <b>I checked the likely reason.</b> At 5% mistakes, two Grudgers chose to cooperate 69% of the time, against 83% for two
            Tit for Tats. One accident turns a Grudger hostile for the rest of the match.
          </p>
          <p>
            <b>Being more forgiving mostly hurt.</b> A version that forgave a third of cheats never survived at 5% mistakes. It got on
            better with its own kind, but Grudger gained even more from it.
          </p>
        </div>
      </section>

      <section>
        <h2>An agent that learns</h2>
        <div>
          <p>
            I then added a Q-learning agent, which starts with no strategy and learns from its points. One setting controls how much
            it cares about future rounds. I worked out on paper when it should stop cheating Tit for Tat, and it matched at all eight
            values I tried.
          </p>
          <p>
            Two learners facing each other are less predictable. With the longest training and the most patient setting, both ended up
            cooperating in 72.5% of runs, and both cheating in 19%.
          </p>
        </div>
      </section>

      <section>
        <h2>Replicating a paper</h2>
        <div>
          <p>
            An{' '}
            <a href="https://arxiv.org/abs/2312.08484" target="_blank" rel="noopener noreferrer">
              ICML 2025 paper
            </a>{' '}
            shows that a learner playing against itself can discover Pavlov: keep cooperating if you both did the same thing last
            round, otherwise cheat. I wrote their method again from its description and ran it 1,000 times per setting.
          </p>
          <StudyTable head={['Exploring', 'Ended in Pavlov', 'Ended in lose-shift', 'Moves that cooperate']} rows={PAPER} />
          <p>
            Lose-shift cooperates only after both players cheated. The paper’s theorem counts it as cooperative too. Exploring
            means how often a player tries the move that looks worse. The table uses one learning rate, 0.1.
          </p>
          <p>
            <b>What matched.</b> Cooperation is very common with little exploring, and drops as exploring grows.
          </p>
          <p>
            <b>What did not.</b> The paper says cooperation is gone at 20% exploring. In my runs, most still ended in one of the two
            cooperative strategies. I do not know why.
          </p>
          <p>
            <b>What I tested further.</b> In their setup both players share one memory. With the classic points above and 1% exploring,
            Pavlov was there at the end of 98.2% of long runs with a shared memory, and 0.2% with two separate ones. So sharing is
            what keeps it alive there.
          </p>
        </div>
      </section>

      <section>
        <h2>Limits</h2>
        <div>
          <p>
            <b>The population is tiny.</b> With 25 players, chance has a big effect, which is why I report 500 runs and not one.
          </p>
          <p>
            <b>The strategies are fixed.</b> I wrote them by hand, and one that dies out never comes back.
          </p>
          <p>
            <b>The replication is partial.</b> It covers the paper’s simple version, not its deep learning one, and I compared the
            trend, not each point.
          </p>
          <StudyLinks links={[{ label: 'Full results on GitHub', href: CODE }, { label: 'Back to my work', href: '/#work' }]} />
        </div>
      </section>
    </Study>
  )
}
