import { Project } from '@/lib/types'

export const projects: Project[] = [
  {
    id: 'loophole-finder',
    title: 'Loophole Finder',
    description:
      'Language models often translate written policies into logic that allows too much. This tool uses the Z3 solver to list what the logic permits, a second model to judge each case, and new rules to block the violations. It removed every loophole in two of three airline policies. The third was too strict, which it cannot fix yet.',
    link: 'https://github.com/adwaitm1301/loophole-finder',
    page: '/loophole-finder',
    tags: ['Python', 'Z3', 'Logic checking', 'AI models'],
    status: 'Research, first results',
  },
  {
    id: 'self-healing-nca',
    title: 'Self-Healing NCA',
    description:
      'A neural cellular automaton in PyTorch: one network with 8,336 parameters, shared by every cell, grows a flower from a single cell and repairs it after damage. It reproduces a 2020 paper. I then compared training with and without damage: in three of four tests, damage training had fewer bad failures, but large cuts still do not always heal.',
    link: 'https://github.com/adwaitm1301/self-healing-nca',
    page: '/self-healing-nca',
    tags: ['Python', 'PyTorch', 'Deep learning'],
    status: 'Research, trained and measured',
  },
  {
    id: 'emergent-babel',
    title: 'Emergent Babel',
    description:
      'Two tiny bots invent a language from scratch in a signaling game, a small replication of a classic setup. Partners understand each other 99% of the time, but bots from different pairs do no better than guessing. I then broke the rules: I paid the sender to lie, charged for every letter, banned letters and added an eavesdropper, with 100 runs each.',
    link: 'https://github.com/adwaitm1301/emergent-babel',
    page: '/emergent-babel',
    tags: ['Python', 'NumPy', 'Reinforcement Learning'],
    status: 'Research, measured results',
  },
  {
    id: 'grokking-efficiency',
    title: 'Grokking Efficiency',
    description:
      'Grokking is when a neural network memorises its training data and only generalises much later. I re-implemented a 2026 study at a smaller scale, with three seeds and 20,000 epochs per run. With a gradient method called Orthograd, test accuracy reached 27%, against 19% without it, but full grokking never appeared, so the paper’s claim about efficiency remains untested.',
    link: 'https://github.com/adwaitm1301/grokking-efficiency',
    page: '/grokking-efficiency',
    tags: ['Python', 'PyTorch', 'Deep learning'],
    status: 'Research, first results',
  },
  {
    id: 'catch-the-faker',
    title: 'Catch the Faker',
    description:
      'Can you tell when a small language model is failing a test on purpose? This is a small replication of a 2026 study, extended with a detector that flags lopsided answer patterns and prompts that try to beat it. The code is tested, and my scoring reproduces the paper’s main figures for Llama 3 from its released answers. My own model runs are under way.',
    link: 'https://github.com/adwaitm1301/catch-the-faker',
    page: '/catch-the-faker',
    tags: ['Python', 'Language models', 'AI safety'],
    status: 'In progress, no results yet',
  },
  {
    id: 'argue-back',
    title: 'Argue Back',
    description:
      'A Chrome extension that audits AI answers on the page instead of trying to replace them. It labels each sentence as known, inferred or guessed, so readers can see which parts to verify.',
    link: 'https://argue-back.vercel.app',
    page: '/argue-back',
    tags: ['TypeScript', 'Chrome Extension', 'AI'],
    status: 'Live',
  },
  {
    id: 'cooperation-arena',
    title: 'Cooperation Arena',
    description:
      'A multi-agent simulation of the iterated prisoner’s dilemma, a classic model of trust, in plain Java. With 5% of moves flipped by mistake, the strategy that copies its opponent survived in 88% of 500 runs, against 37% with no mistakes. I also replicated an ICML 2025 experiment on Q-learning agents. Cooperation was common and fell with more exploration, as in the paper, but it did not disappear where the paper says it should.',
    link: 'https://github.com/adwaitm1301/cooperation-arena',
    page: '/cooperation-arena',
    tags: ['Java', 'Game theory', 'Reinforcement Learning'],
    status: 'Research, measured results',
  },
  {
    id: 'one-level-up',
    title: '1NE Level Up',
    description:
      'A full-stack website for a coaching practice. Visitors complete a self-assessment across 27 categories and receive a personalised, printable report.',
    page: '/one-level-up',
    tags: ['Next.js', 'TypeScript', 'Prisma'],
  },
]
