import { Project } from '@/lib/types'

export const projects: Project[] = [
  {
    id: 'argue-back',
    title: 'Argue Back',
    description:
      'Chrome extension that takes an AI answer apart in place instead of regenerating it. Marks every sentence as something the model knows, infers, or is quietly guessing.',
    link: 'https://argue-back.vercel.app',
    tags: ['TypeScript', 'Chrome Extension', 'LLM'],
    status: 'Live',
  },
  {
    id: 'loophole-finder',
    title: 'Loophole Finder',
    description:
      'A research project I have just started, on finding gaps in LLM-written policy logic with the Z3 solver. The plan: Z3 proposes cases the formal policy allows, an LLM judge checks them against the English rule. No results yet.',
    link: 'https://github.com/adwaitm1301/loophole-finder',
    tags: ['Python', 'Z3', 'Formal Methods', 'Research'],
    status: 'Just started',
  },
  {
    id: 'cooperation-arena',
    title: 'Cooperation Arena',
    description:
      'Multi-agent prisoner’s dilemma arena in plain Java, no libraries. Strategies compete, the population evolves across generations, and a Q-learning agent is tested against them.',
    link: 'https://github.com/adwaitm1301/cooperation-arena',
    tags: ['Java', 'Multi-Agent', 'Reinforcement Learning'],
  },
  {
    id: 'one-level-up',
    title: '1NE Level Up',
    description:
      'Next.js site for a coaching practice, with a 27-category self assessment that scores a visitor’s study pattern and renders it as a printable personalised report.',
    link: 'https://github.com/adwaitm1301/one-level-up',
    tags: ['Next.js', 'TypeScript', 'Prisma'],
    status: 'Live',
  },
  {
    id: 'antaryatra',
    title: 'AntarYatra',
    description:
      'Mental wellness and journaling platform for students, with emotional insights across 12+ Indian languages. Designed, built, deployed and grown solo. Now discontinued.',
    link: '/work/antaryatra',
    tags: ['Full-Stack', 'NLP', 'Platform'],
    status: 'Discontinued',
  },
]
