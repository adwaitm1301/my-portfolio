import { Project } from '@/lib/types'

export const projects: Project[] = [
  {
    id: 'loophole-finder',
    title: 'Loophole Finder',
    description:
      'When a language model turns a written policy into logic, it often allows things the policy forbids. This finds those gaps with the Z3 solver and closes them. In the first experiment it removed every loophole in two of three airline rules. The third was too strict rather than too loose, which it cannot fix yet.',
    link: 'https://github.com/adwaitm1301/loophole-finder',
    tags: ['Python', 'Z3', 'Formal Methods', 'Local LLMs'],
    status: 'Research, first results',
  },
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
    tags: ['Full-Stack', 'NLP', 'Platform'],
    status: 'Discontinued',
  },
]
