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
      'A neural cellular automaton in PyTorch: one network with 8,336 parameters, shared by every cell. I trained it to grow an image from a single cell, reproducing a 2020 paper. It was never trained on damage, yet it already regrows some missing parts. Training for full repair is next.',
    link: 'https://github.com/adwaitm1301/self-healing-nca',
    tags: ['Python', 'PyTorch', 'Deep learning'],
    status: 'Growing works, healing next',
  },
  {
    id: 'grokking-efficiency',
    title: 'Grokking Efficiency',
    description:
      'Grokking is when a neural network memorises its training data and only generalises much later. I am re-implementing a 2026 study, at a smaller scale, on whether this changes training efficiency. The baseline reached 100% training accuracy and about 1% test accuracy after 500 epochs. Longer runs with measured energy use are under way.',
    link: 'https://github.com/adwaitm1301/grokking-efficiency',
    tags: ['Python', 'PyTorch', 'Deep learning'],
    status: 'In progress, first run done',
  },
  {
    id: 'argue-back',
    title: 'Argue Back',
    description:
      'A Chrome extension that audits AI answers on the page, without generating a new response. It labels each sentence as known, inferred or guessed, so readers can see which parts to verify.',
    link: 'https://argue-back.vercel.app',
    tags: ['TypeScript', 'Chrome Extension', 'AI'],
    status: 'Live',
  },
  {
    id: 'cooperation-arena',
    title: 'Cooperation Arena',
    description:
      'A multi-agent simulation of the iterated prisoner’s dilemma, a classic model of trust. Strategies compete and evolve over generations, alongside a reinforcement learning agent. Written in Java with no external libraries.',
    link: 'https://github.com/adwaitm1301/cooperation-arena',
    tags: ['Java', 'Game theory', 'Reinforcement Learning'],
  },
  {
    id: 'one-level-up',
    title: '1NE Level Up',
    description:
      'A full-stack website for a coaching practice. Visitors complete a self-assessment across 27 categories and receive a personalised, printable report.',
    link: 'https://github.com/adwaitm1301/one-level-up',
    tags: ['Next.js', 'TypeScript', 'Prisma'],
    status: 'Live',
  },
]
