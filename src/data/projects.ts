import { Project } from '@/lib/types'

export const projects: Project[] = [
  {
    id: 'loophole-finder',
    title: 'Loophole Finder',
    description:
      'AI models can turn a written rule into computer logic, but they often get it wrong and allow things the rule forbids. My tool finds these gaps with a logic checker (Z3) and closes them. In the first test it closed every gap in two of three airline rules. The third came out too strict, which it cannot fix yet.',
    link: 'https://github.com/adwaitm1301/loophole-finder',
    page: '/loophole-finder',
    tags: ['Python', 'Z3', 'Logic checking', 'AI models'],
    status: 'Research, first results',
  },
  {
    id: 'self-healing-nca',
    title: 'Self-Healing NCA',
    description:
      'A picture where every pixel follows the same tiny AI rule. I trained it to grow a flower from a single pixel, repeating a result published in 2020. Growing works. Nobody taught it to repair damage, yet it already regrows some lost parts. Next I will train it on damage, so it can heal from any hit.',
    link: 'https://github.com/adwaitm1301/self-healing-nca',
    tags: ['Python', 'PyTorch', 'Deep learning'],
    status: 'Growing works, healing next',
  },
  {
    id: 'grokking-efficiency',
    title: 'Grokking Efficiency',
    description:
      'Some AI models memorise the answers first and only understand the pattern much later. This is called grokking. I am rebuilding a recent study, on a smaller scale, to see whether it changes how efficiently a model trains. The first run has memorised everything and understood nothing yet. Longer runs, with the energy measured, are under way.',
    link: 'https://github.com/adwaitm1301/grokking-efficiency',
    tags: ['Python', 'PyTorch', 'Deep learning'],
    status: 'In progress, first run done',
  },
  {
    id: 'argue-back',
    title: 'Argue Back',
    description:
      'A Chrome extension that checks an AI answer right on the page, instead of asking for a new one. It labels every sentence as something the AI knows, has worked out, or is just guessing.',
    link: 'https://argue-back.vercel.app',
    tags: ['TypeScript', 'Chrome Extension', 'AI'],
    status: 'Live',
  },
  {
    id: 'cooperation-arena',
    title: 'Cooperation Arena',
    description:
      'An experiment on trust. Different strategies choose to cooperate or cheat, the successful ones multiply, and a program that learns by trial and error plays against them. Written in Java without any libraries.',
    link: 'https://github.com/adwaitm1301/cooperation-arena',
    tags: ['Java', 'Game theory', 'Reinforcement Learning'],
  },
  {
    id: 'one-level-up',
    title: '1NE Level Up',
    description:
      'A website for a coaching business. Visitors answer questions about how they study, across 27 areas, and get a personal report they can print.',
    link: 'https://github.com/adwaitm1301/one-level-up',
    tags: ['Next.js', 'TypeScript', 'Prisma'],
    status: 'Live',
  },
]
